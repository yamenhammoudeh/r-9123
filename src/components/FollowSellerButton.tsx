import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellRing, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { say } from "@/lib/speech";
import { cn } from "@/lib/utils";

/**
 * Follow a seller. The database already notifies followers when that seller
 * posts a new toy (trigger notify_followers_on_new_listing on listings).
 */
export function FollowSellerButton({ sellerId, name, className }: { sellerId: string; name: string; className?: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [following, setFollowing] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || user.id === sellerId) return;
    let alive = true;
    supabase.from("user_follows").select("id").eq("follower_id", user.id).eq("following_id", sellerId).maybeSingle()
      .then(({ data }) => { if (alive) setFollowing(!!data); });
    return () => { alive = false; };
  }, [user?.id, sellerId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (user?.id === sellerId) return null;

  const toggle = async () => {
    if (!user) return navigate("/auth");
    setBusy(true);
    const { error } = following
      ? await supabase.from("user_follows").delete().eq("follower_id", user.id).eq("following_id", sellerId)
      : await supabase.from("user_follows").insert({ follower_id: user.id, following_id: sellerId });
    setBusy(false);
    if (error) return toast({ title: "Det gikk ikke", description: error.message, variant: "destructive" });
    const now = !following;
    setFollowing(now);
    toast({ title: now ? `Du følger ${name}` : `Du følger ikke ${name} lenger`, description: now ? "Du får beskjed når det kommer nye leker." : undefined });
    if (now) say(`Nå følger du ${name}. Du får beskjed når det kommer nye leker.`);
  };

  return (
    <div className={cn("flex items-center gap-3 rounded-[14px] bg-muted/60 px-4 py-3", className)}>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">{following ? `Du følger ${name}` : `Følg ${name}`}</span>
        <span className="block text-xs text-muted-foreground">Få beskjed når {name} legger ut nye leker</span>
      </span>
      <button
        type="button"
        onClick={toggle}
        disabled={busy || following === null && !!user}
        aria-pressed={!!following}
        className={cn(
          "flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] px-4 text-sm font-extrabold transition-colors active:scale-95 disabled:opacity-60",
          following ? "bg-background text-foreground ring-1 ring-border" : "bg-primary text-primary-foreground",
        )}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : following ? <BellRing className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
        {following ? "Følger" : "Følg"}
      </button>
    </div>
  );
}
