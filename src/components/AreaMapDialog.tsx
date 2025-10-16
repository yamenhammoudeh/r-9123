import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";
import { useUserLocation } from "@/hooks/useUserLocation";
import MapView from "@/components/MapView";
import { MapPin } from "lucide-react";

interface AreaMapDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  searchAddress: string;
  searchLocation: { lat: number; lng: number } | null;
  maxDistance: number | null;
  onApply: (address: string, location: { lat: number; lng: number } | null, distance: number | null) => void;
}

const DEFAULT_CENTER = { lat: 59.9139, lng: 10.7522 }; // Oslo, Norway

export const AreaMapDialog = ({
  open,
  onOpenChange,
  searchAddress: initialAddress,
  searchLocation: initialLocation,
  maxDistance: initialDistance,
  onApply,
}: AreaMapDialogProps) => {
  const [address, setAddress] = useState(initialAddress);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(initialLocation);
  const [distance, setDistance] = useState<number | null>(initialDistance);
  const { location: userLocation, loading: locationLoading } = useUserLocation();

  // Auto-fetch GPS location on mount if no location is set
  useEffect(() => {
    if (open && !location && userLocation && !locationLoading) {
      setLocation(userLocation);
    }
  }, [open, userLocation, locationLoading, location]);

  const handleApply = () => {
    onApply(address, location, distance);
    onOpenChange(false);
  };

  const handleAddressChange = (newAddress: string, newLocation?: { latitude: number; longitude: number }) => {
    setAddress(newAddress);
    if (newLocation) {
      setLocation({ lat: newLocation.latitude, lng: newLocation.longitude });
    }
  };

  const mapCenter = location || DEFAULT_CENTER;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-full h-[90vh] flex flex-col p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b shrink-0">
          <DialogTitle className="text-xl">Område i kart</DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col min-h-0">
          {/* Address Input Section - FIXED: Added relative positioning and z-index */}
          <div className="px-6 py-4 border-b space-y-3 shrink-0 relative z-20 bg-background">
            <Label>Adresse</Label>
            <GooglePlacesAutocomplete
              value={address}
              onChange={handleAddressChange}
              placeholder="Skriv inn adresse eller bruk GPS..."
            />
            {!location && (
              <p className="text-sm text-muted-foreground">
                {locationLoading 
                  ? "Henter GPS-posisjon..." 
                  : "Skriv inn en adresse for å søke etter leker i området"}
              </p>
            )}
          </div>

          {/* Map Section - FIXED: Added relative positioning and lower z-index */}
          <div className="flex-1 relative bg-muted min-h-0 z-10">
            {location || userLocation ? (
              <MapView 
                center={mapCenter}
                radius={distance || undefined}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center space-y-2 p-6">
                  <MapPin className="h-12 w-12 mx-auto text-muted-foreground" />
                  <p className="text-muted-foreground">
                    Skriv inn en adresse for å vise kartet
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Distance Slider Section */}
          <div className="px-6 py-4 border-t space-y-4 bg-background shrink-0">
            <div className="space-y-3">
              <Label className="text-base font-medium">
                Avstand: {distance ? `${distance} km` : 'Ingen grense'}
              </Label>
              <Slider
                value={[distance || 0]}
                onValueChange={([value]) => setDistance(value || null)}
                max={100}
                step={0.5}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Søk etter leker innenfor {distance || 0} km fra valgt sted
              </p>
            </div>

            {/* Apply Button */}
            <Button 
              onClick={handleApply}
              className="w-full"
              size="lg"
            >
              Bruk område
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
