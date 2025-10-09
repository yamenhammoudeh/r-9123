import { ReactNode } from "react";

interface OnboardingSlideProps {
  image: string;
  title: string;
  description: string;
  highlight?: ReactNode;
}

const OnboardingSlide = ({ image, title, description, highlight }: OnboardingSlideProps) => {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6 py-8 text-center">
      <div className="w-full max-w-md mb-8 rounded-2xl overflow-hidden shadow-elegant">
        <img 
          src={image} 
          alt={title}
          className="w-full h-auto object-cover"
        />
      </div>
      <h2 className="text-3xl md:text-4xl font-display text-foreground mb-4">
        {title}
      </h2>
      <p className="text-lg text-muted-foreground max-w-lg mb-4">
        {description}
      </p>
      {highlight && (
        <div className="mt-4 px-6 py-3 rounded-full bg-gradient-to-r from-primary/20 via-secondary/20 to-accent/20 border-2 border-primary/30">
          {highlight}
        </div>
      )}
    </div>
  );
};

export default OnboardingSlide;
