import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

interface FollowingListDialogProps {
  userId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FollowingListDialog({ userId, open, onOpenChange }: FollowingListDialogProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: following = [], isLoading } = useQuery({
    queryKey: ['following-list', userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', userId);
      
      if (error) throw error;
      
      if (!data || data.length === 0) return [];
      
      // Fetch profiles for followed users
      const followingIds = data.map(f => f.following_id);
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .in('id', followingIds);
      
      if (profilesError) throw profilesError;
      
      return data.map(follow => ({
        following_id: follow.following_id,
        profile: profiles?.find(p => p.id === follow.following_id)
      }));
    },
    enabled: open && !!userId
  });

  const { data: currentUserFollowing = [] } = useQuery({
    queryKey: ['current-user-following'],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from('user_follows')
        .select('following_id')
        .eq('follower_id', user.id);
      
      if (error) throw error;
      return data.map(f => f.following_id);
    },
    enabled: !!user && open
  });

  const followMutation = useMutation({
    mutationFn: async (targetUserId: string) => {
      const { error } = await supabase
        .from('user_follows')
        .insert({ follower_id: user!.id, following_id: targetUserId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-user-following'] });
      queryClient.invalidateQueries({ queryKey: ['is-following'] });
      toast({ title: "Følger nå bruker" });
    }
  });

  const unfollowMutation = useMutation({
    mutationFn: async (targetUserId: string) => {
      const { error } = await supabase
        .from('user_follows')
        .delete()
        .eq('follower_id', user!.id)
        .eq('following_id', targetUserId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-user-following'] });
      queryClient.invalidateQueries({ queryKey: ['is-following'] });
      queryClient.invalidateQueries({ queryKey: ['following-list', userId] });
      toast({ title: "Sluttet å følge bruker" });
    }
  });

  const handleProfileClick = (profileUserId: string) => {
    onOpenChange(false);
    navigate(`/user/${profileUserId}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Følger</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="h-4 w-32" />
              </div>
            ))}
          </div>
        ) : following.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">Følger ingen ennå</p>
        ) : (
          <div className="space-y-3">
            {following.map((item) => {
              const profile = item.profile;
              const isFollowing = currentUserFollowing.includes(item.following_id);
              const isOwnProfile = user?.id === item.following_id;

              if (!profile) return null;

              return (
                <div key={item.following_id} className="flex items-center gap-3">
                  <Avatar 
                    className="h-12 w-12 cursor-pointer"
                    onClick={() => handleProfileClick(item.following_id)}
                  >
                    <AvatarImage src={profile?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {profile?.full_name?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div 
                    className="flex-1 cursor-pointer"
                    onClick={() => handleProfileClick(item.following_id)}
                  >
                    <p className="font-medium">{profile?.full_name}</p>
                    {profile?.location && (
                      <p className="text-sm text-muted-foreground">{profile.location}</p>
                    )}
                  </div>
                  {!isOwnProfile && user && (
                    <Button
                      size="sm"
                      variant={isFollowing ? "outline" : "default"}
                      onClick={() => 
                        isFollowing 
                          ? unfollowMutation.mutate(item.following_id)
                          : followMutation.mutate(item.following_id)
                      }
                      disabled={followMutation.isPending || unfollowMutation.isPending}
                    >
                      {isFollowing ? "Følger" : "Følg"}
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
