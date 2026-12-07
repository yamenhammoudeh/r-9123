import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.74.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Create client with service role to bypass RLS
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Get the calling user's ID from the JWT
    const jwt = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(jwt);
    
    if (userError || !user) {
      console.error('Auth error:', userError);
      throw new Error('Unauthorized');
    }

    const buyerId = user.id;
    // sellerId: the listing owner (caller is the buyer).
    // otherUserId: the other person in a swap, when the caller may be the owner (e.g. arranging a meeting).
    const { listingId, sellerId: sellerIdIn, otherUserId } = await req.json();
    const sellerId = otherUserId || sellerIdIn;

    if (!listingId || !sellerId) {
      throw new Error('Missing listingId or sellerId');
    }
    if (sellerId === buyerId) {
      throw new Error('Kan ikke starte en samtale med deg selv');
    }

    console.log('Creating/getting conversation for:', { buyerId, sellerId, listingId });

    // Validate that the listing belongs to the seller
    const { data: listing, error: listingError } = await supabaseAdmin
      .from('listings')
      .select('user_id')
      .eq('id', listingId)
      .single();

    if (listingError || !listing) {
      console.error('Listing not found:', listingError);
      throw new Error('Listing not found');
    }

    // One of the two must own the toy the chat is about.
    if (listing.user_id !== sellerId && !(otherUserId && listing.user_id === buyerId)) {
      console.error('Listing does not belong to seller');
      throw new Error('Invalid seller for this listing');
    }

    // Check if conversation already exists for this listing with both participants
    const { data: existingConversations, error: convError } = await supabaseAdmin
      .from('conversations')
      .select(`
        id,
        conversation_participants(user_id)
      `)
      .eq('listing_id', listingId);

    if (convError) {
      console.error('Error fetching conversations:', convError);
      throw convError;
    }

    // Find a conversation that has both the buyer and seller as participants
    let conversationId = null;
    if (existingConversations) {
      for (const conv of existingConversations) {
        const participantIds = conv.conversation_participants?.map((p: any) => p.user_id) || [];
        if (participantIds.includes(buyerId) && participantIds.includes(sellerId)) {
          conversationId = conv.id;
          console.log('Found existing conversation:', conversationId);
          break;
        }
      }
    }

    // If no conversation exists, create one
    if (!conversationId) {
      console.log('Creating new conversation');
      
      const { data: newConversation, error: createError } = await supabaseAdmin
        .from('conversations')
        .insert({ listing_id: listingId })
        .select()
        .single();

      if (createError) {
        console.error('Error creating conversation:', createError);
        throw createError;
      }

      conversationId = newConversation.id;
      console.log('Created conversation:', conversationId);

      // Add both participants (buyer and seller)
      const { error: participantsError } = await supabaseAdmin
        .from('conversation_participants')
        .insert([
          { conversation_id: conversationId, user_id: buyerId },
          { conversation_id: conversationId, user_id: sellerId }
        ]);

      if (participantsError) {
        console.error('Error adding participants:', participantsError);
        throw participantsError;
      }

      console.log('Added participants to conversation');
    }

    return new Response(
      JSON.stringify({ conversationId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in create-or-get-conversation:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
