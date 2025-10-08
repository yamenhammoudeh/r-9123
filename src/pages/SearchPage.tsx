import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, SlidersHorizontal, MapPin } from "lucide-react";
import { Card } from "@/components/ui/card";

const SearchPage = () => {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <div className="min-h-screen bg-background">
      {/* Search Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-3 space-y-3">
        <h1 className="text-2xl font-bold text-foreground">Search</h1>
        
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search for toys, books, cards..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 rounded-full border-2"
            />
          </div>
          <Button size="icon" variant="outline" className="h-12 w-12 rounded-full">
            <SlidersHorizontal className="w-5 h-5" />
          </Button>
        </div>
      </header>

      {/* Quick Filters */}
      <section className="px-4 py-4 border-b border-border">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
          <Button variant="default" size="sm" className="rounded-full flex-shrink-0">
            Near me
          </Button>
          <Button variant="outline" size="sm" className="rounded-full flex-shrink-0">
            New today
          </Button>
          <Button variant="outline" size="sm" className="rounded-full flex-shrink-0">
            Swap only
          </Button>
          <Button variant="outline" size="sm" className="rounded-full flex-shrink-0">
            Under 50 coins
          </Button>
        </div>
      </section>

      {/* Results Grid */}
      <section className="px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">47 items found</p>
          <Button variant="ghost" size="sm" className="gap-2">
            <MapPin className="w-4 h-4" />
            Map view
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <Card key={i} className="overflow-hidden rounded-3xl border-2 active:scale-95 transition-transform">
              <div className="aspect-square bg-muted" />
              <div className="p-3">
                <div className="px-2 py-1 bg-primary/10 text-primary text-xs font-medium rounded-full inline-block mb-2">
                  Toy
                </div>
                <h4 className="font-semibold text-sm truncate">Action Figure Set</h4>
                <p className="text-xs text-muted-foreground">~500m • 30 coins</p>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
};

export default SearchPage;
