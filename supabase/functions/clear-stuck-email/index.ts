import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify the user making the request
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(token);
    
    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    // Check if user is admin
    const { data: roleData, error: roleError } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (roleError || !roleData) {
      throw new Error('User is not an admin');
    }

    // Get the email to clear from request body
    const { email } = await req.json();
    
    if (!email) {
      throw new Error('Missing email');
    }

    console.log(`Admin ${user.id} attempting to clear stuck email: ${email}`);

    // Try to find any users with this email (including unconfirmed), paginate through all users
    const normalized = String(email).trim().toLowerCase();
    const perPage = 200;
    let page = 1;
    let stuckUsers: any[] = [];
    while (true) {
      const { data, error: listError } = await supabaseClient.auth.admin.listUsers({ page, perPage });
      if (listError) {
        console.error('Error listing users (page ' + page + '):', listError);
        throw new Error('Kunne ikke hente brukerliste');
      }
      const batch = (data?.users || []).filter((u: any) =>
        (u.email && u.email.toLowerCase() === normalized) ||
        (u.raw_user_meta_data?.email && u.raw_user_meta_data.email.toLowerCase() === normalized) ||
        (u.phone && u.phone === email)
      );
      stuckUsers = stuckUsers.concat(batch);
      const hasMore = (data?.users?.length || 0) === perPage;
      console.log(`Scanned page ${page}, found ${batch.length} matches (total ${stuckUsers.length})`);
      if (!hasMore) break;
      page++;
    }
    // De-duplicate by id
    const seen = new Set<string>();
    stuckUsers = stuckUsers.filter((u: any) => {
      if (seen.has(u.id)) return false;
      seen.add(u.id);
      return true;
    });

    console.log(`Found ${stuckUsers.length} users matching email: ${email}`);

    // Delete all found users
    const deletionResults = [];
    for (const stuckUser of stuckUsers) {
      console.log(`Deleting user ${stuckUser.id} with email ${stuckUser.email}`);
      
      // Delete from profiles first
      await supabaseClient
        .from('profiles')
        .delete()
        .eq('id', stuckUser.id);
      
      // Delete from user_roles
      await supabaseClient
        .from('user_roles')
        .delete()
        .eq('user_id', stuckUser.id);
      
      // Delete from auth
      const { error: deleteError } = await supabaseClient.auth.admin.deleteUser(stuckUser.id);
      
      deletionResults.push({
        userId: stuckUser.id,
        email: stuckUser.email,
        success: !deleteError,
        error: deleteError?.message
      });
    }

    // Log audit
    await supabaseClient.from('admin_audit_log').insert({
      admin_id: user.id,
      action: 'clear_stuck_email',
      entity_type: 'email',
      entity_id: email,
      details: { deletionResults, email },
    });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Cleared ${stuckUsers.length} stuck account(s) for ${email}`,
        results: deletionResults
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in clear-stuck-email function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
