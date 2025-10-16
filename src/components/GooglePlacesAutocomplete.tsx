import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface GooglePlacesAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

export function GooglePlacesAutocomplete({
  value,
  onChange,
  placeholder,
  className,
  onClick,
}: GooglePlacesAutocompleteProps) {
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);

  const handleAutoFetchLocation = async () => {
    if (!navigator.geolocation) {
      toast({
        title: "Ikke støttet",
        description: "Din nettleser støtter ikke stedsbestemmelse",
        variant: "destructive",
      });
      return;
    }

    setIsFetchingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          // Use Nominatim (OpenStreetMap) for free geocoding
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}&accept-language=no`
          );
          
          if (!response.ok) {
            throw new Error("Geocoding failed");
          }

          const data = await response.json();
          
          // Format address in Norwegian style: "Gatenavn 123, 1234 Poststed"
          const road = data.address?.road || "";
          const houseNumber = data.address?.house_number || "";
          const postcode = data.address?.postcode || "";
          const city = data.address?.city || data.address?.town || data.address?.village || "";
          
          const formattedAddress = `${road} ${houseNumber}, ${postcode} ${city}`.trim();
          onChange(formattedAddress);
          
          setIsFetchingLocation(false);
          toast({
            title: "Adresse hentet!",
            description: "Din nåværende posisjon er funnet",
          });
        } catch (error) {
          setIsFetchingLocation(false);
          toast({
            title: "Feil",
            description: "Kunne ikke hente adresse",
            variant: "destructive",
          });
        }
      },
      (error) => {
        setIsFetchingLocation(false);
        toast({
          title: "Tilgang nektet",
          description: "Du må gi tillatelse til å bruke din posisjon",
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  return (
    <div className="relative flex gap-2">
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={className}
        onClick={onClick}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={handleAutoFetchLocation}
        disabled={isFetchingLocation}
        className="shrink-0"
        title="Hent min posisjon"
      >
        {isFetchingLocation ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <MapPin className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
