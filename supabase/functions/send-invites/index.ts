import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";
import { Resend } from "npm:resend@2.0.0";

// Created per request: a missing key must not crash the whole function at startup.
async function getResend(supabase: any): Promise<Resend | null> {
  let key = Deno.env.get('RESEND_API_KEY') || '';
  if (!key) {
    const { data } = await supabase.from('admin_settings').select('setting_value').eq('setting_key', 'resend_api_key').maybeSingle();
    key = typeof data?.setting_value === 'string' ? data.setting_value.trim() : '';
  }
  return key ? new Resend(key) : null;
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InviteRequest {
  channel: 'email' | 'sms' | 'sharelink';
  recipients: Array<{
    email?: string;
    phone?: string;
    name?: string;
  }>;
  message?: string;
}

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

    const { channel, recipients, message: customMessage }: InviteRequest = await req.json();

    console.log(`Sending ${recipients.length} invites via ${channel} for user ${user.id}`);

    // Check rate limits
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: dailyLimit } = await supabase
      .from('invite_rate_limits')
      .select('*')
      .eq('user_id', user.id)
      .eq('period', 'daily')
      .gte('reset_at', today.toISOString())
      .single();

    const dailyUsed = dailyLimit?.used_count || 0;
    const dailyMax = 20;

    if (dailyUsed + recipients.length > dailyMax) {
      return new Response(
        JSON.stringify({ 
          error: `Daily limit exceeded. You can send ${dailyMax - dailyUsed} more invites today.` 
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get sender profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, referral_code')
      .eq('id', user.id)
      .single();

    if (!profile?.referral_code) {
      throw new Error('User does not have a referral code');
    }

    const senderName = profile.full_name || 'En venn';
    // SITE_URL is set on the self-hosted server; on Lovable Cloud it is unset and the old behaviour is kept
    const appUrl = Deno.env.get('SITE_URL') || 'https://app.lekebytte.no';
    const referralUrl = `${appUrl}/auth?ref=${profile.referral_code}`;

    const defaultMessage = `Hei! 👋

Jeg bruker Lekebytte for å bytte leker trygt med venner og familie. 

Bli med her: ${referralUrl}

Vi kan matche og bytte enkelt når du er med! 
(Foreldre kan kontrollere alt i appen.)

Hilsen ${senderName}`;

    const finalMessage = customMessage || defaultMessage;

    const invitesToCreate = [];
    const invitesSent = [];

    for (const recipient of recipients) {
      const inviteToken = crypto.randomUUID();
      const tokenWithRef = `${inviteToken}-${profile.referral_code}`;

      // Create invite record
      const { data: invite, error: inviteError } = await supabase
        .from('invites')
        .insert({
          inviter_id: user.id,
          channel,
          recipient_email: recipient.email,
          recipient_phone: recipient.phone,
          invite_message: finalMessage,
          invite_token: tokenWithRef,
          status: 'queued',
        })
        .select()
        .single();

      if (inviteError) {
        console.error('Error creating invite:', inviteError);
        continue;
      }

      invitesToCreate.push(invite);

      // Send based on channel
      if (channel === 'email' && recipient.email) {
        try {
          const resend = await getResend(supabase);
          if (!resend) throw new Error('E-post er ikke satt opp: legg inn Resend API-nøkkel under Admin → E-post');
          const { error: emailError } = await resend.emails.send({
            from: 'Lekebytte <onboarding@resend.dev>',
            to: [recipient.email],
            subject: `${senderName} inviterer deg til Lekebytte! 🎁`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #2563eb;">Du er invitert til Lekebytte!</h2>
                <p style="white-space: pre-wrap;">${finalMessage}</p>
                <a href="${referralUrl}" 
                   style="display: inline-block; background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin: 16px 0;">
                  Bli med nå
                </a>
                <hr style="margin: 24px 0; border: none; border-top: 1px solid #e5e7eb;">
                <p style="font-size: 12px; color: #6b7280;">
                  Hvis du ikke vil motta flere invitasjoner, 
                  <a href="${Deno.env.get('SUPABASE_URL')}/unsubscribe?token=${tokenWithRef}">klikk her</a>.
                </p>
              </div>
            `,
          });

          if (emailError) {
            console.error('Email send error:', emailError);
            await supabase
              .from('invites')
              .update({ status: 'failed' })
              .eq('id', invite.id);
          } else {
            await supabase
              .from('invites')
              .update({ status: 'sent', sent_at: new Date().toISOString() })
              .eq('id', invite.id);
            invitesSent.push(invite);
          }
        } catch (e) {
          console.error('Email exception:', e);
        }
      } else if (channel === 'sharelink') {
        // For sharelink, just mark as sent
        await supabase
          .from('invites')
          .update({ status: 'sent', sent_at: new Date().toISOString() })
          .eq('id', invite.id);
        invitesSent.push(invite);
      }
    }

    // Update rate limits
    if (dailyLimit) {
      await supabase
        .from('invite_rate_limits')
        .update({ used_count: dailyUsed + invitesSent.length })
        .eq('id', dailyLimit.id);
    } else {
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      await supabase
        .from('invite_rate_limits')
        .insert({
          user_id: user.id,
          period: 'daily',
          limit_count: dailyMax,
          used_count: invitesSent.length,
          reset_at: tomorrow.toISOString(),
        });
    }

    return new Response(
      JSON.stringify({
        sent: invitesSent.length,
        failed: recipients.length - invitesSent.length,
        share_url: channel === 'sharelink' ? referralUrl : null,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in send-invites:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
