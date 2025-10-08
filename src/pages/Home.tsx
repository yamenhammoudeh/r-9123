import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Coins, TrendingUp, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";

const Home = () => {
  const [coinsBalance] = useState(120);

  return (
    <div className="min-h-screen bg-background">
      {/* Header with Coin Balance */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-foreground">ToySwap</h1>
          <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full shadow-md">
            <Coins className="w-5 h-5 text-white" />
            <span className="text-white font-bold">{coinsBalance}</span>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <section className="px-4 py-6 bg-gradient-to-br from-primary/10 via-accent/10 to-secondary/10">
        <Card className="p-6 bg-card/95 backdrop-blur-sm border-2 border-primary/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-primary/10 rounded-full">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">Welcome back!</h2>
          </div>
          <p className="text-muted-foreground">
            Discover amazing toys to swap near you 🎈
          </p>
        </Card>
      </section>

      {/* Near You Section */}
      <section className="px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-foreground">Near You</h3>
          <Button variant="ghost" size="sm">
            See all
          </Button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((item) => (
            <Card
              key={item}
              className="overflow-hidden rounded-3xl border-2 active:scale-95 transition-transform"
            >
              <div className="aspect-square bg-muted relative">
                <div className="absolute top-2 right-2 px-2 py-1 bg-primary rounded-full">
                  <div className="flex items-center gap-1">
                    <Coins className="w-3 h-3 text-primary-foreground" />
                    <span className="text-xs font-bold text-primary-foreground">
                      50
                    </span>
                  </div>
                </div>
              </div>
              <div className="p-3">
                <h4 className="font-semibold text-sm truncate">LEGO City Set</h4>
                <p className="text-xs text-muted-foreground">~500m away</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Trending Section */}
      <section className="px-4 py-6 bg-muted/30">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-bold text-foreground">Trending Today</h3>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <Card
              key={item}
              className="flex gap-3 p-3 active:scale-[0.98] transition-transform"
            >
              <div className="w-20 h-20 bg-muted rounded-2xl flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold truncate">Pokemon Cards Collection</h4>
                <p className="text-sm text-muted-foreground">~1km away</p>
                <div className="flex items-center gap-1 mt-1">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-bold">75 coins</span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Categories Scroll */}
      <section className="px-4 py-6">
        <h3 className="text-lg font-bold text-foreground mb-4">Categories</h3>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {["Toys", "Books", "Cards", "Puzzles", "Games"].map((category) => (
            <Button
              key={category}
              variant="outline"
              className="flex-shrink-0 rounded-full min-w-[100px]"
            >
              {category}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Home;
