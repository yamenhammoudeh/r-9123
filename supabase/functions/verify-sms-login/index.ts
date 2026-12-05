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

    // Check if user exists with this phone number (normalize common formats)
    const digits = phone_number.replace(/[^0-9]/g, '');
    const variants = Array.from(new Set([
      phone_number,
      digits,
      digits.startsWith('47') ? digits.slice(2) : undefined, // local NO without country
      digits.startsWith('0047') ? digits.slice(4) : undefined,
      `+${digits}`,
    ].filter(Boolean)));

    let { data: profileRows, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('id, phone_number, full_name')
      .in('phone_number', variants as string[])
      .limit(1);

    if (profileError) {
      console.error('Profile lookup error:', profileError);
    }

    let existingProfile = profileRows && profileRows.length > 0 ? profileRows[0] : null;

    // Fallback: search with ilike for formats with spaces or other variations
    if (!existingProfile) {
      const { data: fallbackRows } = await supabaseAdmin
        .from('profiles')
        .select('id, phone_number, full_name')
        .or(`phone_number.ilike.%${digits}%,phone_number.ilike.%+47${digits.startsWith('47') ? digits.slice(2) : digits}%`)
        .limit(1);
      
      existingProfile = fallbackRows && fallbackRows.length > 0 ? fallbackRows[0] : null;
    }

    if (existingProfile) {
      // Existing user - generate magic link for automatic login
      console.log('Existing user found:', existingProfile.id);
      
      // Get the user from auth.users
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.getUserById(existingProfile.id);
      
      if (authError || !authUser.user) {
        console.error('Error getting auth user:', authError);
        return new Response(
          JSON.stringify({ error: 'Kunne ikke finne brukerkonto' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Generate magic link for automatic login with proper redirect
      const userEmail = authUser.user.email || `${existingProfile.id}@placeholder.local`;
      
      // Get the app URL from request origin or referer
      const origin = req.headers.get('origin') || 
        req.headers.get('referer')?.match(/^https?:\/\/[^\/]+/)?.[0] ||
        Deno.env.get('SITE_URL') || 'https://app.lekebytte.no';
      
      const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'magiclink',
        email: userEmail,
        options: {
          redirectTo: `${origin}/auth-callback`
        }
      });

      if (linkError) {
        console.error('Error generating magic link:', linkError);
        return new Response(
          JSON.stringify({ error: 'Kunne ikke opprette innloggingslenke' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      console.log('Magic link created for existing user');
      return new Response(
        JSON.stringify({ 
          user_exists: true,
          verified: true,
          phone_number,
          user_id: existingProfile.id,
          full_name: existingProfile.full_name,
          action_link: linkData.properties.action_link,
          // Lets the app log in directly (verifyOtp) without a browser redirect – works in the iOS app too.
          token_hash: linkData.properties.hashed_token,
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
