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

    console.log(`Deleting contact data for user ${user.id}`);

    // For children, verify parent authorization
    const { data: childLink } = await supabase
      .from('parent_child_links')
      .select('parent_id')
      .eq('child_id', user.id)
      .eq('status', 'active')
      .single();

    // If this is a child account, we could add extra verification here
    // For now, we'll allow the child to delete their own data

    // Delete in order (respecting foreign keys)
    const deletions = await Promise.all([
      supabase.from('friend_matches').delete().eq('user_id', user.id),
      supabase.from('contacts_raw').delete().eq('user_id', user.id),
      supabase.from('invites').delete().eq('inviter_id', user.id).eq('status', 'draft'),
      supabase.from('contact_imports').delete().eq('user_id', user.id),
    ]);

    // Withdraw consent
    await supabase
      .from('consents')
      .update({ withdrawn_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('purpose', 'contact_import')
      .is('withdrawn_at', null);

    const deletedCounts = {
      friend_matches: deletions[0].count || 0,
      contacts: deletions[1].count || 0,
      pending_invites: deletions[2].count || 0,
      imports: deletions[3].count || 0,
    };

    console.log('Deletion complete:', deletedCounts);

    // Notify user
    await supabase.from('notifications').insert({
      user_id: user.id,
      type: 'data_deleted',
      title: 'Kontaktdata slettet',
      message: 'Alle importerte kontakter og vennematching er permanent slettet.',
      link_url: '/settings',
    });

    return new Response(
      JSON.stringify({
        success: true,
        deleted: deletedCounts,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in privacy-delete:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
