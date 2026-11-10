import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Settings, Star, Package, Heart, Shield, Users, Coins, FileText, MessageSquare, LogOut, ArrowLeft, Camera, QrCode, Volume2, VolumeX, Bookmark } from "lucide-react";
import { useState, useEffect } from "react";
import { CoverImageSelector } from "@/components/CoverImageSelector";
import { FollowersListDialog } from "@/components/FollowersListDialog";
import { FollowingListDialog } from "@/components/FollowingListDialog";
import { AvatarSelector } from "@/components/AvatarSelector";
import { ProfileQRDialog } from "@/components/ProfileQRDialog";
import { isSoundMuted, setSoundMuted, playArcadeBackSound } from "@/lib/soundEffects";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SavedSearchesList } from "@/components/SavedSearchesList";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { useProductTour } from "@/hooks/useProductTour";
import { HelpCircle } from "lucide-react";
import { ProfileCompletionDialog } from "@/components/ProfileCompletionDialog";

const ProfilePage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [showAvatarSelector, setShowAvatarSelector] = useState(false);
  const [showCoverSelector, setShowCoverSelector] = useState(false);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);
  const [showQRDialog, setShowQRDialog] = useState(false);
  const [soundMuted, setSoundMutedState] = useState(isSoundMuted());
  const { resetTour, resetTourAsync } = useProductTour();
  const [showProfileCompletion, setShowProfileCompletion] = useState(false);

  const toggleSound = () => {
    const newMutedState = !soundMuted;
    setSoundMuted(newMutedState);
    setSoundMutedState(newMutedState);
    if (!newMutedState) {
      playArcadeBackSound();
    }
  };

  // Fetch user profile
  const { data: profile, refetch: refetchProfile } = useQuery({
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

  // Check if profile needs completion on first view
  useEffect(() => {
    if (profile && user) {
      const hasPrompted = localStorage.getItem(`profile_completion_prompted_${user.id}`);
      const needsCompletion = !profile.email || !profile.date_of_birth || !profile.location;
      
      if (!hasPrompted && needsCompletion) {
        setShowProfileCompletion(true);
        localStorage.setItem(`profile_completion_prompted_${user.id}`, 'true');
      }
    }
  }, [profile, user]);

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

  // Fetch followers count
  const { data: followersCount = 0 } = useQuery({
    queryKey: ['followers-count', user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('user_follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', user!.id);
      return count || 0;
    },
    enabled: !!user
  });

  // Fetch following count
  const { data: followingCount = 0 } = useQuery({
    queryKey: ['following-count', user?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('user_follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', user!.id);
      return count || 0;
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
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3 flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-semibold">{t("profile")}</h1>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSound}
            title={soundMuted ? "Slå på lyd" : "Slå av lyd"}
          >
            {soundMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowQRDialog(true)}
          >
            <QrCode className="h-5 w-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/settings")}
          >
            <Settings className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Cover Image */}
      <div className="relative">
        <div 
          className="w-full h-48 bg-gradient-to-r from-primary to-secondary cursor-pointer group"
          style={profile?.cover_image_url ? {
            backgroundImage: `url(${profile.cover_image_url})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          } : undefined}
          onClick={() => setShowCoverSelector(true)}
        >
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
            <Button
              variant="secondary"
              size="sm"
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Camera className="h-4 w-4 mr-2" />
              Endre omslagsbilde
            </Button>
          </div>
        </div>

        {/* Avatar */}
        <div className="absolute left-6 -bottom-16">
          <div className="relative group cursor-pointer" onClick={() => setShowAvatarSelector(true)}>
            <Avatar className="h-32 w-32 border-4 border-background">
              <AvatarImage src={profile?.avatar_url || undefined} />
              <AvatarFallback className="text-3xl bg-primary text-primary-foreground">
                {profile?.full_name?.[0] || user?.email?.[0] || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
              <Camera className="h-6 w-6 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </div>
        </div>
      </div>

      {/* Profile Info */}
      <div className="px-6 mt-20">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-2">
            <h2 className="text-2xl font-bold">{profile?.full_name || user?.email}</h2>
            <VerifiedBadge verified={profile?.phone_verified} size="lg" />
            <div className="flex items-center gap-1 bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full border border-yellow-300">
              <Coins className="h-4 w-4" />
              <span className="font-bold text-sm">{profile?.coins || 0}</span>
            </div>
          </div>
          <p className="text-muted-foreground">📍 {profile?.location || 'Norge'}</p>
        </div>

        {/* Follow Stats */}
        <div className="flex items-center gap-4 mb-4">
          <button
            className="flex items-center gap-2 hover:underline cursor-pointer"
            onClick={() => setShowFollowers(true)}
          >
            <Users className="h-4 w-4" />
            <span className="font-semibold">{followersCount}</span>
            <span className="text-muted-foreground">Følgere</span>
          </button>
          <button
            className="flex items-center gap-2 hover:underline cursor-pointer"
            onClick={() => setShowFollowing(true)}
          >
            <Users className="h-4 w-4" />
            <span className="font-semibold">{followingCount}</span>
            <span className="text-muted-foreground">Følger</span>
          </button>
        </div>

        {/* Rating Badge */}
        {stats && stats.avgRating !== '0.0' && (
          <div className="mb-4">
            <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-200">
              ⭐ {stats.avgRating} ({stats.reviews})
            </Badge>
          </div>
        )}

        {/* Parent Approved Badge */}
        {profile?.parent_email && (
          <div className="bg-green-50 border-2 border-green-200 rounded-xl p-3 flex items-center gap-2 mb-6">
            <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-green-900">Foreldre Godkjent ✓</p>
              <p className="text-xs text-green-700">Koblet til {profile.parent_email}</p>
            </div>
          </div>
        )}
      </div>

      {/* Stats Section */}
      <div className="px-6 -mt-4">
        <div className="grid grid-cols-3 gap-3">
          <Card 
            className="p-4 text-center border-none shadow-md cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => navigate('/my-listings')}
          >
            <Package className="w-5 h-5 mx-auto mb-2 text-primary" />
            <p className="text-2xl font-bold text-foreground mb-1">{stats?.listings || 0}</p>
            <p className="text-xs text-muted-foreground">{t("listings")}</p>
          </Card>
          <Card 
            className="p-4 text-center border-none shadow-md cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => navigate('/favorites')}
          >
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
          className="w-full justify-start h-14 text-base bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-300 hover:from-yellow-100 hover:to-amber-100" 
          size="lg"
          onClick={() => navigate('/buy-coins')}
        >
          <Coins className="w-5 h-5 mr-3 text-yellow-600" />
          Kjøp Bytte-Coins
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
          onClick={() => setShowFollowing(true)}
        >
          <Users className="w-5 h-5 mr-3" />
          Følger
        </Button>

        {/* Saved Searches Section */}
        <div className="mt-8">
          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="overview">Oversikt</TabsTrigger>
              <TabsTrigger value="searches">
                <Bookmark className="w-4 h-4 mr-2" />
                Mine søk
              </TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="mt-4">
              {/* Existing content remains visible */}
            </TabsContent>
            <TabsContent value="searches" className="mt-4">
              <SavedSearchesList />
            </TabsContent>
          </Tabs>
        </div>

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

        <div className="flex justify-center gap-4 text-xs text-muted-foreground py-1">
          <button onClick={() => navigate('/personvern')} className="underline">Personvern</button>
          <button onClick={() => navigate('/vilkar')} className="underline">Brukervilkår</button>
        </div>

        <Button 
          variant="outline" 
          className="w-full justify-start h-14 text-base bg-blue-50 border-blue-300 hover:bg-blue-100" 
          size="lg"
          onClick={async () => {
            // Force the tour to start on next page load and persist DB flag
            localStorage.setItem('forceProductTour', '1');
            try {
              await resetTourAsync();
            } catch (_) {}
            navigate('/');
          }}
        >
          <HelpCircle className="w-5 h-5 mr-3 text-blue-600" />
          📚 Se veiledningen på nytt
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

      <AvatarSelector open={showAvatarSelector} onOpenChange={setShowAvatarSelector} />
      <CoverImageSelector open={showCoverSelector} onOpenChange={setShowCoverSelector} />
      <FollowersListDialog userId={user?.id || ''} open={showFollowers} onOpenChange={setShowFollowers} />
      <FollowingListDialog userId={user?.id || ''} open={showFollowing} onOpenChange={setShowFollowing} />
      <ProfileQRDialog open={showQRDialog} onOpenChange={setShowQRDialog} userId={user?.id} />
      <ProfileCompletionDialog 
        open={showProfileCompletion} 
        onOpenChange={setShowProfileCompletion}
        userId={user?.id || ''}
        onComplete={() => refetchProfile()}
      />
    </div>
  );
};

export default ProfilePage;
