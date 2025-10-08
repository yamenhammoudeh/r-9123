import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Search, SlidersHorizontal } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ToyCard from "@/components/ToyCard";
import { demoListings } from "@/data/demoListings";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const SearchPage = () => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);

  const filters = [
    { id: "near", label: t("nearMe") },
    { id: "new", label: t("newToday") },
    { id: "swap", label: t("swapOnly") },
    { id: "cheap", label: "Under 100 mynter" },
  ];

  const filteredListings = demoListings.filter((listing) => {
    if (searchQuery) {
      return listing.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
             listing.description.toLowerCase().includes(searchQuery.toLowerCase());
    }
    if (activeFilter === "swap") {
      return listing.type === "swap";
    }
    if (activeFilter === "cheap") {
      return listing.coins !== null && listing.coins < 100;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg sticky top-0 z-10">
        <h1 className="text-2xl font-bold mb-4">{t("search")}</h1>
        
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder={t("searchPlaceholder")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 pr-12 h-12 rounded-full border-none bg-white/95"
          />
          <Button
            size="icon"
            variant="ghost"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full"
          >
            <SlidersHorizontal className="w-5 h-5" />
          </Button>
        </div>

        {/* Quick Filters */}
        <ScrollArea className="w-full mt-4">
          <div className="flex gap-2 pb-2">
            {filters.map((filter) => (
              <Badge
                key={filter.id}
                variant={activeFilter === filter.id ? "default" : "secondary"}
                className="px-4 py-2 cursor-pointer whitespace-nowrap"
                onClick={() => setActiveFilter(activeFilter === filter.id ? null : filter.id)}
              >
                {filter.label}
              </Badge>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Results */}
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            {filteredListings.length} resultater
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {filteredListings.map((listing) => (
            <ToyCard key={listing.id} listing={listing} />
          ))}
        </div>

        {filteredListings.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Ingen resultater funnet</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setSearchQuery("");
                setActiveFilter(null);
              }}
            >
              Nullstill søk
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchPage;
