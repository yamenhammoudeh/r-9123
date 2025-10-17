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
    const { data: { user } } = await supabase.auth.getUser(token);

    if (!user) {
      throw new Error('Unauthorized');
    }

    const { invite_token } = await req.json();

    console.log(`Processing invite acceptance for token: ${invite_token}`);

    // Find the invite
    const { data: invite, error: inviteError } = await supabase
      .from('invites')
      .select('*')
      .eq('invite_token', invite_token)
      .single();

    if (inviteError || !invite) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired invite token' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check if already accepted
    if (invite.status === 'accepted') {
      return new Response(
        JSON.stringify({ error: 'Invite already used' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract referral code from token (format: uuid-referralcode)
    const referralCode = invite_token.split('-').pop();

    // Find referrer by referral code
    const { data: referrer } = await supabase
      .from('profiles')
      .select('id')
      .eq('referral_code', referralCode)
      .single();

    if (!referrer) {
      throw new Error('Referrer not found');
    }

    // Get referral settings
    const { data: settings } = await supabase
      .from('referral_settings')
      .select('coins_for_referrer, coins_for_referee')
      .single();

    const coinsForReferrer = settings?.coins_for_referrer || 20;
    const coinsForReferee = settings?.coins_for_referee || 20;

    // Check if referral already exists
    const { data: existingReferral } = await supabase
      .from('referrals')
      .select('*')
      .eq('referrer_id', referrer.id)
      .eq('referee_id', user.id)
      .single();

    if (!existingReferral) {
      // Create referral record
      const { error: referralError } = await supabase
        .from('referrals')
        .insert({
          referrer_id: referrer.id,
          referee_id: user.id,
          coins_awarded: false, // Will be set by trigger
        });

      if (referralError) {
        console.error('Error creating referral:', referralError);
      } else {
        console.log('Referral created successfully');
      }
    }

    // Update invite status
    await supabase
      .from('invites')
      .update({
        status: 'accepted',
        accepted_user_id: user.id,
        accepted_at: new Date().toISOString(),
      })
      .eq('id', invite.id);

    // Notify inviter
    await supabase.from('notifications').insert({
      user_id: invite.inviter_id,
      type: 'invite_accepted',
      title: 'Invitasjon godtatt! 🎉',
      message: 'Noen tok i mot invitasjonen din og ble med på Lekebytte!',
      link_url: '/profile',
    });

    return new Response(
      JSON.stringify({
        success: true,
        coins_awarded: {
          referrer: coinsForReferrer,
          referee: coinsForReferee,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in accept-invite:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
