import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface MapViewProps {
  center?: { lat: number; lng: number };
  radius?: number; // in kilometers
}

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

const MapView = ({ center, radius }: MapViewProps) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;

    const initialCenter = center || { lat: 59.9139, lng: 10.7522 };
    const map = L.map(ref.current, {
      center: [initialCenter.lat, initialCenter.lng],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update map center and add circle when center or radius changes
  useEffect(() => {
    if (!mapRef.current || !center) return;

    // Remove existing marker and circle
    if (markerRef.current) {
      markerRef.current.remove();
    }
    if (circleRef.current) {
      circleRef.current.remove();
    }

    // Add marker at center
    markerRef.current = L.marker([center.lat, center.lng]).addTo(mapRef.current);

    // Add circle if radius is specified
    if (radius) {
      circleRef.current = L.circle([center.lat, center.lng], {
        color: '#0A9FE0',
        fillColor: '#0A9FE0',
        fillOpacity: 0.2,
        radius: radius * 1000, // Convert km to meters
      }).addTo(mapRef.current);

      // Fit map to show the entire circle with generous padding
      mapRef.current.fitBounds(circleRef.current.getBounds(), { 
        padding: [50, 50],
        maxZoom: 13 // Prevent zooming in too close
      });
    } else {
      // If no radius, just center on the marker
      mapRef.current.setView([center.lat, center.lng], 12);
    }
  }, [center, radius]);

  return <div ref={ref} className="h-full w-full" />;
};

export default MapView;
