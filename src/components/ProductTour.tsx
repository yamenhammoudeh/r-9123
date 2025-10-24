import { useEffect } from 'react';
import { driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useTranslation } from 'react-i18next';
import CelebrationEffect from './CelebrationEffect';
import { useState } from 'react';

interface ProductTourProps {
  onComplete: () => void;
}

const ProductTour = ({ onComplete }: ProductTourProps) => {
  const { t } = useTranslation();
  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    const driverObj = driver({
      showProgress: true,
      progressText: '{{current}} av {{total}}',
      nextBtnText: 'Neste',
      prevBtnText: 'Tilbake',
      doneBtnText: 'Ferdig',
      popoverClass: 'product-tour-popover',
      onDestroyStarted: () => {
        if (driverObj.hasNextStep()) {
          return;
        }
        setShowCelebration(true);
      },
      steps: [
        {
          popover: {
            title: 'Velkommen! 👋',
            description: 'Lær å bytte leker på ett minutt'
          }
        },
        {
          element: '[data-tour="add-button"]',
          popover: {
            title: 'Legg til leker',
            description: 'Ta bilde og legg ut leker du vil bytte',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '[data-tour="search-button"]',
          popover: {
            title: 'Finn leker',
            description: 'Søk etter leker du ønsker deg',
            side: 'top',
            align: 'start'
          }
        },
        {
          element: '[data-tour="offers-button"]',
          popover: {
            title: 'Dine tilbud',
            description: 'Se alle bytteforespørsler',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '[data-tour="messages-button"]',
          popover: {
            title: 'Meldinger',
            description: 'Chat og planlegg møtested',
            side: 'top',
            align: 'end'
          }
        },
        {
          popover: {
            title: 'Klar! 🎉',
            description: 'Start å bytte leker nå'
          }
        }
      ]
    });

    driverObj.drive();

    return () => {
      driverObj.destroy();
    };
  }, []);

  if (showCelebration) {
    return (
      <CelebrationEffect 
        onComplete={() => {
          setShowCelebration(false);
          onComplete();
        }} 
      />
    );
  }

  return null;
};

export default ProductTour;
