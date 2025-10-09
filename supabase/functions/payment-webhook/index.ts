import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transactionId, status, externalId } = await req.json();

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

    // Get transaction
    const { data: transaction, error: fetchError } = await supabaseClient
      .from('payment_transactions')
      .select('*')
      .eq('id', transactionId)
      .single();

    if (fetchError) throw fetchError;

    // Update transaction status
    const { error: updateError } = await supabaseClient
      .from('payment_transactions')
      .update({
        payment_status: status,
        external_transaction_id: externalId,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
      })
      .eq('id', transactionId);

    if (updateError) throw updateError;

    // If payment successful, add coins to user
    if (status === 'completed') {
      const { error: coinsError } = await supabaseClient.rpc('increment_user_coins', {
        user_id: transaction.user_id,
        coins_to_add: transaction.coins_purchased,
      });

      if (coinsError) throw coinsError;

      // Add wallet entry
      await supabaseClient.from('wallets').insert({
        user_id: transaction.user_id,
        amount: transaction.coins_purchased,
        type: 'earned',
        description: `Kjøpt ${transaction.coins_purchased} coins`,
      });

      console.log(`Added ${transaction.coins_purchased} coins to user ${transaction.user_id}`);
    }

    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
