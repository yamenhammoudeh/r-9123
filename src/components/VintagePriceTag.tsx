import { useCurrency } from "@/contexts/CurrencyContext";
import { Coins } from "lucide-react";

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
  const { currentCurrency } = useCurrency();
  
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
        minWidth: "65px",
        maxWidth: "85px",
        transform: "rotate(-12deg)",
      }}
    >
      <div 
        className="relative"
        style={{
          background: "#ffffff",
          borderRadius: "3px",
          boxShadow: "0 3px 8px rgba(0, 0, 0, 0.3), 0 1px 3px rgba(0, 0, 0, 0.2)",
          paddingTop: "4px",
          paddingBottom: "4px",
        }}
      >
        {/* Cut-out notch at top */}
        <div 
          className="absolute -top-[1px] left-1/2"
          style={{
            width: "12px",
            height: "8px",
            background: "transparent",
            transform: "translateX(-50%)",
            borderRadius: "0 0 12px 12px",
            boxShadow: "0 4px 0 0 #ffffff",
          }}
        >
          <div 
            style={{
              width: "100%",
              height: "100%",
              background: "radial-gradient(circle at 50% 0%, transparent 6px, #ffffff 6px)",
            }}
          />
        </div>

        {/* Top red stripe */}
        <div 
          style={{
            height: "3px",
            background: "#e63946",
            width: "calc(100% - 8px)",
            margin: "0 auto 2px",
          }}
        />
        
        {/* Price text with paper texture */}
        <div 
          className="relative px-3 py-0.5"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0, 0, 0, 0.015) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0, 0, 0, 0.015) 1px, transparent 1px)
            `,
            backgroundSize: "15px 15px, 15px 15px",
          }}
        >
          {/* Subtle paper grain texture */}
          <div 
            className="absolute inset-0 opacity-[0.08] pointer-events-none"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 300 300' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.2' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
            }}
          />
          
          <div 
            className="relative text-center font-black leading-none flex items-center justify-center gap-1"
            style={{
              color: "#1a1a1a",
              fontSize: "1.1rem",
              fontFamily: "'Arial Black', 'Helvetica', sans-serif",
              letterSpacing: "0.01em",
              textShadow: "0.5px 0.5px 0px rgba(0, 0, 0, 0.15)",
            }}
          >
            {currentCurrency?.code === 'coins' ? (
              <>
                <span>{price}</span>
                <Coins className="h-4 w-4" style={{ color: "#f59e0b" }} />
              </>
            ) : currentCurrency ? (
              <>
                {currentCurrency.symbol && (
                  <span className="mr-0.5">{currentCurrency.symbol}</span>
                )}
                <span>{price}</span>
                <span className="ml-0.5 text-sm">{currentCurrency.code}</span>
              </>
            ) : (
              <span>{price}</span>
            )}
          </div>
        </div>
        
        {/* Bottom red stripe */}
        <div 
          style={{
            height: "3px",
            background: "#e63946",
            width: "calc(100% - 8px)",
            margin: "2px auto 0",
          }}
        />
      </div>
    </div>
  );
};
