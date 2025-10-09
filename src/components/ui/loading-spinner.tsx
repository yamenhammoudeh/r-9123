import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export const LoadingSpinner = ({ size = "md", className }: LoadingSpinnerProps) => {
  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-24 h-24",
    lg: "w-32 h-32"
  };

  return (
    <div className={cn("relative", sizeClasses[size], className)}>
      <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-purple-500 border-r-pink-500 border-b-cyan-500 border-l-blue-500 animate-spin" 
           style={{ 
             background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1), rgba(236, 72, 153, 0.1), rgba(6, 182, 212, 0.1))',
             filter: 'drop-shadow(0 0 15px rgba(168, 85, 247, 0.4))'
           }} />
      <div className="absolute inset-2 rounded-full bg-gradient-to-br from-purple-200/20 to-pink-200/20 blur-sm" />
    </div>
  );
};
