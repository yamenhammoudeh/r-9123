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

serve(async (req) => {
  // Handle CORS preflight requests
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

    // Note: In a real implementation, you would use Firebase Admin SDK here
    // This is a placeholder showing the structure
    // You'll need to add Firebase Admin SDK and credentials

    const results = {
      sent: tokens.length,
      failed: 0,
      tokens: tokens.map(t => ({ token: t.token, platform: t.platform }))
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
