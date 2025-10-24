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
      showProgress: false,
      nextBtnText: 'Neste',
      prevBtnText: 'Tilbake',
      doneBtnText: 'Kom i gang',
      popoverClass: 'product-tour-popover',
      showButtons: ['next', 'previous'],
      stagePadding: 10,
      onDestroyStarted: () => {
        if (driverObj.hasNextStep()) {
          return;
        }
        setShowCelebration(true);
      },
      steps: [
        {
          popover: {
            title: '👋',
            description: '<div class="tour-content"><h2>Velkommen til ByttePortalen</h2><p>Lær å bytte leker på ett minutt</p></div>',
          }
        },
        {
          element: '[data-tour="add-button"]',
          popover: {
            title: '📸',
            description: '<div class="tour-content"><h2>Legg til leker</h2><p>Ta bilde og legg ut leker du vil bytte</p></div>',
            side: 'top',
            align: 'center'
          },
          padding: 12
        },
        {
          element: '[data-tour="search-button"]',
          popover: {
            title: '🔍',
            description: '<div class="tour-content"><h2>Finn leker</h2><p>Søk etter leker du ønsker deg</p></div>',
            side: 'top',
            align: 'start'
          },
          padding: 12
        },
        {
          element: '[data-tour="offers-button"]',
          popover: {
            title: '💬',
            description: '<div class="tour-content"><h2>Dine tilbud</h2><p>Se alle bytteforespørsler</p></div>',
            side: 'top',
            align: 'center'
          },
          padding: 12
        },
        {
          element: '[data-tour="messages-button"]',
          popover: {
            title: '💌',
            description: '<div class="tour-content"><h2>Meldinger</h2><p>Chat og planlegg møtested</p></div>',
            side: 'top',
            align: 'end'
          },
          padding: 12
        },
        {
          popover: {
            title: '🎉',
            description: '<div class="tour-content"><h2>Klar til å bytte!</h2><p>Start din bytteopplevelse nå</p></div>',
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
