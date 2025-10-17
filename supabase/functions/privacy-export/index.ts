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

    console.log(`Exporting contact data for user ${user.id}`);

    // Gather all contact-related data
    const [
      { data: imports },
      { data: contacts },
      { data: matches },
      { data: invitesSent },
      { data: invitesReceived },
      { data: consents },
    ] = await Promise.all([
      supabase.from('contact_imports').select('*').eq('user_id', user.id),
      supabase.from('contacts_raw').select('*').eq('user_id', user.id),
      supabase.from('friend_matches').select('*').eq('user_id', user.id),
      supabase.from('invites').select('*').eq('inviter_id', user.id),
      supabase.from('invites').select('*').eq('recipient_email', user.email),
      supabase.from('consents').select('*').eq('user_id', user.id),
    ]);

    const exportData = {
      export_date: new Date().toISOString(),
      user_id: user.id,
      contact_imports: imports || [],
      imported_contacts: (contacts || []).map(c => ({
        display_name: c.display_name,
        import_date: c.created_at,
        source: c.source_provider,
        // Don't export hashed values for privacy
      })),
      friend_matches: (matches || []).map(m => ({
        matched_user_id: m.matched_user_id,
        match_type: m.match_type,
        matched_date: m.created_at,
      })),
      invites_sent: (invitesSent || []).map(i => ({
        channel: i.channel,
        recipient_email: i.recipient_email,
        recipient_phone: i.recipient_phone,
        status: i.status,
        sent_date: i.sent_at,
      })),
      invites_received: (invitesReceived || []).map(i => ({
        from_user: i.inviter_id,
        channel: i.channel,
        status: i.status,
        received_date: i.created_at,
      })),
      consents: consents || [],
    };

    return new Response(
      JSON.stringify(exportData, null, 2),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="lekebytte-contact-data-${user.id}.json"`,
        }
      }
    );

  } catch (error) {
    console.error('Error in privacy-export:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
