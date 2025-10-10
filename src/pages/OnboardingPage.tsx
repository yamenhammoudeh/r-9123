import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import { useOnboarding } from "@/hooks/useOnboarding";
import OnboardingSlide from "@/components/OnboardingSlide";
import CelebrationEffect from "@/components/CelebrationEffect";
import { playArcadeStartSound } from "@/lib/soundEffects";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import splashImage from "@/assets/onboarding-splash.jpg";
import cameraImage from "@/assets/onboarding-camera.jpg";
import exchangeImage from "@/assets/onboarding-exchange.jpg";
import coinsImage from "@/assets/onboarding-coins.jpg";
import rewardsImage from "@/assets/onboarding-rewards.jpg";

const OnboardingPage = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [showCelebration, setShowCelebration] = useState(false);
  const [fadeOut, setFadeOut] = useState(false);
  const navigate = useNavigate();
  const { completeOnboarding } = useOnboarding();

  useEffect(() => {
    if (!api) return;

    api.on("select", () => {
      setCurrentSlide(api.selectedScrollSnap());
    });
  }, [api]);

  const slides = [
    {
      image: splashImage,
      title: "Velkommen!",
      description: "Den enkleste måten å bytte leker på",
    },
    {
      image: cameraImage,
      title: "Ta et bilde - vi gjør resten",
      description: "Appen genererer automatisk profesjonelle bilder, beskrivelser, adresse og pris fra ett enkelt bilde",
    },
    {
      image: exchangeImage,
      title: "Finn leker du vil ha",
      description: "Bla gjennom leker i nærheten og foreslå bytte eller kjøp",
    },
    {
      image: coinsImage,
      title: "Tjen coins!",
      description: "10 coins per leke, 20 for å verve en venn",
    },
    {
      image: rewardsImage,
      title: "Alltid nye leker å leke med",
      description: "Selg gamle leker og få alltid noe nytt å leke med.",
    },
  ];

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
      <div className="flex-1 flex flex-col items-center justify-center w-full gap-4 max-h-[calc(100vh-8rem)] overflow-hidden">
        <Carousel setApi={setApi} className="w-full max-w-2xl">
          <CarouselContent>
            {slides.map((slide, index) => (
              <CarouselItem key={index}>
                <OnboardingSlide
                  image={slide.image}
                  title={slide.title}
                  description={slide.description}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        {/* Progress Indicators */}
        <div className="flex justify-center gap-2 py-2">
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
        <div className="flex justify-center items-center gap-4 pb-4">
          {currentSlide > 0 && (
            <Button
              variant="ghost"
              onClick={handleBack}
              className="flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              Tilbake
            </Button>
          )}

          {currentSlide === slides.length - 1 ? (
            <Button
              onClick={handleNext}
              className="flex items-center gap-3 px-12 py-7 text-xl font-bold shadow-elegant hover:scale-105 transition-all"
              size="lg"
            >
              Start Lekebytte!
              <ArrowRight className="w-6 h-6" />
            </Button>
          ) : (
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

      {showCelebration && <CelebrationEffect onComplete={handleCelebrationComplete} />}
    </div>
  );
};

export default OnboardingPage;
