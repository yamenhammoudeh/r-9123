import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Mail, MessageSquare, Smartphone } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { uploadWelcomeImages } from "@/scripts/uploadWelcomeImages";
import welcomeSwap1 from "@/assets/welcome-swap-1.jpg";
import welcomeSwap2 from "@/assets/welcome-swap-2.jpg";
import welcomeSwap3 from "@/assets/welcome-swap-3.jpg";
import welcomeSwap4 from "@/assets/welcome-swap-4.jpg";

const WelcomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [imagesUploaded, setImagesUploaded] = useState(false);

  // Fetch welcome page settings and auth settings
  const { data: settings } = useQuery({
    queryKey: ['welcome-page-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .in('category', ['welcome_page', 'auth']);

      if (error) throw error;

      const config: Record<string, any> = {};
      data?.forEach((setting) => {
        config[setting.setting_key] = setting.setting_value;
      });

      return {
        images: config.images?.urls || [],
        title: config.title?.text || 'Velkommen!',
        subtitle: config.subtitle?.text || 'Ønskelister gjort enkelt',
        primaryButtonText: config.primary_button_text?.text || 'Fortsett med Vipps',
        smsButtonText: config.sms_button_text?.text || 'Bruk SMS',
        emailButtonText: config.email_button_text?.text || 'Bruk e-post',
        termsText: config.terms_text?.text || 'Ved å fortsette godtar du våre',
        termsLinkText: config.terms_link_text?.text || 'vilkår',
        privacyLinkText: config.privacy_link_text?.text || 'personvernerklæring',
        // Auth provider settings
        vippsEnabled: config.vipps_enabled?.enabled === true,
        emailEnabled: config.email_password_enabled?.enabled !== false,
        smsEnabled: config.phone_enabled?.enabled !== false,
      };
    },
  });

  useEffect(() => {
    // Check if this is first visit
    const hasVisited = localStorage.getItem('hasVisitedBefore');
    
    if (hasVisited) {
      // Not first visit - redirect to home immediately
      navigate("/");
      return;
    }
    
    if (user) {
      // User is logged in on first visit - mark as visited and redirect
      localStorage.setItem('hasVisitedBefore', 'true');
      setTimeout(() => {
        navigate("/");
      }, 1000);
    }
  }, [user, navigate]);

  // Upload welcome images on first load if settings loaded and no images configured
  useEffect(() => {
    const shouldUploadDefaults = !imagesUploaded && settings && Array.isArray(settings.images) && settings.images.length === 0;
    if (shouldUploadDefaults) {
      uploadWelcomeImages().then(() => setImagesUploaded(true));
    }
  }, [imagesUploaded, settings]);

  // Default images to show if no custom images are set
  const defaultImages = [welcomeSwap1, welcomeSwap2, welcomeSwap3, welcomeSwap4];
  const displayImages = (settings?.images && settings.images.length > 0) ? settings.images : defaultImages;

  return (
    <div className="min-h-screen flex flex-col items-center justify-between bg-background p-6 pb-8">
      <div className="w-full max-w-md flex-1 flex flex-col justify-center space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground">
            {settings?.title || 'Velkommen!'}
          </h1>
          <p className="text-lg text-muted-foreground">
            {settings?.subtitle || 'Ønskelister gjort enkelt'}
          </p>
        </div>

        {/* Illustration Area */}
        <Carousel className="w-full max-w-sm">
          <CarouselContent>
            {displayImages.map((imageUrl: string, index: number) => (
              <CarouselItem key={index}>
                <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-lg">
                  <img 
                    src={imageUrl} 
                    alt={`${settings?.title || 'Velkommen'} - slide ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          {displayImages.length > 1 && (
            <>
              <CarouselPrevious className="left-2" />
              <CarouselNext className="right-2" />
            </>
          )}
        </Carousel>

        {/* Progress Dots */}
        <div className="flex justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <div className="w-2 h-2 rounded-full bg-muted" />
          <div className="w-2 h-2 rounded-full bg-muted" />
          <div className="w-2 h-2 rounded-full bg-muted" />
        </div>

        <div className="space-y-3">
          {/* Primary Button - Vipps (only if enabled) */}
          {settings?.vippsEnabled && (
            <Button
              onClick={() => {
                localStorage.setItem('hasVisitedBefore', 'true');
                navigate("/auth?method=vipps");
              }}
              className="w-full h-14 text-lg font-semibold rounded-2xl shadow-lg"
            >
              <Smartphone className="mr-3 h-6 w-6" />
              {settings?.primaryButtonText || 'Fortsett med Vipps'}
            </Button>
          )}

          {/* Secondary Buttons Row */}
          {(settings?.smsEnabled || settings?.emailEnabled) && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground text-center">
                logg på med SMS eller e-post
              </p>
              <div className="grid grid-cols-2 gap-3">
                {settings?.smsEnabled && (
                  <Button
                    onClick={() => {
                      localStorage.setItem('hasVisitedBefore', 'true');
                      navigate("/auth?method=sms");
                    }}
                    variant="default"
                    className="h-14 text-base font-semibold rounded-2xl"
                  >
                    <MessageSquare className="mr-2 h-5 w-5" />
                    {settings?.smsButtonText || 'Bruk SMS'}
                  </Button>
                )}

                {settings?.emailEnabled && (
                  <Button
                    onClick={() => {
                      localStorage.setItem('hasVisitedBefore', 'true');
                      navigate("/auth?method=email");
                    }}
                    variant="default"
                    className="h-14 text-base font-semibold rounded-2xl"
                  >
                    <Mail className="mr-2 h-5 w-5" />
                    {settings?.emailButtonText || 'Bruk e-post'}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Terms */}
      <div className="w-full max-w-md">
        <p className="text-xs text-center text-muted-foreground">
          {settings?.termsText || 'Ved å fortsette godtar du våre'}{" "}
          <button className="underline hover:text-foreground">{settings?.termsLinkText || 'vilkår'}</button> og{" "}
          <button className="underline hover:text-foreground">{settings?.privacyLinkText || 'personvernerklæring'}</button>
        </p>
      </div>
    </div>
  );
};

export default WelcomePage;
