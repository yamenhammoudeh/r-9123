import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');

    if (!code) {
      throw new Error('Authorization code missing');
    }

    console.log('Vipps callback received:', { code: code.substring(0, 10) + '...', state });

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get Vipps configuration
    const { data: settings, error: settingsError } = await supabaseClient
      .from('admin_settings')
      .select('setting_value')
      .eq('setting_key', 'vipps_credentials')
      .single();

    if (settingsError || !settings) {
      throw new Error('Vipps configuration not found');
    }

    const vippsConfig = settings.setting_value as {
      client_id: string;
      client_secret: string;
    };

    // Exchange code for token
    const tokenResponse = await fetch('https://api.vipps.no/access-management-1.0/access/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + btoa(`${vippsConfig.client_id}:${vippsConfig.client_secret}`)
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: `${Deno.env.get('SUPABASE_URL')}/functions/v1/vipps-callback`
      })
    });

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error('Vipps token error:', errorText);
      throw new Error('Failed to exchange code for token');
    }

    const tokenData = await tokenResponse.json();
    console.log('Vipps token obtained');

    // Get user info from Vipps
    const userInfoResponse = await fetch('https://api.vipps.no/vipps-userinfo-api/userinfo', {
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`
      }
    });

    if (!userInfoResponse.ok) {
      throw new Error('Failed to get user info from Vipps');
    }

    const userInfo = await userInfoResponse.json();
    console.log('Vipps user info:', { email: userInfo.email, phone: userInfo.phone_number });

    // Create or get user in Supabase
    const email = userInfo.email;
    const phone = userInfo.phone_number;
    const fullName = userInfo.name || userInfo.given_name + ' ' + userInfo.family_name;

    // Check if user exists
    const { data: existingUser } = await supabaseClient.auth.admin.listUsers();
    const user = existingUser?.users.find(u => u.email === email || u.phone === phone);

    let userId;
    if (user) {
      userId = user.id;
      console.log('Existing user found:', userId);
    } else {
      // Create new user
      const { data: newUser, error: createError } = await supabaseClient.auth.admin.createUser({
        email,
        phone,
        email_confirm: true,
        phone_confirm: true,
        user_metadata: {
          full_name: fullName,
          vipps_sub: userInfo.sub
        }
      });

      if (createError) {
        console.error('Error creating user:', createError);
        throw createError;
      }

      userId = newUser.user.id;
      console.log('New user created:', userId);
    }

    // Generate session token
    const { data: sessionData, error: sessionError } = await supabaseClient.auth.admin.generateLink({
      type: 'magiclink',
      email: email
    });

    if (sessionError) {
      throw sessionError;
    }

    // Redirect to app with token
    const appUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app') || 'http://localhost:5173';
    const redirectUrl = `${appUrl}?access_token=${sessionData.properties.hashed_token}`;

    return new Response(null, {
      status: 302,
      headers: {
        'Location': redirectUrl
      }
    });

  } catch (error) {
    console.error('Vipps callback error:', error);
    
    // Redirect to error page
    const appUrl = Deno.env.get('SUPABASE_URL')?.replace('.supabase.co', '.lovable.app') || 'http://localhost:5173';
    return new Response(null, {
      status: 302,
      headers: {
        'Location': `${appUrl}/auth?error=vipps_failed`
      }
    });
  }
});
