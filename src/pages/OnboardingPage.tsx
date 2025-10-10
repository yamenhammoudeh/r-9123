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
import coinIcon from "@/assets/coin-icon.png";
import giftIcon from "@/assets/gift-icon.png";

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
      title: "Tjen coins og få belønninger!",
      description: "Få coins for hver aktivitet og bruk dem til å låse opp spesielle fordeler",
      highlight: (
        <div className="space-y-4 w-full max-w-md mx-auto px-4">
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-400 rounded-3xl blur-xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
            <div className="relative flex items-center gap-4 px-6 py-5 bg-white/20 backdrop-blur-xl rounded-3xl border border-white/30 shadow-2xl hover:shadow-amber-500/20 transition-all">
              <div className="flex-shrink-0 w-16 h-16 relative">
                <img src={coinIcon} alt="Coin" className="w-full h-full object-contain drop-shadow-2xl animate-pulse" />
              </div>
              <p className="text-lg font-bold text-foreground">
                Få 10 coins for hver leke du legger til!
              </p>
            </div>
          </div>
          <div className="relative group">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400 to-indigo-400 rounded-3xl blur-xl opacity-30 group-hover:opacity-50 transition-opacity"></div>
            <div className="relative flex items-center gap-4 px-6 py-5 bg-white/20 backdrop-blur-xl rounded-3xl border border-white/30 shadow-2xl hover:shadow-blue-500/20 transition-all">
              <div className="flex-shrink-0 w-16 h-16 relative">
                <img src={giftIcon} alt="Gift" className="w-full h-full object-contain drop-shadow-2xl" />
              </div>
              <p className="text-lg font-bold text-foreground">
                Få 20 coins når du verver en venn!
              </p>
            </div>
          </div>
        </div>
      ),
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
      <div className="flex-1 flex items-center justify-center w-full">
        <Carousel setApi={setApi} className="w-full max-w-4xl">
          <CarouselContent>
            {slides.map((slide, index) => (
              <CarouselItem key={index}>
                <OnboardingSlide
                  image={slide.image}
                  title={slide.title}
                  description={slide.description}
                  highlight={slide.highlight}
                />
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>
      </div>

      {/* Progress Indicators */}
      <div className="flex justify-center gap-2 mb-6">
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

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center px-6 pb-8">
        <Button
          variant="ghost"
          onClick={handleBack}
          disabled={currentSlide === 0}
          className="flex items-center gap-2"
        >
          <ChevronLeft className="w-4 h-4" />
          Tilbake
        </Button>

        <Button
          onClick={handleNext}
          className={`flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg transition-all ${
            currentSlide === slides.length - 1 ? 'text-base px-6' : ''
          }`}
          size="lg"
        >
          {currentSlide === slides.length - 1 ? (
            <>
              <span className="text-center leading-tight">
                Start<br/>Lekebytte!
              </span>
              <ArrowRight className="w-5 h-5" />
            </>
          ) : (
            <>
              Neste
              <ChevronRight className="w-4 h-4" />
            </>
          )}
        </Button>
      </div>

      {showCelebration && <CelebrationEffect onComplete={handleCelebrationComplete} />}
    </div>
  );
};

export default OnboardingPage;
