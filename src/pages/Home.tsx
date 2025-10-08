import { useTranslation } from "react-i18next";
import { Coins, Sparkles, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ToyCard from "@/components/ToyCard";
import { demoListings, categories } from "@/data/demoListings";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const Home = () => {
  const { t } = useTranslation();
  
  const nearbyListings = demoListings.slice(0, 4);
  const trendingListings = demoListings.slice(4, 8);

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white pb-20">
      {/* Header with Coins */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold">ToySwap</h1>
            <p className="text-sm opacity-90">Hei, Emma! 👋</p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-full px-4 py-2 flex items-center gap-2">
            <Coins className="w-5 h-5 text-yellow-300" />
            <span className="font-bold text-lg">247</span>
          </div>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="px-6 -mt-4">
        <Card className="bg-gradient-to-r from-purple-500 to-pink-500 text-white p-6 border-none shadow-xl">
          <div className="flex items-start gap-3">
            <Sparkles className="w-8 h-8 flex-shrink-0 mt-1" />
            <div>
              <h2 className="text-xl font-bold mb-2">{t("welcome")}</h2>
              <p className="text-sm opacity-95">{t("subtitle")}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Safety Tip */}
      <div className="px-6 mt-4">
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-2xl p-4">
          <p className="text-sm text-yellow-900 font-medium">{t("safetyTip")}</p>
        </div>
      </div>

      {/* Categories */}
      <div className="px-6 mt-6">
        <h3 className="font-bold text-lg mb-3">{t("categories")}</h3>
        <ScrollArea className="w-full">
          <div className="flex gap-2 pb-2">
            {categories.map((category) => (
              <Badge
                key={category.id}
                variant="secondary"
                className="px-4 py-2 text-sm whitespace-nowrap cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
              >
                <span className="mr-1.5">{category.emoji}</span>
                {category.name}
              </Badge>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Near You Section */}
      <div className="px-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{t("nearYou")}</h3>
          <Button variant="ghost" size="sm" className="text-primary">
            {t("seeAll")}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {nearbyListings.map((listing) => (
            <ToyCard key={listing.id} listing={listing} />
          ))}
        </div>
      </div>

      {/* Trending Today */}
      <div className="px-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{t("trendingToday")}</h3>
          <Button variant="ghost" size="sm" className="text-primary">
            {t("seeAll")}
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
        <ScrollArea className="w-full">
          <div className="flex gap-4 pb-2">
            {trendingListings.map((listing) => (
              <div key={listing.id} className="w-[160px] flex-shrink-0">
                <ToyCard listing={listing} />
              </div>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>
    </div>
  );
};

export default Home;
