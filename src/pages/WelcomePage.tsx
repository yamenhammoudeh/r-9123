import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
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

const WelcomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Fetch welcome page settings
  const { data: settings } = useQuery({
    queryKey: ['welcome-page-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .eq('category', 'welcome_page');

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
      };
    },
  });

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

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
        {settings?.images && settings.images.length > 0 ? (
          <Carousel className="w-full max-w-sm">
            <CarouselContent>
              {settings.images.map((imageUrl: string, index: number) => (
                <CarouselItem key={index}>
                  <div className="aspect-[4/3] rounded-3xl overflow-hidden shadow-lg">
                    <img 
                      src={imageUrl} 
                      alt={`${settings.title} - slide ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            {settings.images.length > 1 && (
              <>
                <CarouselPrevious className="left-2" />
                <CarouselNext className="right-2" />
              </>
            )}
          </Carousel>
        ) : (
          <div className="w-full aspect-[4/3] bg-gradient-to-br from-primary/5 via-secondary/10 to-accent/5 rounded-3xl flex items-center justify-center p-8">
            <div className="text-center space-y-4">
              <div className="text-8xl">🎮</div>
              <div className="flex justify-center gap-4 text-5xl">
                <span>🎁</span>
                <span>🧸</span>
                <span>⚽</span>
              </div>
            </div>
          </div>
        )}

        {/* Progress Dots */}
        <div className="flex justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-primary" />
          <div className="w-2 h-2 rounded-full bg-muted" />
          <div className="w-2 h-2 rounded-full bg-muted" />
          <div className="w-2 h-2 rounded-full bg-muted" />
        </div>

        {/* Auth Buttons */}
        <div className="space-y-3">
          {/* Primary Button - Vipps */}
          <Button
            onClick={() => navigate("/auth?method=vipps")}
            className="w-full h-14 text-lg font-semibold rounded-2xl shadow-lg"
          >
            <Smartphone className="mr-3 h-6 w-6" />
            {settings?.primaryButtonText || 'Fortsett med Vipps'}
          </Button>

          {/* Secondary Buttons Row */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={() => navigate("/auth?method=sms")}
              variant="outline"
              className="h-14 text-base font-semibold rounded-2xl border-2"
            >
              <MessageSquare className="mr-2 h-5 w-5" />
              {settings?.smsButtonText || 'Bruk SMS'}
            </Button>

            <Button
              onClick={() => navigate("/auth?method=email")}
              variant="outline"
              className="h-14 text-base font-semibold rounded-2xl border-2"
            >
              <Mail className="mr-2 h-5 w-5" />
              {settings?.emailButtonText || 'Bruk e-post'}
            </Button>
          </div>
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
