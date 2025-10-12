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

    const { offerId } = await req.json();

    console.log('Processing new offer notification:', offerId);

    // Get offer details
    const { data: offer, error: offerError } = await supabase
      .from('offers')
      .select(`
        id,
        from_user_id,
        to_user_id,
        offer_type,
        coin_amount,
        listing_id,
        listings (title)
      `)
      .eq('id', offerId)
      .single();

    if (offerError) throw offerError;

    // Get sender profile
    const { data: sender } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', offer.from_user_id)
      .single();

    // Check notification preferences
    const { data: recipient } = await supabase
      .from('profiles')
      .select('notification_offers')
      .eq('id', offer.to_user_id)
      .single();

    if (recipient?.notification_offers === false) {
      console.log('Recipient has notifications disabled');
      return new Response(JSON.stringify({ message: 'Notifications disabled' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const listingTitle = offer.listings?.title || 'en leke';
    let offerDescription = '';

    if (offer.offer_type === 'swap') {
      offerDescription = 'vil bytte med deg';
    } else if (offer.offer_type === 'buy') {
      offerDescription = `tilbyr ${offer.coin_amount} mynter`;
    } else {
      offerDescription = 'har sendt et tilbud';
    }

    // Create database notification
    await supabase.from('notifications').insert({
      user_id: offer.to_user_id,
      type: 'offer',
      title: `Nytt tilbud fra ${sender?.full_name || 'En bruker'}`,
      message: `${sender?.full_name || 'En bruker'} ${offerDescription} for "${listingTitle}"`,
      link_url: `/offers/${offer.id}`
    });

    // Send push notification
    await supabase.functions.invoke('send-notification', {
      body: {
        userIds: [offer.to_user_id],
        title: `Nytt tilbud fra ${sender?.full_name || 'En bruker'}`,
        body: `${sender?.full_name || 'En bruker'} ${offerDescription} for "${listingTitle}"`,
        data: {
          type: 'offer',
          offerId: offer.id,
          url: `/offers/${offer.id}`
        }
      }
    });

    console.log('Sent notification to user:', offer.to_user_id);

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
