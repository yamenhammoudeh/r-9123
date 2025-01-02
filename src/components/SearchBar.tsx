import { Search } from "lucide-react";
import { Input } from "./ui/input";
import { useTranslation } from "react-i18next";

const SearchBar = () => {
  const { t } = useTranslation();

  return (
    <div className="relative w-full max-w-2xl bg-white/95 rounded-full overflow-hidden">
      <Input
        type="text"
        placeholder={t("search")}
        className="pl-12 pr-6 py-6 w-full border-none text-lg"
      />
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-estate-400 w-5 h-5" />
    </div>
  );
};

export default SearchBar;