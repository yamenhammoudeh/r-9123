import { Menu } from "lucide-react";
import { Button } from "./ui/button";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "./ui/sheet";

const Navbar = () => {
  const { data: logoUrl } = useQuery({
    queryKey: ['site-logo'],
    queryFn: async (): Promise<string | null> => {
      try {
        const result = await supabase
          .from('admin_settings' as any)
          .select('setting_value')
          .eq('setting_key', 'logo_url')
          .maybeSingle();
        
        if ('error' in result && result.error) return null;
        if (!('data' in result) || !result.data) return null;
        
        return (result.data as any).setting_value as string;
      } catch {
        return null;
      }
    },
  });

  return (
    <nav className="absolute w-full z-50">
      <div className="container mx-auto px-4 max-w-6xl">
        <div className="flex items-center justify-between h-20">
          <a href="/" className="flex items-center gap-3">
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" className="h-12 object-contain" />
            ) : (
              <span className="text-2xl font-display text-white">ToySwap</span>
            )}
          </a>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <a href="#toys" className="text-white hover:text-white/80 transition-colors">Toys</a>
            <a href="#how-it-works" className="text-white hover:text-white/80 transition-colors">How It Works</a>
            <a href="#stories" className="text-white hover:text-white/80 transition-colors">Stories</a>
            <a href="#contact" className="text-white hover:text-white/80 transition-colors">Contact</a>
            <Button variant="outline" className="text-black border-white bg-white hover:bg-white/90">
              Start Swapping
            </Button>
          </div>

          {/* Mobile Navigation */}
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="text-white">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <div className="flex flex-col space-y-4 mt-8">
                  <a href="#toys" className="text-lg">Toys</a>
                  <a href="#how-it-works" className="text-lg">How It Works</a>
                  <a href="#stories" className="text-lg">Stories</a>
                  <a href="#contact" className="text-lg">Contact</a>
                  <Button className="w-full text-black bg-white hover:bg-white/90">Start Swapping</Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;