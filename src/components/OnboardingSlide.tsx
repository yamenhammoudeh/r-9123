import { ReactNode } from "react";

interface OnboardingSlideProps {
  image: string;
  title: string;
  description: string;
  highlight?: ReactNode;
}

const OnboardingSlide = ({ image, title, description, highlight }: OnboardingSlideProps) => {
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
    </div>
  );
};

export default OnboardingSlide;
