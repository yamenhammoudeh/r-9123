import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import ToyCard from "@/components/ToyCard";
import { ArrowLeft, MapPin, Star, Users, UserPlus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useState } from "react";
import { FollowersListDialog } from "@/components/FollowersListDialog";
import { FollowingListDialog } from "@/components/FollowingListDialog";
import { VerifiedBadge } from "@/components/VerifiedBadge";

export default function PublicProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);

  const isOwnProfile = user?.id === userId;

  // Fetch user profile
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['public-profile', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!userId
  });

  // Check if current user follows this user
  const { data: isFollowing } = useQuery({
    queryKey: ['is-following', userId],
    queryFn: async () => {
      if (!user || isOwnProfile) return false;
      const { data } = await supabase
        .from('user_follows')
        .select('id')
        .eq('follower_id', user.id)
        .eq('following_id', userId!)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user && !!userId && !isOwnProfile
  });

  // Fetch followers count
  const { data: followersCount = 0 } = useQuery({
    queryKey: ['followers-count', userId],
    queryFn: async () => {
      const { count } = await supabase
        .from('user_follows')
        .select('*', { count: 'exact', head: true })
        .eq('following_id', userId!);
      return count || 0;
    },
    enabled: !!userId
  });

  // Fetch following count
  const { data: followingCount = 0 } = useQuery({
    queryKey: ['following-count', userId],
    queryFn: async () => {
      const { count } = await supabase
        .from('user_follows')
        .select('*', { count: 'exact', head: true })
        .eq('follower_id', userId!);
      return count || 0;
    },
    enabled: !!userId
  });

  // Fetch user's listings
  const { data: userListings = [] } = useQuery({
    queryKey: ['user-listings', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('user_id', userId!)
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!userId
  });

  // Fetch user's reviews
  const { data: reviews = [] } = useQuery({
    queryKey: ['user-reviews', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('reviews')
        .select('rating')
        .eq('reviewed_id', userId!);
      if (error) throw error;
      return data;
    },
    enabled: !!userId
  });

  const averageRating = reviews.length > 0
    ? reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length
    : 0;

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('user_follows')
        .insert({ follower_id: user!.id, following_id: userId! });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['is-following', userId] });
      queryClient.invalidateQueries({ queryKey: ['followers-count', userId] });
      toast({ title: "Følger nå bruker" });
    },
    onError: () => {
      toast({ title: "Kunne ikke følge bruker", variant: "destructive" });
    }
  });

  // Unfollow mutation
  const unfollowMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', user!.id)
        .eq('following_id', userId!);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['is-following', userId] });
      queryClient.invalidateQueries({ queryKey: ['followers-count', userId] });
      toast({ title: "Sluttet å følge bruker" });
    },
    onError: () => {
      toast({ title: "Kunne ikke slutte å følge", variant: "destructive" });
    }
  });

  if (profileLoading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <Skeleton className="w-full h-48" />
        <div className="container max-w-4xl mx-auto px-4">
          <Skeleton className="w-32 h-32 rounded-full -mt-16 mb-4" />
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-32 mb-4" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Bruker ikke funnet</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background border-b px-4 py-3 flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-semibold">{profile.full_name}</h1>
      </div>

      {/* Cover Image */}
      <div 
        className="w-full h-48 bg-gradient-to-r from-primary to-secondary"
        style={profile.cover_image_url ? {
          backgroundImage: `url(${profile.cover_image_url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : undefined}
      />

      <div className="container max-w-4xl mx-auto px-4">
        {/* Profile Info */}
        <div className="relative">
          <Avatar className="h-32 w-32 -mt-16 border-4 border-background">
            <AvatarImage src={profile.avatar_url || undefined} />
            <AvatarFallback className="text-3xl bg-primary text-primary-foreground">
              {profile.full_name?.[0]}
            </AvatarFallback>
          </Avatar>

          {!isOwnProfile && user && (
            <Button
              className="absolute right-0 -mt-8"
              variant={isFollowing ? "outline" : "default"}
              onClick={() => isFollowing ? unfollowMutation.mutate() : followMutation.mutate()}
              disabled={followMutation.isPending || unfollowMutation.isPending}
            >
              <UserPlus className="h-4 w-4 mr-2" />
              {isFollowing ? "Følger" : "Følg"}
            </Button>
          )}

          {isOwnProfile && (
            <Button
              className="absolute right-0 -mt-8"
              variant="outline"
              onClick={() => navigate('/profile')}
            >
              Rediger profil
            </Button>
          )}
        </div>

        <div className="mt-4 mb-6">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold">{profile.full_name}</h2>
            <VerifiedBadge verified={profile.phone_verified} size="lg" />
          </div>
          {profile.location && (
            <p className="text-muted-foreground flex items-center gap-1 mt-1">
              <MapPin className="h-4 w-4" />
              {profile.location}
            </p>
          )}
          {profile.bio && (
            <p className="mt-2 text-foreground">{profile.bio}</p>
          )}

          {/* Stats */}
          <div className="flex items-center gap-4 mt-4">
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
            {reviews.length > 0 && (
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-semibold">{averageRating.toFixed(1)}</span>
                <span className="text-muted-foreground">({reviews.length} vurderinger)</span>
              </div>
            )}
          </div>

          {profile.parent_approved && (
            <Badge className="mt-3" variant="secondary">
              Forelder godkjent
            </Badge>
          )}
        </div>

        {/* Listings */}
        <div>
          <h3 className="text-lg font-semibold mb-4">
            Leker ({userListings.length})
          </h3>
          {userListings.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {userListings.map((listing) => (
                <ToyCard 
                  key={listing.id} 
                  listing={listing}
                  onClick={() => navigate(`/listing/${listing.id}`)}
                />
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground">Ingen aktive leker ennå</p>
            </Card>
          )}
        </div>
      </div>

      <FollowersListDialog
        userId={userId!}
        open={showFollowers}
        onOpenChange={setShowFollowers}
      />
      <FollowingListDialog
        userId={userId!}
        open={showFollowing}
        onOpenChange={setShowFollowing}
      />
    </div>
  );
}
