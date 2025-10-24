// Deno Edge Function: reset-sms-cooldown
// Allows an authenticated admin to clear recent phone verification attempts for a phone number

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: { ...corsHeaders } });
  }

  try {
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
    const SUPABASE_ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    });

    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });
    }

    const { phone_number } = await req.json();
    if (!phone_number || typeof phone_number !== 'string') {
      return Response.json({ error: 'phone_number is required' }, { status: 400, headers: corsHeaders });
    }

    // Use service role to bypass RLS for administrative cleanup
    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { error: delError } = await admin
      .from('phone_verification_attempts')
      .delete()
      .eq('phone_number', phone_number);

    if (delError) {
      return Response.json({ error: delError.message }, { status: 500, headers: corsHeaders });
    }

    return Response.json({ ok: true, phone_number }, { status: 200, headers: corsHeaders });
  } catch (err) {
    console.error('reset-sms-cooldown error', err);
    const message = err?.message ?? 'Unknown error';
    return Response.json({ error: message }, { status: 500, headers: corsHeaders });
  }
});