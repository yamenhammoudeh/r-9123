import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationPayload {
  userIds: string[];
  title: string;
  body: string;
  data?: Record<string, any>;
}

// Initialize Firebase Admin SDK
const getFirebaseApp = () => {
  const projectId = Deno.env.get('FIREBASE_PROJECT_ID');
  const clientEmail = Deno.env.get('FIREBASE_CLIENT_EMAIL');
  const privateKey = Deno.env.get('FIREBASE_PRIVATE_KEY')?.replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase credentials not configured');
  }

  return {
    projectId,
    clientEmail,
    privateKey,
  };
};

const getAccessToken = async () => {
  const { projectId, clientEmail, privateKey } = getFirebaseApp();
  
  const jwtHeader = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const jwtClaimSet = btoa(JSON.stringify({
    iss: clientEmail,
    sub: clientEmail,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
  }));

  const unsignedToken = `${jwtHeader}.${jwtClaimSet}`;
  
  const key = await crypto.subtle.importKey(
    'pkcs8',
    new TextEncoder().encode(privateKey),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(unsignedToken)
  );

  const signedToken = `${unsignedToken}.${btoa(String.fromCharCode(...new Uint8Array(signature)))}`;

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: signedToken,
    }),
  });

  const data = await response.json();
  return data.access_token;
};

const sendFCMNotification = async (token: string, title: string, body: string, data?: Record<string, any>) => {
  const { projectId } = getFirebaseApp();
  const accessToken = await getAccessToken();

  const response = await fetch(
    `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: {
          token,
          notification: {
            title,
            body,
          },
          data: data || {},
          android: {
            priority: 'high',
          },
          apns: {
            headers: {
              'apns-priority': '10',
            },
            payload: {
              aps: {
                sound: 'default',
              },
            },
          },
        },
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    console.error('FCM error:', error);
    throw new Error(`FCM error: ${error}`);
  }

  return await response.json();
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { userIds, title, body, data }: NotificationPayload = await req.json();

    console.log('Sending notifications to users:', userIds);

    // Get FCM tokens for the users
    const { data: tokens, error: tokensError } = await supabase
      .from('fcm_tokens')
      .select('token, platform')
      .in('user_id', userIds);

    if (tokensError) {
      console.error('Error fetching tokens:', tokensError);
      throw tokensError;
    }

    if (!tokens || tokens.length === 0) {
      console.log('No FCM tokens found for users');
      return new Response(
        JSON.stringify({ message: 'No tokens found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log(`Found ${tokens.length} tokens`);

    // Send notifications via Firebase Cloud Messaging
    let sent = 0;
    let failed = 0;
    const failedTokens: string[] = [];

    for (const tokenData of tokens) {
      try {
        await sendFCMNotification(tokenData.token, title, body, data);
        sent++;
        console.log(`Sent notification to token: ${tokenData.token.substring(0, 20)}...`);
      } catch (error) {
        failed++;
        failedTokens.push(tokenData.token);
        console.error(`Failed to send to token: ${tokenData.token.substring(0, 20)}...`, error);
        
        // Remove invalid tokens
        if (error.message.includes('INVALID_ARGUMENT') || error.message.includes('NOT_FOUND')) {
          await supabase
            .from('fcm_tokens')
            .delete()
            .eq('token', tokenData.token);
          console.log(`Removed invalid token: ${tokenData.token.substring(0, 20)}...`);
        }
      }
    }

    const results = {
      sent,
      failed,
      total: tokens.length,
    };

    console.log('Notification results:', results);

    return new Response(
      JSON.stringify(results),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );

  } catch (error) {
    console.error('Error in send-notification function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
