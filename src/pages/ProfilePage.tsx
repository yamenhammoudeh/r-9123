import { useTranslation } from "react-i18next";
import { Settings, Star, Package, Heart, Shield, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";


const ProfilePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: role } = useQuery({
    queryKey: ['user-role', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id)
        .single();
      return data?.role;
    },
    enabled: !!user
  });

  const stats = [
    { label: t("swaps"), value: "12", icon: Package },
    { label: t("listings"), value: "8", icon: Package },
    { label: t("rating"), value: "5.0", icon: Star },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">{t("profile")}</h1>
          <Button size="icon" variant="ghost" className="text-primary-foreground">
            <Settings className="w-5 h-5" />
          </Button>
        </div>

        {/* Profile Card */}
        <Card className="bg-white p-6 border-none shadow-lg">
          <div className="flex items-start gap-4 mb-4">
            <Avatar className="w-20 h-20 border-4 border-purple-200">
              <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Emma" />
              <AvatarFallback>E</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-foreground mb-1">Emma</h2>
              <p className="text-sm text-muted-foreground mb-2">📍 Majorstuen, Oslo</p>
              <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
                ⭐ 5 Stjerne Bytter
              </Badge>
            </div>
          </div>

          {/* Parent Approved Badge */}
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-3 flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-900">Foreldre Godkjent ✓</p>
              <p className="text-xs text-green-700">Koblet til mamma@email.com</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Stats Section */}
      <div className="px-6 -mt-4">
        <div className="grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <Card key={stat.label} className="p-4 text-center border-none shadow-md">
              <stat.icon className="w-5 h-5 mx-auto mb-2 text-primary" />
              <p className="text-2xl font-bold text-foreground mb-1">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </Card>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="px-6 mt-6 space-y-3">
        {role === 'parent' && (
          <Button 
            variant="outline" 
            className="w-full justify-start h-14 text-base bg-yellow-50 border-yellow-300 hover:bg-yellow-100" 
            size="lg"
            onClick={() => navigate('/parent-dashboard')}
          >
            <Users className="w-5 h-5 mr-3 text-yellow-600" />
            <span>Foreldreoversikt</span>
          </Button>
        )}
        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/profile/listings')}
        >
          <Package className="w-5 h-5 mr-3" />
          {t("myListings")}
        </Button>
        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/profile/favorites')}
        >
          <Heart className="w-5 h-5 mr-3" />
          {t("favorites")}
        </Button>
        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/profile/settings')}
        >
          <Settings className="w-5 h-5 mr-3" />
          Innstillinger
        </Button>
      </div>

      {/* Safety Tips */}
      <div className="px-6 mt-6">
        <Card className="bg-blue-50 border-2 border-blue-200 p-5 border-none shadow-md">
          <h3 className="font-bold text-blue-900 mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Viktige Sikkerhetstips
          </h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Møt alltid på offentlige steder</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Ha alltid en voksen med deg</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Aldri del personlig informasjon</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Fortell foreldrene dine om alle bytter</span>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default ProfilePage;
