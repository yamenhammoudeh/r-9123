import { useEffect, useState } from 'react';

interface CelebrationEffectProps {
  onComplete?: () => void;
}

const CelebrationEffect = ({ onComplete }: CelebrationEffectProps) => {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; color: string; delay: number }>>([]);

  useEffect(() => {
    // Generate confetti particles
    const newParticles = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: -10,
      color: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8'][Math.floor(Math.random() * 6)],
      delay: Math.random() * 0.5,
    }));
    setParticles(newParticles);

    // Complete animation after 3 seconds
    const timer = setTimeout(() => {
      if (onComplete) onComplete();
    }, 3000);

    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {particles.map((particle) => (
        <div
          key={particle.id}
          className="absolute w-3 h-3 rounded-full animate-confetti"
          style={{
            left: `${particle.x}%`,
            top: `${particle.y}%`,
            backgroundColor: particle.color,
            animationDelay: `${particle.delay}s`,
          }}
        />
      ))}
      
      {/* Celebration emojis */}
      <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-8xl animate-bounce-celebration">
        🎉
      </div>
      <div className="absolute top-1/3 left-1/4 transform -translate-x-1/2 -translate-y-1/2 text-6xl animate-bounce-celebration" style={{ animationDelay: '0.2s' }}>
        ✨
      </div>
      <div className="absolute top-1/3 right-1/4 transform translate-x-1/2 -translate-y-1/2 text-6xl animate-bounce-celebration" style={{ animationDelay: '0.3s' }}>
        🎊
      </div>
    </div>
  );
};

export default CelebrationEffect;
