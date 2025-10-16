import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import PublicProfileDialog from "./PublicProfileDialog";

interface Like {
  user_id: string;
  profiles: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  };
}

interface LikesListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  likes: Like[];
  followerIds: string[];
}

export const LikesListDialog = ({ open, onOpenChange, likes, followerIds }: LikesListDialogProps) => {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  // Sort: followers first, then others
  const sortedLikes = [...likes].sort((a, b) => {
    const aIsFollower = followerIds.includes(a.user_id);
    const bIsFollower = followerIds.includes(b.user_id);
    if (aIsFollower && !bIsFollower) return -1;
    if (!aIsFollower && bIsFollower) return 1;
    return 0;
  });

  const handleUserClick = (userId: string) => {
    setSelectedUserId(userId);
    setProfileDialogOpen(true);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Liker</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[400px] pr-4">
            <div className="space-y-2">
              {sortedLikes.map((like) => {
                const isFollower = followerIds.includes(like.user_id);
                return (
                  <div
                    key={like.user_id}
                    onClick={() => handleUserClick(like.user_id)}
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={like.profiles.avatar_url || undefined} />
                      <AvatarFallback>
                        {like.profiles.full_name.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="font-medium text-sm">{like.profiles.full_name}</p>
                    </div>
                    {isFollower && (
                      <Badge variant="secondary" className="text-xs">
                        Følger
                      </Badge>
                    )}
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <PublicProfileDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
        userId={selectedUserId}
      />
    </>
  );
};
