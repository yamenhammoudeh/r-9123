import { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";

// Fix for default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Helper to geocode location string to lat/lng (simplified)
const geocodeLocation = (location: string): [number, number] => {
  const osloCenterLat = 59.9139;
  const osloCenterLng = 10.7522;
  
  const offsetLat = (Math.random() - 0.5) * 0.2;
  const offsetLng = (Math.random() - 0.5) * 0.2;
  
  return [osloCenterLat + offsetLat, osloCenterLng + offsetLng];
};

const MapView = () => {
  const navigate = useNavigate();
  const [userLocation, setUserLocation] = useState<[number, number]>([59.9139, 10.7522]);

  const { data: listings } = useQuery({
    queryKey: ['listings-map'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'active')
        .limit(50);

      if (error) throw error;
      return data;
    }
  });

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation([position.coords.latitude, position.coords.longitude]);
        },
        () => {
          setUserLocation([59.9139, 10.7522]);
        }
      );
    }
  }, []);

  return (
    <MapContainer
      center={userLocation}
      zoom={12}
      style={{ height: "100%", width: "100%" }}
      className="z-0"
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      <Marker position={userLocation}>
        <Popup>Din posisjon</Popup>
      </Marker>

      {listings?.map((listing) => {
        const coords = geocodeLocation(listing.location);
        return (
          <Marker key={listing.id} position={coords}>
            <Popup>
              <div className="p-2 min-w-[200px]">
                {listing.images && listing.images[0] && (
                  <img
                    src={listing.images[0]}
                    alt={listing.title}
                    className="w-full h-32 object-cover rounded mb-2"
                  />
                )}
                <h3 className="font-semibold mb-1">{listing.title}</h3>
                <div className="flex gap-1 mb-2 flex-wrap">
                  <Badge variant="outline" className="text-xs">
                    {listing.listing_type === 'swap' ? 'Bytte' : listing.listing_type === 'sell' ? 'Selges' : 'Gis bort'}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">{listing.condition}</Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-2">
                  📍 {listing.location}
                </p>
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => navigate(`/listing/${listing.id}`)}
                >
                  Se detaljer
                </Button>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
};

export default MapView;
