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
    "top-left": "top-3 left-3",
    "top-right": "top-3 right-3",
    "bottom-left": "bottom-3 left-3",
    "bottom-right": "bottom-3 right-3",
  };

  return (
    <div 
      className={`absolute ${positionClasses[position]} z-10 ${className}`}
      style={{
        width: "auto",
        minWidth: "80px",
      }}
    >
      <div 
        className="relative overflow-hidden"
        style={{
          background: "#f5f1e8",
          borderRadius: "6px",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.2), 0 1px 3px rgba(0, 0, 0, 0.1)",
        }}
      >
        {/* Top red stripe */}
        <div 
          style={{
            height: "14px",
            background: "#e63946",
            width: "100%",
          }}
        />
        
        {/* Price text with paper texture overlay */}
        <div 
          className="relative px-3 py-2"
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
              fontSize: "clamp(1.5rem, 4vw, 2rem)",
              fontFamily: "'Arial Black', 'Helvetica', sans-serif",
              letterSpacing: "-0.02em",
              textShadow: "0 1px 1px rgba(0, 0, 0, 0.1)",
            }}
          >
            {formatPrice(price)}
          </div>
        </div>
        
        {/* Bottom red stripe */}
        <div 
          style={{
            height: "14px",
            background: "#e63946",
            width: "100%",
          }}
        />
      </div>
    </div>
  );
};
