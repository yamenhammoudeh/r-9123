import { useCurrency } from "@/contexts/CurrencyContext";

interface VintagePriceTagProps {
  price: number;
  className?: string;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export const VintagePriceTag = ({ 
  price, 
  className = "", 
  position = "top-left" 
}: VintagePriceTagProps) => {
  const { formatPrice } = useCurrency();
  
  const positionClasses = {
    "top-left": "top-2 left-2",
    "top-right": "top-2 right-2",
    "bottom-left": "bottom-2 left-2",
    "bottom-right": "bottom-2 right-2",
  };

  return (
    <div 
      className={`absolute ${positionClasses[position]} z-10 ${className}`}
      style={{
        width: "auto",
        minWidth: "70px",
        maxWidth: "90px",
        transform: "rotate(-15deg)",
      }}
    >
      <div 
        className="relative overflow-hidden flex items-center"
        style={{
          background: "#f5f1e8",
          borderRadius: "4px",
          boxShadow: "0 2px 6px rgba(0, 0, 0, 0.25), 0 1px 2px rgba(0, 0, 0, 0.15)",
        }}
      >
        {/* Left red stripe */}
        <div 
          style={{
            width: "10px",
            background: "#e63946",
            height: "100%",
            minHeight: "50px",
          }}
        />
        
        {/* Price text with paper texture overlay */}
        <div 
          className="relative flex-1 px-2 py-1.5"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0, 0, 0, 0.02) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0, 0, 0, 0.02) 1px, transparent 1px),
              radial-gradient(circle, rgba(0, 0, 0, 0.03) 1px, transparent 1px)
            `,
            backgroundSize: "20px 20px, 20px 20px, 10px 10px",
          }}
        >
          {/* Subtle noise/grain overlay for vintage effect */}
          <div 
            className="absolute inset-0 opacity-[0.15] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />
          
          <div 
            className="relative text-center font-black leading-none"
            style={{
              color: "#1a1a1a",
              fontSize: "1.25rem",
              fontFamily: "'Arial Black', 'Helvetica', sans-serif",
              letterSpacing: "-0.02em",
              textShadow: "0 1px 1px rgba(0, 0, 0, 0.1)",
            }}
          >
            {formatPrice(price)}
          </div>
        </div>
        
        {/* Right red stripe */}
        <div 
          style={{
            width: "10px",
            background: "#e63946",
            height: "100%",
            minHeight: "50px",
          }}
        />
      </div>
    </div>
  );
};
