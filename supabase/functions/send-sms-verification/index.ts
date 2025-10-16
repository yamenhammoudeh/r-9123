import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const authHeader = req.headers.get('Authorization')!;
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const { phone_number } = await req.json();

    if (!phone_number) {
      throw new Error('Phone number is required');
    }

    // Check rate limiting - max 1 attempt per 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: recentAttempts } = await supabase
      .from('phone_verification_attempts')
      .select('*')
      .eq('user_id', user.id)
      .eq('phone_number', phone_number)
      .gt('last_attempt_at', fiveMinutesAgo)
      .order('last_attempt_at', { ascending: false })
      .limit(1);

    if (recentAttempts && recentAttempts.length > 0) {
      const nextAttemptAt = new Date(new Date(recentAttempts[0].last_attempt_at).getTime() + 5 * 60 * 1000);
      return new Response(
        JSON.stringify({ 
          error: 'Rate limit exceeded',
          nextAttemptAt: nextAttemptAt.toISOString(),
          remainingSeconds: Math.ceil((nextAttemptAt.getTime() - Date.now()) / 1000)
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get Twilio configuration from admin settings
    const { data: twilioSettings } = await supabase
      .from('admin_settings')
      .select('setting_value')
      .eq('category', 'sms')
      .eq('setting_key', 'twilio_config')
      .single();

    if (!twilioSettings?.setting_value) {
      return new Response(
        JSON.stringify({ error: 'SMS-tjenesten er ikke konfigurert. Vennligst kontakt administrator.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { account_sid, auth_token, phone_number: twilioPhone } = twilioSettings.setting_value as any;

    if (!account_sid || !auth_token || !twilioPhone) {
      return new Response(
        JSON.stringify({ error: 'SMS-tjenesten er ikke konfigurert. Vennligst kontakt administrator.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Hash the code (simple hash for demo, use bcrypt in production)
    const hashedCode = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(code)
    ).then(buf => Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join(''));

    // Store verification attempt
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes
    await supabase
      .from('phone_verification_attempts')
      .insert({
        user_id: user.id,
        phone_number,
        verification_code: hashedCode,
        expires_at: expiresAt,
        verified: false,
        attempt_count: 1,
        last_attempt_at: new Date().toISOString()
      });

    // Send SMS via Twilio
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${account_sid}/Messages.json`;
    const twilioAuth = btoa(`${account_sid}:${auth_token}`);

    const twilioResponse = await fetch(twilioUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${twilioAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: phone_number,
        From: twilioPhone,
        Body: `Din verifiseringskode er: ${code}. Koden utløper om 10 minutter.`
      })
    });

    if (!twilioResponse.ok) {
      const errorData = await twilioResponse.text();
      console.error('Twilio error:', errorData);
      throw new Error('Failed to send SMS');
    }

    console.log('SMS sent successfully to:', phone_number);

    return new Response(
      JSON.stringify({ 
        success: true,
        message: 'Verification code sent',
        expiresAt
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in send-sms-verification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
