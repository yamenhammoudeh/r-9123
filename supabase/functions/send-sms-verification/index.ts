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

    // Try to get user if they're authenticated (optional)
    let userId: string | null = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const { data: { user } } = await supabase.auth.getUser(token);
        userId = user?.id || null;
      } catch (e) {
        // User not authenticated, continue without user_id
        console.log('No authenticated user found');
      }
    }

    const { phone_number } = await req.json();

    if (!phone_number) {
      throw new Error('Phone number is required');
    }

    console.log('Sending SMS verification to:', phone_number);

    // Check rate limiting - max 1 attempt per 60 seconds per phone number
    const cooldownMs = 60 * 1000; // 60 seconds
    const windowStart = new Date(Date.now() - cooldownMs).toISOString();
    const { data: recentAttempts } = await supabase
      .from('phone_verification_attempts')
      .select('*')
      .eq('phone_number', phone_number)
      .gt('last_attempt_at', windowStart)
      .order('last_attempt_at', { ascending: false })
      .limit(1);

    if (recentAttempts && recentAttempts.length > 0) {
      const nextAttemptAt = new Date(new Date(recentAttempts[0].last_attempt_at).getTime() + cooldownMs);
      return new Response(
        JSON.stringify({ 
          error: 'Du må vente før du kan sende en ny kode',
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

    const rawConfig = twilioSettings.setting_value as any;
    const account_sid = String(rawConfig?.account_sid ?? '').trim();
    const auth_token = String(rawConfig?.auth_token ?? '').trim();
    const twilioPhone = String(rawConfig?.phone_number ?? '').trim();

    if (!account_sid || !auth_token || !twilioPhone) {
      return new Response(
        JSON.stringify({ error: 'SMS-tjenesten er ikke konfigurert. Vennligst kontakt administrator.' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Enforce E.164 format for the 'From' number
    const e164Regex = /^\+\d{8,15}$/;
    if (!e164Regex.test(twilioPhone)) {
      return new Response(
        JSON.stringify({
          error: 'Twilio-nummeret må være i internasjonalt format (E.164), f.eks. +12295551111. Oppdater SMS-innstillinger.',
          code: 'INVALID_FROM_NUMBER',
          status: 400
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Simple normalized comparison to prevent From == To
    const normalizePhone = (phone: string) => {
      const cleaned = phone.replace(/\s+/g, '');
      if (cleaned.startsWith('+')) {
        return cleaned;
      }
      return '+' + cleaned.replace(/\D/g, '');
    };

    const normalizedTo = normalizePhone(phone_number);
    const normalizedFrom = normalizePhone(twilioPhone);

    // Prevent sending when From == To (exact match only)
    if (normalizedTo === normalizedFrom) {
      return new Response(
        JSON.stringify({
          error: "Avsender- og mottakernummer kan ikke være det samme. Oppdater SMS-innstillinger.",
          code: 21266,
          status: 400,
          more_info: "https://www.twilio.com/docs/errors/21266"
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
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
      let errorText = await twilioResponse.text();
      console.error('Twilio error:', errorText);
      let payload: any = null;
      try { payload = JSON.parse(errorText); } catch {}
      
      // Provide user-friendly error messages based on Twilio error codes
      let userMessage = 'Kunne ikke sende SMS. Prøv igjen senere.';
      const twilioCode = payload?.code;
      
      if (twilioCode === 21408) {
        userMessage = 'SMS til dette landet er ikke aktivert. Vennligst bruk et norsk mobilnummer (+47) eller kontakt support.';
      } else if (twilioCode === 21211) {
        userMessage = 'Ugyldig telefonnummer. Sjekk at nummeret er korrekt for valgt land.';
      } else if (twilioCode === 21614) {
        userMessage = 'Dette nummeret kan ikke motta SMS. Prøv et annet nummer.';
      } else if (twilioCode === 21610) {
        userMessage = 'Dette nummeret har blokkert SMS. Prøv et annet nummer.';
      }
      
      return new Response(
        JSON.stringify({ 
          error: userMessage,
          code: twilioCode,
          details: payload?.message || errorText
        }),
        { status: twilioResponse.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Store verification attempt only after successful SMS send
    const insertData: any = {
      phone_number,
      verification_code: hashedCode,
      expires_at: expiresAt,
      verified: false,
      attempt_count: 1,
      last_attempt_at: new Date().toISOString()
    };
    
    // Add user_id if user is authenticated
    if (userId) {
      insertData.user_id = userId;
    }
    
    await supabase
      .from('phone_verification_attempts')
      .insert(insertData);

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
