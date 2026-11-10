import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Check, Share2, Home } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import coinIcon from "@/assets/coin-icon.png";

const ListingSuccessPage = () => {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [listing, setListing] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!listingId) return;

      // Fetch listing
      const { data: listingData } = await supabase
        .from("listings")
        .select("*")
        .eq("id", listingId)
        .single();

      if (listingData) {
        setListing(listingData);

        // Fetch user profile
        const { data: profileData } = await supabase
          .from("profiles")
          .select("referral_code")
          .eq("id", listingData.user_id)
          .single();

        if (profileData) {
          setProfile(profileData);
        }
      }
    };

    fetchData();
  }, [listingId]);

  const handleShare = async (platform: "whatsapp" | "snapchat" | "copy") => {
    if (!listing || !profile) return;

    const listingUrl = `${window.location.origin}/listing/${listingId}`;
    const referralUrl = `${window.location.origin}/?ref=${profile.referral_code}`;
    
    const message = `Sjekk ut min leke: ${listing.title}\n${listingUrl}\n\nRegistrer deg med min kode og få 10 coins! 🎁\n${referralUrl}`;

    if (platform === "whatsapp") {
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
      window.open(whatsappUrl, "_blank");
    } else if (platform === "snapchat") {
      const snapchatUrl = `https://www.snapchat.com/scan?attachmentUrl=${encodeURIComponent(listingUrl)}`;
      window.open(snapchatUrl, "_blank");
    } else if (platform === "copy") {
      try {
        await navigator.clipboard.writeText(message);
        toast({
          title: "Kopiert! 📋",
          description: "Melding kopiert til utklippstavlen",
        });
      } catch (error) {
        toast({
          title: "Kunne ikke kopiere",
          description: "Prøv igjen",
          variant: "destructive",
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20 flex items-center justify-center p-4">
      <Card className="max-w-md w-full p-6 space-y-6 border-none shadow-xl">
        {/* Success Icon */}
        <div className="flex justify-center">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
            <Check className="w-12 h-12 text-green-600" />
          </div>
        </div>

        {/* Success Message */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-green-900">Produktet er lagt ut! 🎉</h1>
          <p className="text-sm text-muted-foreground">
            Din annonse er nå synlig for alle brukere
          </p>
        </div>

        {/* Listing Preview */}
        {listing && (
          <Card className="p-4 bg-gradient-to-br from-blue-50 to-purple-50">
            <div className="flex gap-3">
              {listing.images?.[0] && (
                <img
                  src={listing.images[0]}
                  alt={listing.title}
                  className="w-20 h-20 object-cover rounded-lg"
                />
              )}
              <div className="flex-1">
                <h3 className="font-bold text-sm line-clamp-1">{listing.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2 mt-1">
                  {listing.description}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Referral Info */}
        <Card className="p-4 bg-gradient-to-br from-yellow-50 to-orange-50 border-yellow-200">
          <div className="flex gap-2">
            <img src={coinIcon} alt="Coin" className="w-8 h-8" />
            <div className="flex-1">
              <h3 className="font-bold text-sm text-yellow-900">Tjen coins ved å dele! 💰</h3>
              <p className="text-xs text-yellow-800 mt-1">
                Når noen registrerer seg via din link får dere begge <span className="font-bold">10 coins</span>!
              </p>
            </div>
          </div>
        </Card>

        {/* Share Buttons */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-center">Del med venner</h3>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              onClick={() => handleShare("whatsapp")}
              className="h-12"
            >
              <Share2 className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
            <Button
              variant="outline"
              onClick={() => handleShare("snapchat")}
              className="h-12"
            >
              <Share2 className="w-4 h-4 mr-2" />
              Snapchat
            </Button>
          </div>
          <Button
            variant="secondary"
            onClick={() => handleShare("copy")}
            className="w-full h-10"
          >
            📋 Kopier link
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 pt-4 border-t">
          <Button
            onClick={() => navigate("/my-listings")}
            className="w-full h-12"
          >
            <Home className="w-4 h-4 mr-2" />
            Gå til Mine leker
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate(`/listing/${listingId}`)}
            className="w-full h-10"
          >
            Se annonsen
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default ListingSuccessPage;
