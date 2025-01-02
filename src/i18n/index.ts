import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

const resources = {
  en: {
    translation: {
      welcome: "Share Joy Through Toys",
      subtitle: "Join our community where kids can swap, share, and spread happiness through toy exchanges.",
      search: "Search for toys near you...",
      login: "Login",
      signup: "Sign Up",
      points: "Points",
      messages: "Messages",
      uploadToy: "Share a Toy",
      condition: "Condition",
      location: "Location",
    },
  },
  es: {
    translation: {
      welcome: "Comparte Alegría con Juguetes",
      subtitle: "Únete a nuestra comunidad donde los niños pueden intercambiar, compartir y difundir felicidad a través del intercambio de juguetes.",
      search: "Busca juguetes cerca de ti...",
      login: "Iniciar Sesión",
      signup: "Registrarse",
      points: "Puntos",
      messages: "Mensajes",
      uploadToy: "Compartir un Juguete",
      condition: "Condición",
      location: "Ubicación",
    },
  },
  fr: {
    translation: {
      welcome: "Partagez la Joie avec des Jouets",
      subtitle: "Rejoignez notre communauté où les enfants peuvent échanger, partager et répandre le bonheur à travers l'échange de jouets.",
      search: "Rechercher des jouets près de chez vous...",
      login: "Connexion",
      signup: "S'inscrire",
      points: "Points",
      messages: "Messages",
      uploadToy: "Partager un Jouet",
      condition: "État",
      location: "Emplacement",
    },
  },
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "en",
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;