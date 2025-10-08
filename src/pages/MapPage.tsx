import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import MapView from "@/components/MapView";

const MapPage = () => {
  const navigate = useNavigate();

  return (
    <div className="h-screen flex flex-col">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Kart</h1>
        </div>
      </div>
      <div className="flex-1">
        <MapView />
      </div>
    </div>
  );
};

export default MapPage;
