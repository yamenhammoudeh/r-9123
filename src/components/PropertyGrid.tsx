import ToyCard from "./PropertyCard";
import { useToast } from "@/hooks/use-toast";

const ToyGrid = () => {
  const { toast } = useToast();

  const toys = [
    {
      image: "https://images.unsplash.com/photo-1558877385-81a1c7e5f717",
      title: "LEGO Star Wars Set",
      location: "Brooklyn, NY",
      type: "swap" as const,
      points: 50,
      condition: "Like New",
    },
    {
      image: "https://images.unsplash.com/photo-1594736797933-d0501ba2fe65",
      title: "Remote Control Car",
      location: "Queens, NY",
      type: "sell" as const,
      price: "25",
      condition: "Good",
    },
    {
      image: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1",
      title: "Teddy Bear Collection",
      location: "Manhattan, NY",
      type: "giveaway" as const,
      condition: "Excellent",
    },
    {
      image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b",
      title: "Board Game Set",
      location: "Bronx, NY",
      type: "swap" as const,
      points: 30,
      condition: "Very Good",
    },
  ];

  const handleToyInteraction = (title: string, type: string) => {
    toast({
      title: "Interest Registered!",
      description: `We'll notify the owner about your interest in ${title}`,
    });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
      {toys.map((toy, index) => (
        <ToyCard 
          key={index} 
          {...toy} 
          onInteraction={() => handleToyInteraction(toy.title, toy.type)}
        />
      ))}
    </div>
  );
};

export default ToyGrid;