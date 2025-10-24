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
      progressText: 'Steg {{current}} av {{total}}',
      nextBtnText: 'Neste →',
      prevBtnText: '← Tilbake',
      doneBtnText: 'Ferdig! 🎉',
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
            title: 'Velkommen til ByttePortalen! 🎉',
            description: 'La meg vise deg rundt! Du vil lære hvordan du bytter leker på under ett minutt. Klar? La oss starte!'
          }
        },
        {
          element: '[data-tour="add-button"]',
          popover: {
            title: 'Legg til leker 🎁',
            description: 'Klikk her for å legge til leker du vil bytte! Ta et bilde, beskriv leken, og gjør den klar for bytte.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '[data-tour="search-button"]',
          popover: {
            title: 'Søk etter leker 🔍',
            description: 'Her kan du søke etter leker du vil ha! Bla gjennom alle de morsomme lekene andre barn vil bytte.',
            side: 'top',
            align: 'start'
          }
        },
        {
          element: '[data-tour="offers-button"]',
          popover: {
            title: 'Dine byttetilbud 💬',
            description: 'Se alle tilbud du har fått og sendt! Når noen vil bytte med deg, dukker det opp her.',
            side: 'top',
            align: 'center'
          }
        },
        {
          element: '[data-tour="messages-button"]',
          popover: {
            title: 'Meldinger 💌',
            description: 'Chat med andre barn om bytter! Her kan du planlegge når og hvor dere skal møtes.',
            side: 'top',
            align: 'end'
          }
        },
        {
          popover: {
            title: 'Du er klar! 🚀',
            description: 'Nå vet du alt du trenger! Start med å legge til leker eller søk etter noe du vil ha. God bytte-fornøyelse!'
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
