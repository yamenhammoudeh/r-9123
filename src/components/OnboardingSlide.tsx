import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface OnboardingSlideProps {
  image: string;
  title: string;
  description: string;
  highlight?: ReactNode;
  showButton?: boolean;
  onButtonClick?: () => void;
}

const OnboardingSlide = ({ image, title, description, highlight, showButton, onButtonClick }: OnboardingSlideProps) => {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-4 text-center">
      <div className="w-full max-w-xs mb-4 rounded-2xl overflow-hidden shadow-elegant">
        <img 
          src={image} 
          alt={title}
          className="w-full h-auto object-cover"
        />
      </div>
      <h2 className="text-2xl md:text-3xl font-display text-foreground mb-2">
        {title}
      </h2>
      <p className="text-base text-muted-foreground max-w-md mb-2">
        {description}
      </p>
      {highlight && (
        <div className="mt-2">
          {highlight}
        </div>
      )}
      {showButton && onButtonClick && (
        <div className="mt-6">
          <Button
            onClick={onButtonClick}
            className="flex items-center gap-3 px-12 py-7 text-xl font-bold shadow-elegant hover:scale-105 transition-all"
            size="lg"
          >
            Start Lekebytte!
            <ArrowRight className="w-6 h-6" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default OnboardingSlide;
