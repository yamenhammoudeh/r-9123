import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Settings, Heart, Package, Star, Shield } from "lucide-react";

const ProfilePage = () => {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Profile</h1>
        <Button variant="ghost" size="icon">
          <Settings className="w-5 h-5" />
        </Button>
      </header>

      {/* Profile Header */}
      <section className="px-4 py-8 bg-gradient-to-b from-primary/5 to-background">
        <div className="flex flex-col items-center">
          <Avatar className="w-24 h-24 border-4 border-primary/20 bg-primary/10">
            <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-primary">
              A
            </div>
          </Avatar>
          <h2 className="text-xl font-bold mt-4">Alex</h2>
          <p className="text-sm text-muted-foreground">Oslo, Norway</p>
          
          <div className="flex items-center gap-2 mt-3">
            <div className="flex items-center gap-1 px-3 py-1 bg-amber-100 dark:bg-amber-900/30 rounded-full">
              <Star className="w-4 h-4 text-amber-600 fill-amber-600" />
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                5 Star Swapper
              </span>
            </div>
          </div>

          {/* Parent Status */}
          <Card className="mt-4 p-4 w-full bg-success/10 border-success/20">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-success" />
              <div>
                <p className="text-sm font-semibold text-success">Parent Approved</p>
                <p className="text-xs text-muted-foreground">Linked to parent account</p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Stats */}
      <section className="px-4 py-4">
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-foreground">12</div>
            <div className="text-xs text-muted-foreground">Swaps</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-foreground">8</div>
            <div className="text-xs text-muted-foreground">Listings</div>
          </Card>
          <Card className="p-4 text-center">
            <div className="text-2xl font-bold text-foreground">4.9</div>
            <div className="text-xs text-muted-foreground">Rating</div>
          </Card>
        </div>
      </section>

      {/* Actions */}
      <section className="px-4 py-4 space-y-3">
        <Button variant="outline" className="w-full justify-start gap-3 h-14 rounded-2xl">
          <Package className="w-5 h-5" />
          <span>My Listings</span>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-3 h-14 rounded-2xl">
          <Heart className="w-5 h-5" />
          <span>Favorites</span>
        </Button>
        <Button variant="outline" className="w-full justify-start gap-3 h-14 rounded-2xl">
          <Star className="w-5 h-5" />
          <span>Reviews</span>
        </Button>
      </section>

      {/* Safety */}
      <section className="px-4 py-4 mb-8">
        <Card className="p-4 bg-muted/50">
          <h3 className="font-semibold mb-2">Safety Tips</h3>
          <ul className="text-sm text-muted-foreground space-y-1">
            <li>• Always meet in public places</li>
            <li>• Bring a parent or guardian</li>
            <li>• Never share personal information</li>
          </ul>
        </Card>
      </section>
    </div>
  );
};

export default ProfilePage;
