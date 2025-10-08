import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

const resources = {
  no: {
    translation: {
      // Navigation
      home: "Hjem",
      search: "Søk",
      add: "Legg til",
      messages: "Meldinger",
      profile: "Profil",
      
      // Home page
      welcome: "Velkommen til ToySwap! 🎉",
      subtitle: "Bytt leker med andre barn i nærheten",
      coinsBalance: "Mynter",
      nearYou: "Nær deg",
      trendingToday: "Populært i dag",
      seeAll: "Se alle",
      
      // Search
      searchPlaceholder: "Søk etter leker...",
      filters: "Filtre",
      nearMe: "Nær meg",
      newToday: "Nytt i dag",
      swapOnly: "Kun bytte",
      underCoins: "Under {{amount}} mynter",
      
      // Categories
      categories: "Kategorier",
      toys: "Leker",
      cards: "Kort",
      boardGames: "Brettspill",
      puzzles: "Puslespill",
      books: "Bøker",
      dolls: "Dukker",
      cars: "Biler",
      
      // Listing
      condition: "Tilstand",
      likeNew: "Som ny",
      veryGood: "Veldig god",
      good: "God",
      ok: "OK",
      location: "Sted",
      distance: "Avstand",
      coins: "mynter",
      swap: "Bytt",
      free: "Gratis",
      
      // Actions
      proposeSwap: "Foreslå bytte",
      buyNow: "Kjøp nå",
      requestItem: "Be om gjenstand",
      sendMessage: "Send melding",
      
      // Profile
      myListings: "Mine annonser",
      favorites: "Favoritter",
      reviews: "Anmeldelser",
      swaps: "Bytter",
      listings: "Annonser",
      rating: "Vurdering",
      
      // Messages
      noMessages: "Ingen meldinger ennå",
      reply: "Svar",
      
      // Safety
      safetyTip: "Husk: Møt alltid på offentlige steder med foreldre tilstede! 👪",
      parentApproval: "Foreldrenes godkjenning kreves",
      
      // Add listing
      addListing: "Legg til annonse",
      uploadPhoto: "Last opp bilde",
      title: "Tittel",
      description: "Beskrivelse",
      selectCategory: "Velg kategori",
      selectCondition: "Velg tilstand",
      price: "Pris i mynter",
      swapOnlyOption: "Kun bytte",
      publish: "Publiser",
      
      // Common
      cancel: "Avbryt",
      save: "Lagre",
      delete: "Slett",
      edit: "Rediger",
      close: "Lukk",
      loading: "Laster...",
      error: "Noe gikk galt",
    },
  },
  en: {
    translation: {
      home: "Home",
      search: "Search",
      add: "Add",
      messages: "Messages",
      profile: "Profile",
      welcome: "Welcome to ToySwap! 🎉",
      subtitle: "Swap toys with other kids nearby",
      searchPlaceholder: "Search for toys...",
    },
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "no",
    lng: "no",
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;