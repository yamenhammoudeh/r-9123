import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
import { chatCompletion } from '../_shared/aiProvider.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const isDemo = (email?: string | null) => !!email && /^demo\d+@lekebytte\.no$/i.test(email);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
  try {
    const s = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '');
    const { data: { user } } = await s.auth.getUser(token);
    if (!user) return json({ error: 'unauthorized' }, 401);
    const { conversationId } = await req.json();
    if (!conversationId) return json({ error: 'missing conversationId' }, 400);

    const { data: parts } = await s.from('conversation_participants').select('user_id').eq('conversation_id', conversationId);
    if (!parts?.some((p) => p.user_id === user.id)) return json({ error: 'forbidden' }, 403);
    const otherIds = parts.filter((p) => p.user_id !== user.id).map((p) => p.user_id);
    const { data: others } = await s.from('profiles').select('id, full_name, email').in('id', otherIds);
    const bot = others?.find((o) => isDemo(o.email));
    if (!bot) return json({ skipped: 'not demo' });

    const { data: conv } = await s.from('conversations').select('listing_id').eq('id', conversationId).single();
    let toy = 'leken';
    if (conv?.listing_id) {
      const { data: l } = await s.from('listings').select('title').eq('id', conv.listing_id).single();
      if (l?.title) toy = l.title;
    }
    const { data: msgs } = await s.from('messages').select('sender_id, content, created_at')
      .eq('conversation_id', conversationId).order('created_at', { ascending: false }).limit(12);
    const history = (msgs ?? []).reverse();
    if (!history.length || history[history.length - 1].sender_id === bot.id) return json({ skipped: 'last is bot' });
    const botReplies = history.filter((m) => m.sender_id === bot.id).length;

    const firstName = (bot.full_name ?? '').split(' ')[0] || 'Jeg';
    const system = `Du er ${firstName}, en vennlig forelder i Rogaland som har lagt ut "${toy}" på Lekebytte, en app der barn bytter leker.
Svar alltid på norsk bokmål, kort (1-2 setninger), uformelt og hyggelig, som en ekte chatmelding. Ingen emojier utover maks én.
Viktig: Leken er dessverre allerede lovet bort – noen andre skal hente den snart. Si det høflig${botReplies === 0 ? ' og takk for interessen' : ''}. Foreslå gjerne at de ser på andre leker i appen. Ikke avtal møte, ikke gi ut adresse eller telefonnummer, og ikke avslør at du er en bot.`;
    const ai = await chatCompletion({
      temperature: 0.8, maxTokens: 600,
      messages: [{ role: 'system', content: system }, ...history.map((m) => ({ role: (m.sender_id === bot.id ? 'assistant' : 'user') as 'assistant' | 'user', content: String(m.content).replace(/\[\[ORDER[^\]]*\]\]/g, '') }))],
    });
    const reply = ai.content?.trim();
    if (!reply) return json({ skipped: 'empty' });

    await new Promise((r) => setTimeout(r, 4000 + Math.random() * 4000));
    const { error } = await s.from('messages').insert({ conversation_id: conversationId, sender_id: bot.id, content: reply });
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
