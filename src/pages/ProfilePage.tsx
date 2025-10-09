import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Settings, Star, Package, Heart, Shield, Users, Coins, FileText, MessageSquare, LogOut, ArrowLeft } from "lucide-react";

const ProfilePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  // Fetch user profile
  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user!.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Fetch user role
  const { data: userRole } = useQuery({
    queryKey: ['user-role', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user!.id)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  // Fetch user stats
  const { data: stats } = useQuery({
    queryKey: ['user-stats', user?.id],
    queryFn: async () => {
      const [listingsCount, favoritesCount, reviewsCount] = await Promise.all([
        supabase.from('listings').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
        supabase.from('favorites').select('id', { count: 'exact', head: true }).eq('user_id', user!.id),
        supabase.from('reviews').select('rating').eq('reviewed_id', user!.id)
      ]);

      const avgRating = reviewsCount.data && reviewsCount.data.length > 0
        ? reviewsCount.data.reduce((acc: number, r: any) => acc + r.rating, 0) / reviewsCount.data.length
        : 0;

      return {
        listings: listingsCount.count || 0,
        favorites: favoritesCount.count || 0,
        reviews: reviewsCount.data?.length || 0,
        avgRating: avgRating.toFixed(1)
      };
    },
    enabled: !!user
  });

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-white pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <Button 
            size="icon" 
            variant="ghost" 
            className="text-primary-foreground"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-2xl font-bold">{t("profile")}</h1>
          <Button 
            size="icon" 
            variant="ghost" 
            className="text-primary-foreground"
            onClick={() => navigate("/settings")}
          >
            <Settings className="w-5 h-5" />
          </Button>
        </div>

        {/* Profile Card */}
        <Card className="bg-white p-6 border-none shadow-lg">
          <div className="flex items-start gap-4 mb-4">
            <Avatar className="w-20 h-20 border-4 border-purple-200">
              <AvatarImage src={profile?.avatar_url} />
              <AvatarFallback>{profile?.full_name?.[0] || user?.email?.[0] || 'U'}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-foreground mb-1">
                {profile?.full_name || user?.email}
              </h2>
              <p className="text-sm text-muted-foreground mb-2">
                📍 {profile?.location || 'Norge'}
              </p>
              <div className="flex gap-2 flex-wrap">
                <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">
                  <Coins className="h-3 w-3 mr-1" />
                  {profile?.coins || 0} Bytte-Coins
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  (1 Bytte-Coin = 1 NOK)
                </p>
                {stats && stats.avgRating !== '0.0' && (
                  <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-200">
                    ⭐ {stats.avgRating} ({stats.reviews})
                  </Badge>
                )}
              </div>
            </div>
          </div>

          {/* Parent Approved Badge */}
          {profile?.parent_email && (
            <div className="bg-green-50 border-2 border-green-200 rounded-xl p-3 flex items-center gap-2">
              <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-semibold text-green-900">Foreldre Godkjent ✓</p>
                <p className="text-xs text-green-700">Koblet til {profile.parent_email}</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Stats Section */}
      <div className="px-6 -mt-4">
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-4 text-center border-none shadow-md">
            <Package className="w-5 h-5 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold text-foreground mb-1">{stats?.listings || 0}</p>
            <p className="text-xs text-muted-foreground">{t("listings")}</p>
          </Card>
          <Card className="p-4 text-center border-none shadow-md">
            <Heart className="w-5 h-5 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold text-foreground mb-1">{stats?.favorites || 0}</p>
            <p className="text-xs text-muted-foreground">{t("favorites")}</p>
          </Card>
          <Card className="p-4 text-center border-none shadow-md">
            <Star className="w-5 h-5 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold text-foreground mb-1">{stats?.avgRating || '0.0'}</p>
            <p className="text-xs text-muted-foreground">{t("rating")}</p>
          </Card>
        </div>
      </div>

      {/* Actions */}
      <div className="px-6 mt-6 space-y-3">
        {userRole?.role === 'parent' && (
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
          onClick={() => navigate('/my-listings')}
        >
          <Package className="w-5 h-5 mr-3" />
          {t("myListings")}
        </Button>

        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/favorites')}
        >
          <Heart className="w-5 h-5 mr-3" />
          {t("favorites")}
        </Button>

        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/offers')}
        >
          <FileText className="w-5 h-5 mr-3" />
          Tilbud
        </Button>

        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/messages')}
        >
          <MessageSquare className="w-5 h-5 mr-3" />
          Meldinger
        </Button>

        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base" 
          size="lg"
          onClick={() => navigate('/settings')}
        >
          <Settings className="w-5 h-5 mr-3" />
          Innstillinger
        </Button>

        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground" 
          size="lg"
          onClick={handleLogout}
        >
          <LogOut className="w-5 h-5 mr-3" />
          Logg ut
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
