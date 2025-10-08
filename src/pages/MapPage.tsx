import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, Minus, Locate } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;

    // Create map (no react-leaflet to avoid Context issues)
    const map = L.map(containerRef.current, {
      center: [59.9139, 10.7522], // Oslo
      zoom: 12,
      zoomControl: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    setReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const zoomIn = () => mapRef.current?.zoomIn();
  const zoomOut = () => mapRef.current?.zoomOut();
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
      <div className="absolute top-0 left-0 right-0 z-[1000] bg-white/95 backdrop-blur-sm shadow-md p-4">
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
          className="bg-white shadow-lg hover:bg-gray-100 rounded-full"
          onClick={zoomIn}
          disabled={!ready}
        >
          <Plus className="w-5 h-5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="bg-white shadow-lg hover:bg-gray-100 rounded-full"
          onClick={zoomOut}
          disabled={!ready}
        >
          <Minus className="w-5 h-5" />
        </Button>
        <Button
          size="icon"
          variant="secondary"
          className="bg-white shadow-lg hover:bg-gray-100 rounded-full"
          onClick={locate}
          disabled={!ready}
        >
          <Locate className="w-5 h-5" />
        </Button>
      </div>
    </div>
  );
};

export default MapPage;
