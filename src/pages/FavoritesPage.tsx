import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Heart, Trash2, Folder, Plus, Pencil, MoreVertical, FolderOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFavoriteFolders } from "@/hooks/useFavoriteFolders";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";

const FavoritesPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { folders, createFolder, updateFolder, deleteFolder } = useFavoriteFolders();
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [showNewFolderDialog, setShowNewFolderDialog] = useState(false);
  const [showEditFolderDialog, setShowEditFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [editingFolder, setEditingFolder] = useState<{ id: string; name: string } | null>(null);

  const { data: favorites, isLoading } = useQuery({
    queryKey: ['favorites', user?.id, selectedFolder],
    queryFn: async () => {
      let query = supabase
        .from('favorites')
        .select(`
          *,
          listings (
            *,
            profiles:user_id (
              full_name,
              location
            )
          )
        `)
        .eq('user_id', user!.id);

      if (selectedFolder === 'unfiled') {
        query = query.is('folder_id', null);
      } else if (selectedFolder) {
        query = query.eq('folder_id', selectedFolder);
      }

      query = query.order('created_at', { ascending: false });

      const { data, error } = await query;

      if (error) throw error;
      return data;
    },
    enabled: !!user
  });

  const removeFavoriteMutation = useMutation({
    mutationFn: async (favoriteId: string) => {
      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('id', favoriteId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast({
        title: "Fjernet",
        description: "Annonsen er fjernet fra favoritter"
      });
    }
  });

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    await createFolder.mutateAsync(newFolderName);
    setNewFolderName("");
    setShowNewFolderDialog(false);
  };

  const handleEditFolder = async () => {
    if (!editingFolder || !editingFolder.name.trim()) return;
    await updateFolder.mutateAsync({ id: editingFolder.id, name: editingFolder.name });
    setEditingFolder(null);
    setShowEditFolderDialog(false);
  };

  const handleDeleteFolder = async (folderId: string) => {
    if (confirm("Er du sikker på at du vil slette denne mappen? Favorittene vil ikke slettes, men vil bli flyttet til 'Alle favoritter'.")) {
      await deleteFolder.mutateAsync(folderId);
      if (selectedFolder === folderId) {
        setSelectedFolder(null);
      }
    }
  };

  const renderFavorites = () => {
    if (isLoading) {
      return (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="animate-pulse">
              <Card>
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <div className="w-24 h-24 bg-muted rounded"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-2/3"></div>
                      <div className="h-3 bg-muted rounded w-1/2"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </div>
      );
    }

    if (favorites && favorites.length > 0) {
      return (
        <div className="space-y-4">
          {favorites.map((fav: any) => {
            const listing = fav.listings;
            if (!listing) return null;

            return (
              <Card key={fav.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {listing.images && listing.images[0] && (
                      <img
                        src={listing.images[0]}
                        alt={listing.title}
                        className="w-24 h-24 object-cover rounded cursor-pointer"
                        onClick={() => navigate(`/listing/${listing.id}`)}
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 
                        className="font-semibold mb-1 cursor-pointer hover:text-primary"
                        onClick={() => navigate(`/listing/${listing.id}`)}
                      >
                        {listing.title}
                      </h3>
                      <div className="flex gap-2 mb-2 flex-wrap">
                        <Badge variant="outline">
                          {listing.listing_type === 'swap' ? 'Bytte' : 
                           listing.listing_type === 'sell' ? 'Selges' : 'Gis bort'}
                        </Badge>
                        {listing.price && (
                          <Badge variant="secondary">{listing.price} kr</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">
                        {listing.profiles?.location || 'Ukjent lokasjon'}
                      </p>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeFavoriteMutation.mutate(fav.id)}
                        disabled={removeFavoriteMutation.isPending}
                      >
                        <Trash2 className="h-4 w-4 mr-1" />
                        Fjern
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      );
    }

    return (
      <div className="text-center py-12">
        <Heart className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold mb-2">
          {selectedFolder ? 'Ingen favoritter i denne mappen' : 'Ingen favoritter ennå'}
        </h3>
        <p className="text-muted-foreground mb-4">
          Begynn å legge til leker du liker ved å trykke på hjertet
        </p>
        <Button onClick={() => navigate("/search")}>
          Utforsk leker
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center justify-between py-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-xl font-semibold">Favoritter</h1>
          </div>
          <Button 
            size="icon" 
            variant="ghost"
            onClick={() => setShowNewFolderDialog(true)}
            className="shrink-0"
          >
            <Plus className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="container py-4">
        {/* Horizontal Scrollable Chips */}
        <ScrollArea className="w-full whitespace-nowrap pb-4">
          <div className="flex gap-2 px-1">
            {/* All Favorites Chip */}
            <button
              onClick={() => setSelectedFolder(null)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all shrink-0 ${
                selectedFolder === null
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              }`}
            >
              <Heart className="h-4 w-4" />
              Alle
            </button>

            {/* Unfiled Chip */}
            <button
              onClick={() => setSelectedFolder('unfiled')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all shrink-0 ${
                selectedFolder === 'unfiled'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted'
              }`}
            >
              <FolderOpen className="h-4 w-4" />
              Uten mappe
            </button>

            {/* Folder Chips */}
            {folders.map((folder) => (
              <div key={folder.id} className="relative inline-flex shrink-0">
                <button
                  onClick={() => setSelectedFolder(folder.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all pr-10 ${
                    selectedFolder === folder.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Folder className="h-4 w-4" />
                  {folder.name}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      className={`absolute right-1 top-1/2 -translate-y-1/2 h-6 w-6 ${
                        selectedFolder === folder.id
                          ? 'text-primary-foreground hover:bg-primary-foreground/20'
                          : 'text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      <MoreVertical className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={() => {
                        setEditingFolder({ id: folder.id, name: folder.name });
                        setShowEditFolderDialog(true);
                      }}
                    >
                      <Pencil className="h-4 w-4 mr-2" />
                      Rediger
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => handleDeleteFolder(folder.id)}
                      className="text-destructive"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Slett
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Favorites Content */}
        <div className="mt-4">
          {renderFavorites()}
        </div>

        {/* New Folder Dialog */}
        <Dialog open={showNewFolderDialog} onOpenChange={setShowNewFolderDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Opprett ny mappe</DialogTitle>
              <DialogDescription>
                Gi mappen et navn for å organisere favorittene dine.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Mappenavn</Label>
                <Input
                  id="name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="F.eks. Lego, Biler, etc."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewFolderDialog(false)}>
                Avbryt
              </Button>
              <Button onClick={handleCreateFolder}>Opprett</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Folder Dialog */}
        <Dialog open={showEditFolderDialog} onOpenChange={setShowEditFolderDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Rediger mappe</DialogTitle>
              <DialogDescription>
                Endre mappenavn.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Mappenavn</Label>
                <Input
                  id="edit-name"
                  value={editingFolder?.name || ""}
                  onChange={(e) => setEditingFolder(prev => prev ? { ...prev, name: e.target.value } : null)}
                  placeholder="F.eks. Lego, Biler, etc."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowEditFolderDialog(false)}>
                Avbryt
              </Button>
              <Button onClick={handleEditFolder}>Lagre</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default FavoritesPage;
