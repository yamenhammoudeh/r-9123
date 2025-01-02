import { useTranslation } from "react-i18next";
import SearchBar from "./SearchBar";

const Hero = () => {
  const { t } = useTranslation();

  return (
    <div className="relative h-screen min-h-[600px] flex items-center justify-center">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1558060370-d644479cb6f7')",
        }}
      >
        <div className="absolute inset-0 bg-black/30" />
      </div>
      <div className="relative z-10 container mx-auto px-8 text-center">
        <h1 className="text-6xl md:text-8xl font-display text-white mb-8 leading-tight max-w-3xl mx-auto">
          {t("welcome")}
        </h1>
        <p className="text-xl text-white/90 mb-12 max-w-2xl mx-auto">
          {t("subtitle")}
        </p>
        <div className="max-w-2xl mx-auto">
          <SearchBar />
        </div>
      </div>
    </div>
  );
};

export default Hero;