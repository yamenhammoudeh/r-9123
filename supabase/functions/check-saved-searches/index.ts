import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SavedSearch {
  id: string;
  user_id: string;
  search_name: string;
  search_query: string | null;
  categories: string[];
  listing_types: string[];
  max_distance: number | null;
  min_price: number | null;
  max_price: number | null;
  condition: string | null;
  notifications_enabled: boolean;
  notification_frequency: string;
  last_notified_at: string | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    console.log("Checking saved searches for new matches...");

    // Get all saved searches with notifications enabled
    const { data: savedSearches, error: searchesError } = await supabaseClient
      .from("saved_searches")
      .select("*")
      .eq("notifications_enabled", true);

    if (searchesError) {
      throw searchesError;
    }

    console.log(`Found ${savedSearches?.length || 0} saved searches with notifications enabled`);

    for (const search of (savedSearches as SavedSearch[]) || []) {
      const now = new Date();
      const lastNotified = search.last_notified_at ? new Date(search.last_notified_at) : null;

      // Check if it's time to send notification based on frequency
      let shouldNotify = false;
      if (!lastNotified) {
        shouldNotify = true;
      } else {
        const hoursSinceLastNotification = (now.getTime() - lastNotified.getTime()) / (1000 * 60 * 60);
        
        if (search.notification_frequency === "instant") {
          shouldNotify = hoursSinceLastNotification >= 1; // At least 1 hour
        } else if (search.notification_frequency === "daily") {
          shouldNotify = hoursSinceLastNotification >= 24;
        } else if (search.notification_frequency === "weekly") {
          shouldNotify = hoursSinceLastNotification >= 168;
        }
      }

      if (!shouldNotify) {
        console.log(`Skipping search ${search.id} - not time yet`);
        continue;
      }

      // Build query for new listings
      let query = supabaseClient
        .from("listings")
        .select("id, title, created_at")
        .eq("status", "active");

      // Apply search criteria
      if (search.search_query) {
        query = query.or(`title.ilike.%${search.search_query}%,description.ilike.%${search.search_query}%`);
      }

      if (search.categories && search.categories.length > 0) {
        query = query.in("category", search.categories);
      }

      if (search.listing_types && search.listing_types.length > 0) {
        query = query.in("listing_type", search.listing_types);
      }

      if (search.min_price !== null) {
        query = query.gte("price", search.min_price);
      }

      if (search.max_price !== null) {
        query = query.lte("price", search.max_price);
      }

      if (search.condition) {
        query = query.eq("condition", search.condition);
      }

      // Only get listings created since last notification
      if (lastNotified) {
        query = query.gt("created_at", lastNotified.toISOString());
      }

      const { data: newListings, error: listingsError } = await query;

      if (listingsError) {
        console.error(`Error fetching listings for search ${search.id}:`, listingsError);
        continue;
      }

      if (newListings && newListings.length > 0) {
        console.log(`Found ${newListings.length} new matches for search "${search.search_name}"`);

        // Create search notifications for each new listing
        const searchNotifications = newListings.map((listing) => ({
          saved_search_id: search.id,
          listing_id: listing.id,
        }));

        await supabaseClient
          .from("search_notifications")
          .insert(searchNotifications);

        // Check notification preferences
        const { data: userProfile } = await supabaseClient
          .from("profiles")
          .select("notification_searches")
          .eq("id", search.user_id)
          .single();

        if (userProfile?.notification_searches !== false) {
          // Create a user notification
          await supabaseClient.from("notifications").insert({
            user_id: search.user_id,
            type: `search_alert_${search.notification_frequency}`,
            title: "Nye treff på lagret søk! 🎯",
            message: `Du har ${newListings.length} nye ${newListings.length === 1 ? 'treff' : 'treff'} på "${search.search_name}"`,
            link_url: `/search?savedSearchId=${search.id}`,
          });

          // Send push notification
          await supabaseClient.functions.invoke("send-notification", {
            body: {
              userIds: [search.user_id],
              title: "Nye treff på lagret søk! 🎯",
              body: `Du har ${newListings.length} nye ${newListings.length === 1 ? 'treff' : 'treff'} på "${search.search_name}"`,
              data: {
                type: "search_match",
                searchId: search.id,
                url: `/search?savedSearchId=${search.id}`,
              },
            },
          });
        }

        // Update last_notified_at
        await supabaseClient
          .from("saved_searches")
          .update({ last_notified_at: now.toISOString() })
          .eq("id", search.id);

        console.log(`Notification sent for search "${search.search_name}"`);
      } else {
        console.log(`No new matches for search "${search.search_name}"`);
      }
    }

    return new Response(
      JSON.stringify({ success: true, message: "Saved searches checked successfully" }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error("Error in check-saved-searches function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
