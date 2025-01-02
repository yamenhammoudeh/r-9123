import ToyCard from "./PropertyCard";

const ToyGrid = () => {
  const toys = [
    {
      image: "https://images.unsplash.com/photo-1558877385-81a1c7e5f717",
      title: "LEGO Star Wars Set",
      location: "Brooklyn, NY",
      type: "swap" as const,
    },
    {
      image: "https://images.unsplash.com/photo-1594736797933-d0501ba2fe65",
      title: "Remote Control Car",
      location: "Queens, NY",
      type: "sell" as const,
      price: "25",
    },
    {
      image: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1",
      title: "Teddy Bear Collection",
      location: "Manhattan, NY",
      type: "giveaway" as const,
    },
    {
      image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b",
      title: "Board Game Set",
      location: "Bronx, NY",
      type: "swap" as const,
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-6xl mx-auto">
      {toys.map((toy, index) => (
        <ToyCard key={index} {...toy} />
      ))}
    </div>
  );
};

export default ToyGrid;