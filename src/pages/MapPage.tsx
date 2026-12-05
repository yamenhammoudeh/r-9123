import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, Minus, Locate, List } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import "leaflet.markercluster";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { ScrollArea } from "@/components/ui/scroll-area";
import { geocodePlace, cachedPlace } from "@/lib/geocode";
import ToyCard from "@/components/ToyCard";

// Ensure Leaflet default icons load correctly
// @ts-expect-error - private API used for CDN icons
delete (L.Icon.Default.prototype)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const MapPage = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const markerClusterRef = useRef<L.MarkerClusterGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [visibleListings, setVisibleListings] = useState<any[]>([]);
  const [listingCount, setListingCount] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const userLocationMarkerRef = useRef<L.Marker | null>(null);
  const prevIdsRef = useRef<string>("");
  const prevCountRef = useRef<number>(-1);

  const queryClient = useQueryClient();
  // Fetch listings with coordinates
  const { data: listings = [] } = useQuery({
    queryKey: ["map-listings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("listings")
        .select("*, profiles(full_name, avatar_url)")
        .eq("status", "active");

      if (error) throw error;
      // Toys without coordinates (only a place like "4340 Bryne") are placed by looking the place up.
      // Show what is already known right away; look up the rest in the background and refresh.
      const missing: string[] = [];
      const rows = (data || []).map((l: any) => {
        if (l.latitude != null && l.longitude != null) return l;
        if (!l.location) return null;
        const pos = cachedPlace(l.location);
        if (pos === undefined) {
          missing.push(l.location);
          return null;
        }
        return pos ? { ...l, latitude: pos.lat, longitude: pos.lng } : null;
      });
      if (missing.length) {
        const unique = [...new Set(missing)];
        let done = 0;
        unique.forEach((place) =>
          geocodePlace(place).then(() => {
            done++;
            // Refresh every few places so pins appear gradually.
            if (done % 4 === 0 || done === unique.length) queryClient.invalidateQueries({ queryKey: ["map-listings"] });
          }),
        );
      }
      return rows.filter(Boolean) as any[];
    },
  });

  // Initialize map
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [59.9139, 10.7522], // Oslo (fallback)
      zoom: 12,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    // Initialize marker cluster group
    markerClusterRef.current = L.markerClusterGroup({
      chunkedLoading: true,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
    });
    map.addLayer(markerClusterRef.current);

    mapRef.current = map;
    setReady(true);

    // Function to auto-zoom to show at least one listing
    const autoZoomToListings = () => {
      if (!mapRef.current || listings.length === 0) return;
      
      // Get bounds of all listings
      const bounds = L.latLngBounds(
        listings.map(l => [Number(l.latitude), Number(l.longitude)])
      );
      
      // Fit map to show all listings
      mapRef.current.fitBounds(bounds, {
        padding: [50, 50],
        maxZoom: 15
      });
    };

    // Automatically center on user's location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (!mapRef.current) return;
          const userLatLng = L.latLng(position.coords.latitude, position.coords.longitude);
          
          // Remove old marker if exists
          if (userLocationMarkerRef.current) {
            userLocationMarkerRef.current.remove();
          }
          
          // Add user location marker
          const userIcon = L.divIcon({
            className: "user-location",
            html: '<div style="background:#3b82f6;width:20px;height:20px;border-radius:50%;border:4px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>',
            iconSize: [20, 20],
            iconAnchor: [10, 10],
          });
          userLocationMarkerRef.current = L.marker([position.coords.latitude, position.coords.longitude], { icon: userIcon }).addTo(mapRef.current);
          
          // Check if there are any listings visible at current zoom
          if (listings.length > 0) {
            // Set initial view to user location
            mapRef.current.setView(userLatLng, 13);
            
            // Check if at least one listing is visible
            setTimeout(() => {
              if (!mapRef.current) return;
              const bounds = mapRef.current.getBounds();
              const visibleCount = listings.filter((listing) => {
                const lat = Number(listing.latitude);
                const lng = Number(listing.longitude);
                return bounds.contains([lat, lng]);
              }).length;
              
              // If no listings visible, zoom out until we see at least one
              if (visibleCount === 0) {
                autoZoomToListings();
              }
            }, 100);
          } else {
            mapRef.current.setView(userLatLng, 13);
          }
        },
        (error) => {
          console.log('Could not get user location:', error);
          // If geolocation fails, zoom to show listings
          autoZoomToListings();
        },
        {
          enableHighAccuracy: false,
          timeout: 5000,
          maximumAge: 300000
        }
      );
    } else {
      // No geolocation support, zoom to show listings
      autoZoomToListings();
    }

    return () => {
      if (userLocationMarkerRef.current) {
        userLocationMarkerRef.current.remove();
      }
      map.remove();
      mapRef.current = null;
      markerClusterRef.current = null;
    };
  }, [listings]);

  // The map is created before the toys load, so zoom to them once they arrive
  // (unless the user's own position already shows some).
  const zoomedToToysRef = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready || zoomedToToysRef.current || listings.length === 0) return;
    const bounds = map.getBounds();
    const anyVisible = listings.some((l: any) => bounds.contains([Number(l.latitude), Number(l.longitude)]));
    if (!anyVisible) {
      map.fitBounds(L.latLngBounds(listings.map((l: any) => [Number(l.latitude), Number(l.longitude)] as [number, number])), { padding: [50, 50], maxZoom: 13 });
    }
    zoomedToToysRef.current = true;
  }, [listings, ready]);

  // Update visible listings when map moves or listings change
  useEffect(() => {
    if (!mapRef.current || !ready) return;

    const updateVisibleListings = () => {
      if (!mapRef.current) return;
      const bounds = mapRef.current.getBounds();
      const visible = listings.filter((listing) => {
        const lat = Number(listing.latitude);
        const lng = Number(listing.longitude);
        return bounds.contains([lat, lng]);
      });

      const idsKey = visible.map((v) => v.id).sort().join(',');
      const count = visible.length;
      if (idsKey === prevIdsRef.current && count === prevCountRef.current) {
        return; // no change, avoid unnecessary state updates
      }

      prevIdsRef.current = idsKey;
      prevCountRef.current = count;
      setVisibleListings(visible);
      setListingCount(count);
    };

    const map = mapRef.current;
    map.on("moveend", updateVisibleListings);
    map.on("zoomend", updateVisibleListings);
    
    // Initial update
    updateVisibleListings();

    return () => {
      map.off("moveend", updateVisibleListings);
      map.off("zoomend", updateVisibleListings);
    };
  }, [listings, ready]);

  // Add markers when listings change
  useEffect(() => {
    if (!mapRef.current || !markerClusterRef.current || !ready) return;

    // Clear existing markers
    markerClusterRef.current.clearLayers();
    markersRef.current.clear();

    // Add markers for each listing
    listings.forEach((listing) => {
      const lat = Number(listing.latitude);
      const lng = Number(listing.longitude);
      
      if (isNaN(lat) || isNaN(lng)) return;

      // Custom icon based on listing type
      const getMarkerColor = (type: string) => {
        switch (type) {
          case "swap": return "hsl(var(--primary))";
          case "sell": return "hsl(142 76% 36%)";
          case "giveaway": return "hsl(24 95% 53%)";
          default: return "hsl(var(--primary))";
        }
      };

      const iconHtml = `
        <div style="
          background: ${getMarkerColor(listing.listing_type)};
          width: 32px;
          height: 32px;
          border-radius: 50%;
          border: 3px solid white;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-weight: bold;
          font-size: 18px;
        ">
          ${listing.listing_type === "swap" ? "🔄" : listing.listing_type === "sell" ? "💰" : "🎁"}
        </div>
      `;

      const customIcon = L.divIcon({
        className: "custom-marker",
        html: iconHtml,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([lat, lng], { icon: customIcon });

      // Popup content
      const popupContent = `
        <div style="min-width: 200px;">
          <img src="${listing.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}" 
               alt="${listing.title}" 
               style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />
          <h3 style="font-weight: bold; margin-bottom: 4px;">${listing.title}</h3>
          <p style="color: hsl(var(--primary)); font-weight: bold; margin-bottom: 8px;">
            ${listing.listing_type === "sell" ? `${listing.price} kr` : 
              listing.listing_type === "swap" ? "Bytte" : "Gratis"}
          </p>
          <button 
            onclick="window.location.href='/listing/${listing.id}'" 
            style="
              width: 100%;
              padding: 8px;
              background: hsl(var(--primary));
              color: white;
              border: none;
              border-radius: 6px;
              cursor: pointer;
              font-weight: bold;
            ">
            Se detaljer
          </button>
        </div>
      `;

      marker.bindPopup(popupContent);
      markerClusterRef.current!.addLayer(marker);
      markersRef.current.set(listing.id, marker);
    });
  }, [listings, ready]);

  const centerOnListing = (listing: any) => {
    if (!mapRef.current) return;
    const lat = Number(listing.latitude);
    const lng = Number(listing.longitude);
    mapRef.current.setView([lat, lng], 15);
    
    const marker = markersRef.current.get(listing.id);
    if (marker) {
      marker.openPopup();
    }
  };

  const zoomIn = () => {
    if (!mapRef.current || !ready) return;
    mapRef.current.zoomIn();
  };
  
  const zoomOut = () => {
    if (!mapRef.current || !ready) return;
    mapRef.current.zoomOut();
  };
  const locate = () => {
    if (!mapRef.current) return;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        mapRef.current!.setView([pos.coords.latitude, pos.coords.longitude], 15);
        // Optional: add a small marker pulse for user location
        const el = L.divIcon({
          className: "user-location",
          html:
            '<div style="background:#3b82f6;width:20px;height:20px;border-radius:50%;border:4px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,0.3)"></div>',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });
        L.marker([pos.coords.latitude, pos.coords.longitude], { icon: el }).addTo(
          mapRef.current!
        );
      });
    }
  };

  return (
    <div className="relative h-screen w-full">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-[1000] bg-background/95 backdrop-blur-sm shadow-md p-4">
        <div className="flex items-center justify-between max-w-screen-xl mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/search")}
            className="rounded-full"
          >
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h1 className="font-display text-xl text-primary">Kart</h1>
          <div className="w-10" />
        </div>
      </div>

      {/* Map container */}
      <div ref={containerRef} className="h-full w-full" />

      {/* Controls */}
      <div className="absolute top-20 right-4 z-[1000] flex flex-col gap-2">
        <Button
          size="icon"
          variant="secondary"
          className="bg-background shadow-lg hover:bg-muted rounded-full"
          onClick={zoomIn}
          disabled={!ready}
        >
          <Plus className="w-5 h-5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="bg-background shadow-lg hover:bg-muted rounded-full"
          onClick={zoomOut}
          disabled={!ready}
        >
          <Minus className="w-5 h-5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="bg-background shadow-lg hover:bg-muted rounded-full"
          onClick={locate}
          disabled={!ready}
        >
          <Locate className="w-5 h-5" />
        </Button>
      </div>

      {/* List view drawer */}
      <div className="absolute bottom-20 left-0 right-0 z-[2000] flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto">
          <Button 
            className="bg-primary text-primary-foreground shadow-lg hover:bg-primary/90"
            disabled={!ready}
            onClick={() => setDrawerOpen(true)}
          >
            <List className="w-5 h-5 mr-2" />
            Vis liste ({listingCount} annonser)
          </Button>
          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerContent className="max-h-[80vh] z-[3000]">
              <DrawerHeader>
                <DrawerTitle>Annonser i dette området</DrawerTitle>
              </DrawerHeader>
              <ScrollArea className="h-[60vh] px-4">
                {visibleListings.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Ingen annonser i dette området
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3 pb-6">
                    {visibleListings.map((listing) => (
                      <div 
                        key={listing.id} 
                        onClick={() => {
                          centerOnListing(listing);
                          setDrawerOpen(false);
                        }}
                      >
                        <ToyCard
                          listing={listing}
                          onClick={() => navigate(`/listing/${listing.id}`)}
                          showPrice={true}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </DrawerContent>
          </Drawer>
        </div>
      </div>
    </div>
  );
};

export default MapPage;
