import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { QRCodeSVG } from "qrcode.react";
import { Share2, Copy, Check, Download, ArrowLeft } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";

interface ProfileQRDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId?: string;
}

export const ProfileQRDialog = ({ open, onOpenChange, userId }: ProfileQRDialogProps) => {
  const [copied, setCopied] = useState(false);

  const { data: profile } = useQuery({
    queryKey: ['profile', userId],
    queryFn: async () => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!userId && open,
  });

  const profileUrl = `${window.location.origin}/profile/${userId}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      toast({
        title: "Lenke kopiert!",
        description: "Profil-lenken er kopiert til utklippstavlen",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({
        title: "Kunne ikke kopiere lenke",
        description: "Prøv igjen",
        variant: "destructive",
      });
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${profile?.full_name || 'Min profil'} på LekeLøft`,
          text: 'Sjekk ut profilen min!',
          url: profileUrl,
        });
      } catch (error) {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById('profile-qr-code');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    canvas.width = 512;
    canvas.height = 512;

    img.onload = () => {
      ctx?.drawImage(img, 0, 0);
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = `lekeløft-profil-${userId}.png`;
          link.click();
          URL.revokeObjectURL(url);
        }
      });
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center flex items-center justify-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="absolute left-2 top-2"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            Del min profil
          </DialogTitle>
          <DialogDescription className="text-center">
            Skann QR-koden for å besøke min profil
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center space-y-6 py-4">
          {/* User Info */}
          <div className="flex flex-col items-center space-y-2">
            <Avatar className="h-16 w-16">
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/10 text-primary text-xl">
                {profile?.full_name?.charAt(0) || '?'}
              </AvatarFallback>
            </Avatar>
            <h3 className="font-semibold text-lg">{profile?.full_name || 'Min profil'}</h3>
          </div>

          {/* QR Code */}
          <div className="bg-white p-6 rounded-lg shadow-sm">
            <QRCodeSVG
              id="profile-qr-code"
              value={profileUrl}
              size={256}
              level="H"
              includeMargin={true}
              className="w-full h-auto"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col w-full space-y-2">
            {navigator.share && (
              <Button
                onClick={handleShare}
                className="w-full"
                size="lg"
              >
                <Share2 className="w-5 h-5 mr-2" />
                Del profil
              </Button>
            )}
            
            <Button
              onClick={handleCopyLink}
              variant="outline"
              className="w-full"
              size="lg"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5 mr-2" />
                  Lenke kopiert!
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5 mr-2" />
                  Kopier lenke
                </>
              )}
            </Button>

            <Button
              onClick={handleDownloadQR}
              variant="secondary"
              className="w-full"
              size="lg"
            >
              <Download className="w-5 h-5 mr-2" />
              Last ned QR-kode
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
