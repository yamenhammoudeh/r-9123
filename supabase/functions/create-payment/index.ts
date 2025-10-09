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
    const { packageId, paymentMethod, amount } = await req.json();
    
    const authHeader = req.headers.get('Authorization')!;
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      throw new Error('Not authenticated');
    }

    // Create payment transaction record
    const { data: transaction, error: transactionError } = await supabaseClient
      .from('payment_transactions')
      .insert({
        user_id: user.id,
        payment_method: paymentMethod,
        amount_paid: amount,
        coins_purchased: packageId,
        payment_status: 'pending',
      })
      .select()
      .single();

    if (transactionError) throw transactionError;

    let paymentUrl = '';

    // Route to correct payment provider
    switch (paymentMethod) {
      case 'stripe':
        // Stripe checkout (will be implemented separately with Lovable Stripe integration)
        paymentUrl = `/api/stripe-checkout/${transaction.id}`;
        break;
      case 'vipps':
        // Vipps payment initiation
        paymentUrl = `/api/vipps-payment/${transaction.id}`;
        break;
      case 'paypal':
        // PayPal order creation
        paymentUrl = `/api/paypal-payment/${transaction.id}`;
        break;
      default:
        throw new Error('Invalid payment method');
    }

    return new Response(
      JSON.stringify({ paymentUrl, transactionId: transaction.id }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Payment creation error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
