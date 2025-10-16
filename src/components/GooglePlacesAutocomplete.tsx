import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";

declare global {
  interface Window {
    google?: any;
  }
}

declare const google: any;

interface GooglePlacesAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

// Replace with your Google Maps API key
const GOOGLE_MAPS_API_KEY = "YOUR_GOOGLE_MAPS_API_KEY";

export function GooglePlacesAutocomplete({
  value,
  onChange,
  placeholder,
  className,
  onClick,
}: GooglePlacesAutocompleteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);

  useEffect(() => {
    // Check if script is already loaded
    if (window.google?.maps?.places) {
      setIsLoaded(true);
      return;
    }

    // Load Google Maps script
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&language=no&region=NO`;
    script.async = true;
    script.defer = true;
    script.onload = () => setIsLoaded(true);
    document.head.appendChild(script);

    return () => {
      // Cleanup is tricky with Google Maps, so we'll leave the script loaded
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !inputRef.current) return;

    const autocomplete = new google.maps.places.Autocomplete(inputRef.current, {
      types: ["address"],
      componentRestrictions: { country: "no" },
      fields: ["formatted_address", "address_components", "geometry"],
    });

    autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      if (place.address_components) {
        // Format address in Norwegian style: "Gatenavn 123, 1234 Poststed"
        const streetNumber = place.address_components.find((c: any) => 
          c.types.includes("street_number"))?.long_name || "";
        const route = place.address_components.find((c: any) => 
          c.types.includes("route"))?.long_name || "";
        const postalCode = place.address_components.find((c: any) => 
          c.types.includes("postal_code"))?.long_name || "";
        const locality = place.address_components.find((c: any) => 
          c.types.includes("postal_town") || c.types.includes("locality"))?.long_name || "";
        
        const formattedAddress = `${route} ${streetNumber}, ${postalCode} ${locality}`.trim();
        onChange(formattedAddress);
      } else if (place.formatted_address) {
        onChange(place.formatted_address);
      }
    });
  }, [isLoaded, onChange]);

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
          if (!window.google?.maps) {
            throw new Error("Google Maps er ikke lastet inn");
          }

          const geocoder = new google.maps.Geocoder();
          const latlng = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };

          geocoder.geocode({ location: latlng }, (results: any[], status: string) => {
            setIsFetchingLocation(false);
            
            if (status === "OK" && results[0]) {
              const place = results[0];
              
              // Format address in Norwegian style
              const streetNumber = place.address_components.find((c: any) => 
                c.types.includes("street_number"))?.long_name || "";
              const route = place.address_components.find((c: any) => 
                c.types.includes("route"))?.long_name || "";
              const postalCode = place.address_components.find((c: any) => 
                c.types.includes("postal_code"))?.long_name || "";
              const locality = place.address_components.find((c: any) => 
                c.types.includes("postal_town") || c.types.includes("locality"))?.long_name || "";
              
              const formattedAddress = `${route} ${streetNumber}, ${postalCode} ${locality}`.trim();
              onChange(formattedAddress);
              
              toast({
                title: "Adresse hentet!",
                description: "Din nåværende posisjon er funnet",
              });
            } else {
              toast({
                title: "Kunne ikke finne adresse",
                description: "Prøv å skrive inn adressen manuelt",
                variant: "destructive",
              });
            }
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
        ref={inputRef}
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
        disabled={isFetchingLocation || !isLoaded}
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
