import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Locate, Plus, Minus, Layers } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icons in Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom marker icon for listings
const createListingIcon = (type: string) => {
  const color = type === 'swap' ? '#13a4ec' : type === 'sell' ? '#ffc107' : '#4ade80';
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="background-color: ${color}; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
};

// Component to handle map controls
const MapControls = ({ onZoomIn, onZoomOut, onLocate }: any) => {
  return (
    <div className="absolute top-20 right-4 z-[1000] flex flex-col gap-2">
      <Button
        size="icon"
        variant="secondary"
        className="bg-white shadow-lg hover:bg-gray-100 rounded-full"
        onClick={onZoomIn}
      >
        <Plus className="w-5 h-5" />
      </Button>
      <Button
        size="icon"
        variant="secondary"
        className="bg-white shadow-lg hover:bg-gray-100 rounded-full"
        onClick={onZoomOut}
      >
        <Minus className="w-5 h-5" />
      </Button>
      <Button
        size="icon"
        variant="secondary"
        className="bg-white shadow-lg hover:bg-gray-100 rounded-full"
        onClick={onLocate}
      >
        <Locate className="w-5 h-5" />
      </Button>
    </div>
  );
};

// Component to control map programmatically
const MapController = ({ center, zoom }: any) => {
  const map = useMap();
  
  useEffect(() => {
    if (center) {
      map.setView(center, zoom);
    }
  }, [center, zoom, map]);
  
  return null;
};

const MapPage = () => {
  const navigate = useNavigate();
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([59.9139, 10.7522]); // Oslo default
  const [mapZoom, setMapZoom] = useState(12);
  const [mapRef, setMapRef] = useState<L.Map | null>(null);

  // Fetch active listings with location data
  const { data: listings = [] } = useQuery({
    queryKey: ['map-listings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*, profiles:user_id(full_name, location, avatar_url)')
        .eq('status', 'active')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null);

      if (error) throw error;
      return data;
    }
  });

  // Get user's current location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location: [number, number] = [
            position.coords.latitude,
            position.coords.longitude
          ];
          setUserLocation(location);
          setMapCenter(location);
        },
        (error) => {
          console.log("Could not get user location:", error);
        }
      );
    }
  }, []);

  const handleZoomIn = () => {
    if (mapRef) {
      mapRef.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapRef) {
      mapRef.zoomOut();
    }
  };

  const handleLocate = () => {
    if (userLocation) {
      setMapCenter(userLocation);
      setMapZoom(15);
    } else {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const location: [number, number] = [
              position.coords.latitude,
              position.coords.longitude
            ];
            setUserLocation(location);
            setMapCenter(location);
            setMapZoom(15);
          }
        );
      }
    }
  };

  return (
    <div className="relative h-screen w-full">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-[1000] bg-white/95 backdrop-blur-sm shadow-md p-4">
        <div className="flex items-center justify-between max-w-screen-xl mx-auto">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/search')}
            className="rounded-full"
          >
            <ArrowLeft className="w-6 h-6" />
          </Button>
          <h1 className="font-display text-xl text-primary">Kart</h1>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
          >
            <Layers className="w-6 h-6" />
          </Button>
        </div>
      </div>

      {/* Map */}
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        className="h-full w-full"
        zoomControl={false}
        ref={setMapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapController center={mapCenter} zoom={mapZoom} />

        {/* User location marker */}
        {userLocation && (
          <Marker
            position={userLocation}
            icon={L.divIcon({
              className: 'user-location-marker',
              html: '<div style="background-color: #3b82f6; width: 20px; height: 20px; border-radius: 50%; border: 4px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);"></div>',
              iconSize: [20, 20],
              iconAnchor: [10, 10],
            })}
          >
            <Popup>
              <div className="text-sm font-semibold">Din posisjon</div>
            </Popup>
          </Marker>
        )}

        {/* Listing markers */}
        {listings.map((listing: any) => {
          if (!listing.latitude || !listing.longitude) return null;
          
          return (
            <Marker
              key={listing.id}
              position={[parseFloat(listing.latitude), parseFloat(listing.longitude)]}
              icon={createListingIcon(listing.listing_type)}
              eventHandlers={{
                click: () => {
                  navigate(`/listing/${listing.id}`);
                }
              }}
            >
              <Popup>
                <Card className="border-none shadow-none p-0 w-48">
                  <div className="aspect-square w-full overflow-hidden rounded-lg mb-2">
                    <img
                      src={listing.images?.[0] || 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400'}
                      alt={listing.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="font-bold text-sm mb-1 line-clamp-1">{listing.title}</h3>
                  <p className="text-xs text-muted-foreground mb-2">
                    {listing.profiles?.full_name}
                  </p>
                  {listing.listing_type === 'sell' && listing.price && (
                    <p className="text-sm font-semibold text-primary">${listing.price}</p>
                  )}
                  {listing.listing_type === 'swap' && (
                    <p className="text-sm font-semibold text-primary">Bytte</p>
                  )}
                  {listing.listing_type === 'giveaway' && (
                    <p className="text-sm font-semibold text-green-600">Gratis</p>
                  )}
                  <Button
                    size="sm"
                    className="w-full mt-2"
                    onClick={() => navigate(`/listing/${listing.id}`)}
                  >
                    Se detaljer
                  </Button>
                </Card>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Map Controls */}
      <MapControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onLocate={handleLocate}
      />

      {/* Info Card */}
      <div className="absolute bottom-4 left-4 z-[1000]">
        <Card className="bg-white shadow-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 rounded-full bg-[#13a4ec]"></div>
            <span className="text-xs">Bytte</span>
          </div>
          <div className="flex items-center gap-2 mb-2">
            <div className="w-4 h-4 rounded-full bg-[#ffc107]"></div>
            <span className="text-xs">Salg</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-[#4ade80]"></div>
            <span className="text-xs">Gratis</span>
          </div>
        </Card>
      </div>

      {/* Listings Count */}
      <div className="absolute bottom-4 right-4 z-[1000]">
        <Card className="bg-white shadow-lg p-3">
          <p className="text-sm font-semibold">
            {listings.length} leker i området
          </p>
        </Card>
      </div>
    </div>
  );
};

export default MapPage;
