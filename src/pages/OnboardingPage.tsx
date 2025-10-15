import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useOnboarding } from "@/hooks/useOnboarding";
import OnboardingSlide from "@/components/OnboardingSlide";
import CelebrationEffect from "@/components/CelebrationEffect";
import { playArcadeStartSound } from "@/lib/soundEffects";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";

const OnboardingPage = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [showCelebration, setShowCelebration] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const navigate = useNavigate();
  const { completeOnboarding } = useOnboarding();

  const { data: slides = [], isLoading } = useQuery({
    queryKey: ["onboarding-slides"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("onboarding_slides")
        .select("*")
        .eq("active", true)
        .order("slide_order", { ascending: true });
      
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    if (!api) return;

    api.on("select", () => {
      setCurrentSlide(api.selectedScrollSnap());
    });
  }, [api]);


  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      api?.scrollNext();
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentSlide > 0) {
      api?.scrollPrev();
    }
  };

  const handleSkip = () => {
    completeOnboarding();
    navigate("/");
  };

  const handleComplete = () => {
    playArcadeStartSound();
    setShowCelebration(true);
    setFadeOut(true);
  };

  const handleCelebrationComplete = () => {
    completeOnboarding();
    navigate("/");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/5 flex items-center justify-center p-4">
        <div className="w-full max-w-2xl space-y-6">
          <Skeleton className="w-full aspect-[4/3] rounded-2xl" />
          <Skeleton className="h-8 w-3/4 mx-auto" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-background via-primary/5 to-secondary/5 flex flex-col transition-opacity duration-1000 ${fadeOut ? 'opacity-0' : 'opacity-100'}`}>
      {/* Slide Counter */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
        <div className="px-4 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
          <span className="text-sm font-medium text-foreground/70">
            {currentSlide + 1}/{slides.length}
          </span>
        </div>
      </div>
      
      {/* Skip Button */}
      <div className="absolute top-4 right-4 z-10">
        <Button 
          variant="ghost" 
          onClick={handleSkip}
          className="text-muted-foreground hover:text-foreground"
        >
          Hopp over
        </Button>
      </div>

      {/* Slide Content */}
      <div className="flex-1 flex flex-col items-center justify-between w-full px-4 pt-16 pb-6">
        <Carousel 
          setApi={setApi} 
          className="w-full max-w-2xl"
          opts={{
            align: "center",
            loop: false,
          }}
        >
          <CarouselContent>
            {slides.map((slide, index) => (
              <CarouselItem key={slide.id}>
                <OnboardingSlide
                  image={slide.image_url}
                  title={slide.title}
                  description={slide.description}
                  showButton={index === slides.length - 1 && !!slide.button_text}
                  buttonText={slide.button_text || undefined}
                  onButtonClick={handleNext}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        <div className="w-full flex flex-col items-center gap-4">
          {/* Progress Indicators */}
          <div className="flex justify-center gap-2">
            {slides.map((_, index) => (
              <div
                key={index}
                className={`h-2 rounded-full transition-all duration-300 ${
                  index === currentSlide
                    ? "w-8 bg-primary"
                    : "w-2 bg-muted"
                }`}
              />
            ))}
          </div>

          {/* Navigation Button - Centered */}
          <div className="flex justify-center items-center gap-4">
            {currentSlide > 0 && currentSlide < slides.length - 1 && (
              <Button
                variant="ghost"
                onClick={handleBack}
                className="flex items-center gap-2"
              >
                <ChevronLeft className="w-4 h-4" />
                Tilbake
              </Button>
            )}

            {currentSlide < slides.length - 1 && (
              <Button
                onClick={handleNext}
                className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg transition-all"
                size="lg"
              >
                Neste
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {showCelebration && <CelebrationEffect onComplete={handleCelebrationComplete} />}
    </div>
  );
};

export default OnboardingPage;
