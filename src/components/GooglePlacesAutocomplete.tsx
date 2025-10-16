import { useState, useEffect, useRef } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { MapPin, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/useDebounce";

interface GooglePlacesAutocompleteProps {
  value: string;
  onChange: (value: string, location?: { latitude: number; longitude: number }) => void;
  placeholder?: string;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

interface NominatimSuggestion {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address: {
    road?: string;
    house_number?: string;
    postcode?: string;
    city?: string;
    town?: string;
    village?: string;
  };
}

export function GooglePlacesAutocomplete({
  value,
  onChange,
  placeholder,
  className,
  onClick,
}: GooglePlacesAutocompleteProps) {
  const [isFetchingLocation, setIsFetchingLocation] = useState(false);
  const [suggestions, setSuggestions] = useState<NominatimSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(false);
  const debouncedValue = useDebounce(value, 500);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Close suggestions when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch autocomplete suggestions
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (!debouncedValue || debouncedValue.length < 3) {
        setSuggestions([]);
        return;
      }

      setIsLoadingSuggestions(true);
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            debouncedValue
          )}&countrycodes=no&addressdetails=1&limit=5`,
          {
            headers: {
              'Accept': 'application/json',
            }
          }
        );

        if (!response.ok) throw new Error("Search failed");

        const data = await response.json();
        setSuggestions(data);
        setShowSuggestions(true);
      } catch (error) {
        console.error("Error fetching suggestions:", error);
      } finally {
        setIsLoadingSuggestions(false);
      }
    };

    fetchSuggestions();
  }, [debouncedValue]);

  const formatAddress = (address: NominatimSuggestion['address']) => {
    const road = address?.road || "";
    const houseNumber = address?.house_number || "";
    const postcode = address?.postcode || "";
    const city = address?.city || address?.town || address?.village || "";
    
    return `${road} ${houseNumber}, ${postcode} ${city}`.trim();
  };

  const handleSuggestionClick = (suggestion: NominatimSuggestion) => {
    const formattedAddress = formatAddress(suggestion.address);
    onChange(formattedAddress, {
      latitude: parseFloat(suggestion.lat),
      longitude: parseFloat(suggestion.lon)
    });
    setShowSuggestions(false);
  };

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
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${position.coords.latitude}&lon=${position.coords.longitude}&accept-language=no`,
            {
              headers: {
                'Accept': 'application/json',
              }
            }
          );
          
          if (!response.ok) throw new Error("Geocoding failed");

          const data = await response.json();
          const formattedAddress = formatAddress(data.address);
          onChange(formattedAddress, {
            latitude: parseFloat(data.lat),
            longitude: parseFloat(data.lon)
          });
          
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
        // Handle different error types
        let errorMessage = "Kunne ikke hente posisjon";
        
        if (error.code === error.PERMISSION_DENIED) {
          errorMessage = "Du må gi tillatelse til å bruke din posisjon i nettleserinnstillingene";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          errorMessage = "Posisjonsinformasjon er ikke tilgjengelig";
        } else if (error.code === error.TIMEOUT) {
          errorMessage = "Forespørsel om posisjon tok for lang tid";
        }
        
        toast({
          title: "Kunne ikke hente posisjon",
          description: errorMessage,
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
    <div ref={wrapperRef} className="relative flex gap-2">
      <div className="relative flex-1">
        <Textarea
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setShowSuggestions(true);
          }}
          placeholder={placeholder}
          className={`min-h-[60px] resize-none ${className}`}
          onClick={onClick}
          rows={2}
        />
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-auto">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion.place_id}
                type="button"
                className="w-full px-4 py-2 text-left text-sm hover:bg-accent transition-colors"
                onClick={() => handleSuggestionClick(suggestion)}
              >
                {suggestion.display_name}
              </button>
            ))}
          </div>
        )}
        {isLoadingSuggestions && (
          <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        onClick={handleAutoFetchLocation}
        disabled={isFetchingLocation}
        className="shrink-0 self-start"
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
