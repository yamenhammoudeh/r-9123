import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';
const KEY = 'seed-7f3k29xq-lekebytte';
const users = [
  ['Ingrid Hansen','4006 Stavanger'],['Lars Johansen','4307 Sandnes'],['Sofie Olsen','4340 Bryne'],
  ['Magnus Larsen','5501 Haugesund'],['Emma Andersen','4050 Sola'],['Henrik Pedersen','4120 Tau'],
  ['Nora Nilsen','4370 Egersund'],['Jonas Kristiansen','4352 Kleppe'],['Thea Berg','4100 Jørpeland'],
  ['Elias Haugland','4020 Stavanger'],
];
const L: [string,string,string,string,string,number|null][] = [
 ['LEGO Duplo brannstasjon med bil','Leker','veldig god','swap','Komplett sett med brannbil, brannmann og hydrant. Sønnen min har vokst fra den. Bytter gjerne mot LEGO Classic.',250],
 ['Togbane i tre med tunnel','Leker','god','swap','Stor togbane i tre med tunnel, stasjon og tre vogner. Passer med BRIO.',300],
 ['Stor, myk teddybjørn','Dukker','god','giveaway','Koselig teddybjørn ca. 40 cm. Vasket og klar for en ny venn.',null],
 ['Barbie med ekstra klær','Dukker','som ny','swap','Barbie i rosa kjole med jakke, kjole, genser og bukse. Lite brukt.',150],
 ['Playmobil sjørøverskip','Leker','veldig god','sell','Stort sjørøverskip med tre figurer, skattekiste og hai. Alle seil er hele.',450],
 ['Bilbane med loop og 3 biler','Biler','god','swap','Bilbane med loop og utskyter. Tre lekebiler følger med.',120],
 ['Puslespill Bondegård 24 brikker','Puslespill','veldig god','giveaway','Alle brikker er med. Fint for 3-5 år.',null],
 ['Kosedyr enhjørning med regnbuemanke','Dukker','som ny','swap','Supermyk enhjørning, ca. 35 cm. Datteren vil heller ha noe LEGO.',150],
 ['Gyngehest i tre','Leker','god','sell','Klassisk hvit gyngehest med rød sal. Litt slitt maling, men stødig og fin.',600],
 ['Lekekjøkken i tre med kjeler','Leker','veldig god','sell','Hvitt lekekjøkken med ovn, vask og kokeplater. Gryte og panne følger med. Må hentes.',800],
 ['Radiostyrt monstertruck','Biler','god','swap','Rask fjernstyrt bil med store hjul. Oppladbart batteri følger med.',300],
 ['Ludo brettspill','Brettspill','god','giveaway','Klassisk Ludo med alle brikker og terning.',null],
 ['Magnetiske byggeklosser 60 stk','Leker','som ny','swap','Fargerike magnetfliser. Kan bygge tårn, hus og mye mer.',400],
 ['Sparkesykkel med tre hjul','Sport','god','sell','Blå sparkesykkel for 2-5 år. Hjul med lys. Justerbart styre.',200],
 ['Dukkevogn med babydukke','Dukker','veldig god','swap','Grå dukkevogn med kurv under. Babydukke og teppe følger med.',350],
 ['Xylofon i tre','Musikk','som ny','giveaway','Regnbuefarget xylofon med to køller. Ren lyd.',null],
 ['Kosekanin med lange ører','Dukker','god','swap','Myk grå kanin, ca. 30 cm. Godt likt, men vasket.',100],
 ['LEGO Friends hus med bil','Leker','veldig god','sell','Stort LEGO Friends-hus med tre figurer, bil og hage. Komplett med instruksjoner.',700],
 ['Dinosaursett 8 figurer','Leker','god','swap','T-rex, triceratops, stegosaurus og flere. Robuste figurer.',150],
 ['Samlekort i perm','Kort','veldig god','swap','Perm med ca. 150 samlekort. Bytter mot Pokémon-kort.',null],
 ['Kinetisk sand med former','Leker','som ny','giveaway','Sand i brett med skjell, stjerne og spade. Lite brukt.',null],
 ['Stor traktor med henger','Biler','veldig god','sell','Grønn lekebil-traktor med tippehenger. Perfekt til sandkassa.',350],
 ['Bildebøker for de minste (5 stk)','Bøker','god','giveaway','Fem fine bildebøker. Passer for 2-6 år.',null],
 ['Magnetisk tegnebrett','Leker','som ny','swap','Tegnebrett med penn og tre stempler. Ingen tusj som søles.',80],
 ['Stablebeger og stablering','Leker','god','giveaway','Fin babyleke. Fargerike beger og ring i tre.',null],
 ['Verktøykasse for små snekkere','Leker','veldig god','swap','Hammer, skrutrekker, sag og skruer i plast. Passer for 3+ år.',120],
 ['Dukkehus i tre med møbler','Dukker','veldig god','sell','Stort hvitt dukkehus med tre etasjer og mange møbler.',900],
 ['Ukulele for barn','Musikk','god','swap','Ekte ukulele i tre. Fin første instrument. Strenger er nye.',250],
 ['Fotball str. 3 og leggbeskyttere','Sport','god','sell','Fotball og leggskinn for barn 6-9 år.',150],
 ['Puttekasse og trekkehund i tre','Leker','som ny','swap','To fine treleker for de minste. Alle klosser er med.',180],
];
Deno.serve(async (req) => {
  const body = await req.json().catch(() => ({}));
  if (body.key !== KEY) return new Response('no', { status: 403 });
  const s = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const ids: string[] = []; const log: string[] = [];
  for (let i = 0; i < users.length; i++) {
    const [name, loc] = users[i];
    const email = `demo${i + 1}@lekebytte.no`;
    let { data, error } = await s.auth.admin.createUser({ email, password: crypto.randomUUID(), email_confirm: true, user_metadata: { full_name: name, role: 'child' } });
    let id = data?.user?.id;
    if (error) {
      const { data: list } = await s.auth.admin.listUsers({ perPage: 1000 });
      id = list.users.find((u) => u.email === email)?.id; log.push(`${email}: ${error.message}`);
    }
    if (!id) continue;
    ids.push(id);
    await s.from('profiles').update({ full_name: name, location: loc, bio: 'Bytter leker på Lekebytte 🧸', age_verified: true, has_seen_product_tour: true }).eq('id', id);
  }
  const rows = L.map((l, i) => {
    const uid = ids[i % ids.length];
    const created = new Date(Date.now() - (i * 17 + 3) * 3600_000).toISOString();
    return { user_id: uid, title: l[0], category: l[1], condition: l[2], listing_type: l[3], description: l[4], price: l[5],
      location: users[i % ids.length][1], status: 'active', images: [`/demo-leker/${String(i + 1).padStart(2, '0')}.jpg`], created_at: created, updated_at: created };
  });
  const { error } = await s.from('listings').insert(rows);
  return new Response(JSON.stringify({ users: ids.length, listingsError: error?.message ?? null, log }), { headers: { 'Content-Type': 'application/json' } });
});
