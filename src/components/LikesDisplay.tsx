import { useState } from "react";
import PublicProfileDialog from "./PublicProfileDialog";
import { LikesListDialog } from "./LikesListDialog";

interface Like {
  user_id: string;
  profiles: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  };
}

interface LikesDisplayProps {
  likes: Like[];
  followerIds: string[];
  totalLikes: number;
}

export const LikesDisplay = ({ likes, followerIds, totalLikes }: LikesDisplayProps) => {
  const [likesDialogOpen, setLikesDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  if (totalLikes === 0) return null;

  // Get followers who liked
  const followerLikes = likes.filter(like => followerIds.includes(like.user_id));
  const otherLikesCount = totalLikes - followerLikes.length;

  const handleNameClick = (e: React.MouseEvent, userId: string) => {
    e.stopPropagation();
    setSelectedUserId(userId);
    setProfileDialogOpen(true);
  };

  const handleTextClick = () => {
    setLikesDialogOpen(true);
  };

  const renderLikesText = () => {
    if (followerLikes.length === 0) {
      // No followers liked, just show count
      return (
        <span className="text-sm text-muted-foreground">
          {totalLikes} {totalLikes === 1 ? 'liker' : 'liker'}
        </span>
      );
    }

    if (followerLikes.length === 1) {
      if (otherLikesCount === 0) {
        // Only 1 follower, no others
        return (
          <span className="text-sm text-muted-foreground">
            <button
              onClick={(e) => handleNameClick(e, followerLikes[0].user_id)}
              className="font-semibold text-foreground hover:opacity-80"
            >
              {followerLikes[0].profiles.full_name}
            </button>
            {' liker dette'}
          </span>
        );
      } else {
        // 1 follower + others
        return (
          <span className="text-sm text-muted-foreground">
            <button
              onClick={(e) => handleNameClick(e, followerLikes[0].user_id)}
              className="font-semibold text-foreground hover:opacity-80"
            >
              {followerLikes[0].profiles.full_name}
            </button>
            {` og ${otherLikesCount} ${otherLikesCount === 1 ? 'annen' : 'andre'} liker dette`}
          </span>
        );
      }
    }

    if (followerLikes.length === 2) {
      if (otherLikesCount === 0) {
        // 2 followers, no others
        return (
          <span className="text-sm text-muted-foreground">
            <button
              onClick={(e) => handleNameClick(e, followerLikes[0].user_id)}
              className="font-semibold text-foreground hover:opacity-80"
            >
              {followerLikes[0].profiles.full_name}
            </button>
            {' og '}
            <button
              onClick={(e) => handleNameClick(e, followerLikes[1].user_id)}
              className="font-semibold text-foreground hover:opacity-80"
            >
              {followerLikes[1].profiles.full_name}
            </button>
            {' liker dette'}
          </span>
        );
      } else {
        // 2 followers + others
        return (
          <span className="text-sm text-muted-foreground">
            <button
              onClick={(e) => handleNameClick(e, followerLikes[0].user_id)}
              className="font-semibold text-foreground hover:opacity-80"
            >
              {followerLikes[0].profiles.full_name}
            </button>
            {', '}
            <button
              onClick={(e) => handleNameClick(e, followerLikes[1].user_id)}
              className="font-semibold text-foreground hover:opacity-80"
            >
              {followerLikes[1].profiles.full_name}
            </button>
            {` og ${otherLikesCount} ${otherLikesCount === 1 ? 'annen' : 'andre'} liker dette`}
          </span>
        );
      }
    }

    // 3+ followers
    if (otherLikesCount === 0 && followerLikes.length === totalLikes) {
      // All likes are from followers
      return (
        <span className="text-sm text-muted-foreground">
          <button
            onClick={(e) => handleNameClick(e, followerLikes[0].user_id)}
            className="font-semibold text-foreground hover:opacity-80"
          >
            {followerLikes[0].profiles.full_name}
          </button>
          {', '}
          <button
            onClick={(e) => handleNameClick(e, followerLikes[1].user_id)}
            className="font-semibold text-foreground hover:opacity-80"
          >
            {followerLikes[1].profiles.full_name}
          </button>
          {` og ${followerLikes.length - 2} ${followerLikes.length - 2 === 1 ? 'annen' : 'andre'} liker dette`}
        </span>
      );
    } else {
      // 3+ followers + possibly others
      const remainingCount = totalLikes - 2;
      return (
        <span className="text-sm text-muted-foreground">
          <button
            onClick={(e) => handleNameClick(e, followerLikes[0].user_id)}
            className="font-semibold text-foreground hover:opacity-80"
          >
            {followerLikes[0].profiles.full_name}
          </button>
          {', '}
          <button
            onClick={(e) => handleNameClick(e, followerLikes[1].user_id)}
            className="font-semibold text-foreground hover:opacity-80"
          >
            {followerLikes[1].profiles.full_name}
          </button>
          {` og ${remainingCount} ${remainingCount === 1 ? 'annen' : 'andre'} liker dette`}
        </span>
      );
    }
  };

  return (
    <>
      <div
        onClick={handleTextClick}
        className="cursor-pointer hover:opacity-80 transition-opacity"
      >
        {renderLikesText()}
      </div>

      <LikesListDialog
        open={likesDialogOpen}
        onOpenChange={setLikesDialogOpen}
        likes={likes}
        followerIds={followerIds}
      />

      <PublicProfileDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
        userId={selectedUserId}
      />
    </>
  );
};
