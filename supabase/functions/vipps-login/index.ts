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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    // Get Vipps configuration from admin_settings
    const { data: settings, error: settingsError } = await supabaseClient
      .from('admin_settings')
      .select('setting_value')
      .eq('setting_key', 'vipps_credentials')
      .single();

    if (settingsError || !settings) {
      console.error('Vipps settings error:', settingsError);
      return new Response(
        JSON.stringify({ error: 'Vipps er ikke konfigurert ennå' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const vippsConfig = settings.setting_value as {
      client_id: string;
      client_secret: string;
      merchant_serial_number: string;
    };

    if (!vippsConfig.client_id || !vippsConfig.client_secret) {
      return new Response(
        JSON.stringify({ error: 'Vipps credentials mangler' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate state for CSRF protection
    const state = crypto.randomUUID();
    
    // Redirect URL - where Vipps will send user back
    const redirectUri = `${Deno.env.get('SUPABASE_URL')}/functions/v1/vipps-callback`;
    
    // Build Vipps authorization URL
    const vippsAuthUrl = new URL('https://api.vipps.no/access-management-1.0/access/oauth2/auth');
    vippsAuthUrl.searchParams.set('client_id', vippsConfig.client_id);
    vippsAuthUrl.searchParams.set('response_type', 'code');
    vippsAuthUrl.searchParams.set('scope', 'openid email name phoneNumber');
    vippsAuthUrl.searchParams.set('state', state);
    vippsAuthUrl.searchParams.set('redirect_uri', redirectUri);

    console.log('Vipps login initiated:', { state, redirectUri });

    return new Response(
      JSON.stringify({ 
        url: vippsAuthUrl.toString(),
        state 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Vipps login error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
