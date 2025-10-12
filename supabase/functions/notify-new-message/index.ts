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

    const { messageId, conversationId, senderId } = await req.json();

    console.log('Processing new message notification:', { messageId, conversationId, senderId });

    // Get conversation participants (excluding sender)
    const { data: participants, error: participantsError } = await supabase
      .from('conversation_participants')
      .select('user_id')
      .eq('conversation_id', conversationId)
      .neq('user_id', senderId);

    if (participantsError) throw participantsError;

    if (!participants || participants.length === 0) {
      console.log('No recipients found');
      return new Response(JSON.stringify({ message: 'No recipients' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Get sender profile
    const { data: sender } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', senderId)
      .single();

    // Get message content
    const { data: message } = await supabase
      .from('messages')
      .select('content')
      .eq('id', messageId)
      .single();

    const recipientIds = participants.map(p => p.user_id);

    // Check notification preferences
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, notification_messages')
      .in('id', recipientIds);

    const enabledRecipients = profiles
      ?.filter(p => p.notification_messages !== false)
      .map(p => p.id) || [];

    if (enabledRecipients.length === 0) {
      console.log('No recipients with notifications enabled');
      return new Response(JSON.stringify({ message: 'No enabled recipients' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Create database notifications
    const notifications = enabledRecipients.map(userId => ({
      user_id: userId,
      type: 'message',
      title: `Ny melding fra ${sender?.full_name || 'En bruker'}`,
      message: message?.content?.substring(0, 100) || 'Du har fått en ny melding',
      link_url: `/messages/${conversationId}`
    }));

    await supabase.from('notifications').insert(notifications);

    // Send push notifications
    await supabase.functions.invoke('send-notification', {
      body: {
        userIds: enabledRecipients,
        title: `Ny melding fra ${sender?.full_name || 'En bruker'}`,
        body: message?.content?.substring(0, 100) || 'Du har fått en ny melding',
        data: {
          type: 'message',
          conversationId,
          url: `/messages/${conversationId}`
        }
      }
    });

    console.log(`Sent notifications to ${enabledRecipients.length} users`);

    return new Response(
      JSON.stringify({ success: true, count: enabledRecipients.length }),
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
