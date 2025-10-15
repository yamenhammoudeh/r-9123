import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

interface OnboardingSlideProps {
  image: string;
  title: string;
  description: string;
  highlight?: ReactNode;
  showButton?: boolean;
  buttonText?: string;
  onButtonClick?: () => void;
}

const OnboardingSlide = ({ image, title, description, highlight, showButton, buttonText, onButtonClick }: OnboardingSlideProps) => {
  return (
    <div className="flex flex-col items-center justify-start text-center h-full">
      <div className="w-full max-w-sm aspect-[4/3] rounded-2xl overflow-hidden shadow-elegant mb-6">
        <img 
          src={image} 
          alt={title}
          className="w-full h-full object-cover"
        />
      </div>
      <h2 className="text-2xl md:text-3xl font-display text-foreground mb-3 px-6">
        {title}
      </h2>
      <p className="text-base text-muted-foreground max-w-md px-6">
        {description}
      </p>
      {highlight && (
        <div className="mt-3 px-6">
          {highlight}
        </div>
      )}
      {showButton && onButtonClick && (
        <div className="mt-8 px-6">
          <Button
            onClick={onButtonClick}
            className="flex items-center gap-3 px-10 py-6 text-lg font-bold shadow-elegant hover:scale-105 transition-all animate-bounce-subtle"
            size="lg"
          >
            {buttonText || "Start Lekebytte!"}
            <ArrowRight className="w-5 h-5" />
          </Button>
        </div>
      )}
    </div>
  );
};

export default OnboardingSlide;
