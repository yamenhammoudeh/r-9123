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
    
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { phone_number, code, email, redirect_to } = await req.json();

    if (!phone_number || !code || !email) {
      throw new Error('Telefonnummer, verifiseringskode og e-post er påkrevd');
    }

    console.log('Linking phone to user:', { phone_number, email });

    // Hash the provided code
    const hashedCode = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(code)
    ).then(buf => Array.from(new Uint8Array(buf))
      .map(b => b.toString(16).padStart(2, '0'))
      .join(''));

    // Verify the code is valid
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

    // Mark code as verified
    await supabaseAdmin
      .from('phone_verification_attempts')
      .update({ verified: true })
      .eq('id', attempts[0].id);

    // Get user by email
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.getUserByEmail(email);
    
    if (authError || !authData.user) {
      console.error('User not found by email:', authError);
      return new Response(
        JSON.stringify({ error: 'Kunne ikke finne bruker med denne e-posten' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = authData.user.id;
    console.log('Found user:', userId);

    // Update profile with phone number (using service role to bypass RLS)
    const { error: updateError } = await supabaseAdmin
      .from('profiles')
      .update({ 
        phone_number: phone_number,
        phone_verified: true 
      })
      .eq('id', userId);

    if (updateError) {
      console.error('Error updating profile:', updateError);
      return new Response(
        JSON.stringify({ error: 'Kunne ikke oppdatere profil' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Profile updated with phone number');

    // Generate magic link for login
    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: email,
    });

    if (linkError) {
      console.error('Error generating magic link:', linkError);
      return new Response(
        JSON.stringify({ error: 'Kunne ikke opprette innloggingslenke' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Magic link created, phone linked successfully');
    return new Response(
      JSON.stringify({ 
        linked: true,
        action_link: linkData.properties.action_link,
        message: 'Telefonnummer koblet! Logger inn...'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: any) {
    console.error('Error in link-phone-to-user:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
