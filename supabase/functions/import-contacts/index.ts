import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Contact {
  external_id: string;
  display_name: string;
  email?: string;
  phone?: string;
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

    const { access_token, provider = 'google' } = await req.json();

    console.log(`Starting contact import for user ${user.id} from ${provider}`);

    // Check if user has valid consent
    const { data: consent } = await supabase
      .from('consents')
      .select('*')
      .eq('user_id', user.id)
      .eq('purpose', 'contact_import')
      .is('withdrawn_at', null)
      .single();

    if (!consent) {
      return new Response(
        JSON.stringify({ error: 'No valid consent found. Please grant consent first.' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check age and parental consent for children
    const { data: profile } = await supabase
      .from('profiles')
      .select('date_of_birth, age_verified, parent_consent_verified')
      .eq('id', user.id)
      .single();

    if (profile?.date_of_birth) {
      const age = new Date().getFullYear() - new Date(profile.date_of_birth).getFullYear();
      if (age < 13 && !profile.parent_consent_verified) {
        return new Response(
          JSON.stringify({ error: 'Parental consent required for users under 13.' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // Create import record
    const { data: importRecord, error: importError } = await supabase
      .from('contact_imports')
      .insert({
        user_id: user.id,
        provider,
        status: 'in_progress',
        consent_version: consent.version,
        requested_scopes: { scopes: ['contacts.readonly'] }
      })
      .select()
      .single();

    if (importError) throw importError;

    console.log(`Import record created: ${importRecord.id}`);

    // Fetch contacts from Google People API
    const contactsResponse = await fetch(
      'https://people.googleapis.com/v1/people/me/connections?personFields=names,emailAddresses,phoneNumbers&pageSize=1000',
      {
        headers: {
          'Authorization': `Bearer ${access_token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!contactsResponse.ok) {
      throw new Error(`Google API error: ${contactsResponse.statusText}`);
    }

    const contactsData = await contactsResponse.json();
    const connections = contactsData.connections || [];

    console.log(`Fetched ${connections.length} contacts from Google`);

    // Process and normalize contacts
    const SALT = Deno.env.get('CONTACT_HASH_SALT')!;
    const processedContacts: Contact[] = [];
    const contactsToInsert = [];

    for (const contact of connections) {
      const name = contact.names?.[0]?.displayName || 'Unknown';
      const email = contact.emailAddresses?.[0]?.value;
      const phone = contact.phoneNumbers?.[0]?.value;

      if (!email && !phone) continue; // Skip contacts without email or phone

      const normalizedEmail = email ? email.toLowerCase().trim() : null;
      const normalizedPhone = phone ? phone.replace(/\D/g, '') : null;

      const hashedEmail = normalizedEmail 
        ? await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(SALT + normalizedEmail)
          ).then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''))
        : null;

      const hashedPhone = normalizedPhone
        ? await crypto.subtle.digest(
            'SHA-256',
            new TextEncoder().encode(SALT + normalizedPhone)
          ).then(buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join(''))
        : null;

      contactsToInsert.push({
        import_id: importRecord.id,
        user_id: user.id,
        external_contact_id: contact.resourceName,
        display_name: name,
        email: normalizedEmail,
        phone: normalizedPhone,
        source_provider: provider,
        hashed_email: hashedEmail,
        hashed_phone: hashedPhone,
      });

      processedContacts.push({
        external_id: contact.resourceName,
        display_name: name,
        email: normalizedEmail || undefined,
        phone: normalizedPhone || undefined,
      });
    }

    // Insert contacts in batches
    const batchSize = 100;
    for (let i = 0; i < contactsToInsert.length; i += batchSize) {
      const batch = contactsToInsert.slice(i, i + batchSize);
      const { error: insertError } = await supabase
        .from('contacts_raw')
        .insert(batch);
      
      if (insertError) {
        console.error('Error inserting contacts:', insertError);
      }
    }

    console.log(`Inserted ${contactsToInsert.length} contacts`);

    // Find matches
    const hashedEmails = contactsToInsert.map(c => c.hashed_email).filter(Boolean);
    const hashedPhones = contactsToInsert.map(c => c.hashed_phone).filter(Boolean);

    // Query profiles with matching hashed emails or phones
    const { data: emailMatches } = await supabase
      .from('profiles')
      .select('id, full_name, avatar_url, phone_number')
      .or(`phone_number.in.(${hashedPhones.join(',')})`);

    const matchedUserIds = new Set<string>();
    const matchesToInsert = [];

    // Create friend matches (deduplicated)
    if (emailMatches) {
      for (const match of emailMatches) {
        if (match.id === user.id) continue; // Skip self
        if (matchedUserIds.has(match.id)) continue; // Skip duplicates

        matchedUserIds.add(match.id);
        matchesToInsert.push({
          user_id: user.id,
          matched_user_id: match.id,
          match_type: 'email',
          confidence_score: 1.0,
        });
      }
    }

    // Insert matches
    if (matchesToInsert.length > 0) {
      await supabase.from('friend_matches').insert(matchesToInsert);
    }

    console.log(`Found ${matchesToInsert.length} friend matches`);

    // Update import record
    await supabase
      .from('contact_imports')
      .update({
        status: 'done',
        total_fetched: contactsToInsert.length,
        total_matched: matchesToInsert.length,
        completed_at: new Date().toISOString(),
      })
      .eq('id', importRecord.id);

    // Notify user about matches
    if (matchesToInsert.length > 0) {
      await supabase.from('notifications').insert({
        user_id: user.id,
        type: 'contact_import_complete',
        title: 'Kontakter importert! 🎉',
        message: `Du har ${matchesToInsert.length} venner på Lekebytte!`,
        link_url: '/friends',
      });
    }

    return new Response(
      JSON.stringify({
        import_id: importRecord.id,
        total_fetched: contactsToInsert.length,
        total_matched: matchesToInsert.length,
        status: 'done',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in import-contacts:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
