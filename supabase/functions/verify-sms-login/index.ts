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
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);

    const { phone_number, code } = await req.json();

    if (!phone_number || !code) {
      throw new Error('Telefonnummer og verifiseringskode er påkrevd');
    }

    console.log('Verifying SMS code for:', phone_number);

    // Hash the provided code
    const hashedCode = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(code)
    ).then(buf => Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join(''));

    // Find valid verification attempt
    const { data: attempts, error: attemptError } = await supabaseAdmin
      .from('phone_verification_attempts')
      .select('*')
      .eq('phone_number', phone_number)
      .eq('verification_code', hashedCode)
      .eq('verified', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1);

    if (attemptError || !attempts || attempts.length === 0) {
      console.error('Invalid or expired code');
      return new Response(
        JSON.stringify({ error: 'Ugyldig eller utløpt verifiseringskode' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Mark as verified
    await supabaseAdmin
      .from('phone_verification_attempts')
      .update({ verified: true })
      .eq('id', attempts[0].id);

    // Check if user exists with this phone number
    const { data: existingProfile } = await supabaseAdmin
      .from('profiles')
      .select('id, phone_number, full_name')
      .eq('phone_number', phone_number)
      .single();

    if (existingProfile) {
      // Existing user - generate magic link for automatic login
      console.log('Existing user found:', existingProfile.id);
      
      const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: existingProfile.id, // Using user ID as email is not available here
        options: {
          redirectTo: `${Deno.env.get('SUPABASE_URL')}/auth/v1/verify`
        }
      });

      if (linkError) {
        console.error('Error generating magic link:', linkError);
        // Fallback - return user exists but require password
        return new Response(
          JSON.stringify({ 
            user_exists: true,
            verified: true,
            phone_number,
            user_id: existingProfile.id,
            message: 'Verifisert! Skriv inn passord for å logge inn.'
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Extract the hash/token from the magic link
      const url = new URL(linkData.properties.action_link);
      const token = url.searchParams.get('token');
      const tokenHash = url.searchParams.get('token_hash');
      
      return new Response(
        JSON.stringify({ 
          user_exists: true,
          verified: true,
          phone_number,
          user_id: existingProfile.id,
          access_token: linkData.properties.access_token,
          refresh_token: linkData.properties.refresh_token,
          message: 'Verifisert! Logger inn...'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    } else {
      // New user - needs to complete registration
      console.log('New user, needs registration');
      return new Response(
        JSON.stringify({ 
          user_exists: false,
          verified: true,
          phone_number,
          message: 'Verifisert! Fullfør registreringen.'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

  } catch (error: any) {
    console.error('Error in verify-sms-login:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
