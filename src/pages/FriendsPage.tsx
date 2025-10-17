import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Loader2, Users, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { InviteFriendsDialog } from "@/components/InviteFriendsDialog";
import { ContactImportSettings } from "@/components/ContactImportSettings";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface FriendMatch {
  id: string;
  matched_user: {
    id: string;
    full_name: string;
    avatar_url: string | null;
  };
  match_type: string;
  created_at: string;
}

export default function FriendsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [matches, setMatches] = useState<FriendMatch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchMatches = async () => {
      const { data, error } = await supabase
        .from('friend_matches')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching matches:', error);
        setLoading(false);
        return;
      }

      // Fetch user profiles for matched users
      if (data && data.length > 0) {
        const matchedUserIds = data.map(m => m.matched_user_id);
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, avatar_url')
          .in('id', matchedUserIds);

        const enrichedMatches = data.map(match => ({
          ...match,
          matched_user: profiles?.find(p => p.id === match.matched_user_id) || {
            id: match.matched_user_id,
            full_name: 'Unknown',
            avatar_url: null
          }
        }));

        setMatches(enrichedMatches as any);
      }
      setLoading(false);
    };

    fetchMatches();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container max-w-4xl py-8 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(-1)}
            className="rounded-full"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Venner</h1>
            <p className="text-muted-foreground">
              Finn venner som også er på Lekebytte
            </p>
          </div>
        </div>
        <InviteFriendsDialog />
      </div>

      <Tabs defaultValue="matches">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="matches">Mine venner</TabsTrigger>
          <TabsTrigger value="import">Importer</TabsTrigger>
        </TabsList>

        <TabsContent value="matches" className="space-y-4">
          {matches.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Users className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-center">
                  Ingen venner funnet ennå.
                  <br />
                  Importer kontakter for å finne venner!
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4">
              {matches.map((match) => (
                <Card key={match.id}>
                  <CardHeader className="flex flex-row items-center gap-4">
                    <Avatar>
                      <AvatarImage src={match.matched_user.avatar_url || undefined} />
                      <AvatarFallback>
                        {match.matched_user.full_name[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <CardTitle>{match.matched_user.full_name}</CardTitle>
                      <CardDescription>
                        Matchet via {match.match_type}
                      </CardDescription>
                    </div>
                    <Button variant="outline" asChild>
                      <a href={`/profile/${match.matched_user.id}`}>
                        Se profil
                      </a>
                    </Button>
                  </CardHeader>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="import">
          <ContactImportSettings />
        </TabsContent>
      </Tabs>
    </div>
  );
}
