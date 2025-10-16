import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useFavoriteFolders } from '@/hooks/useFavoriteFolders';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { FolderPlus, Loader2 } from 'lucide-react';

interface SaveToFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listingId: string;
}

export const SaveToFolderDialog = ({ open, onOpenChange, listingId }: SaveToFolderDialogProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { folders, createFolder } = useFavoriteFolders();
  const [selectedFolderId, setSelectedFolderId] = useState<string>('none');
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!user) return;

    setIsSaving(true);
    try {
      let folderId: string | null = null;

      if (selectedFolderId === 'new') {
        if (!newFolderName.trim()) {
          toast({
            title: 'Feil',
            description: 'Mappenavn kan ikke være tomt.',
            variant: 'destructive',
          });
          setIsSaving(false);
          return;
        }

        const result = await createFolder.mutateAsync(newFolderName);
        folderId = result.id;
      } else if (selectedFolderId !== 'none') {
        folderId = selectedFolderId;
      }

      // Check if already favorited
      const { data: existingFavorite } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('listing_id', listingId)
        .maybeSingle();

      if (existingFavorite) {
        // Update existing favorite
        const { error } = await supabase
          .from('favorites')
          .update({ folder_id: folderId })
          .eq('id', existingFavorite.id);

        if (error) throw error;
      } else {
        // Create new favorite
        const { error } = await supabase
          .from('favorites')
          .insert({
            user_id: user.id,
            listing_id: listingId,
            folder_id: folderId,
          });

        if (error) throw error;
      }

      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast({
        title: 'Lagret',
        description: folderId 
          ? 'Leken er lagret i mappen.' 
          : 'Leken er lagret i favoritter.',
      });
      onOpenChange(false);
      setSelectedFolderId('none');
      setNewFolderName('');
    } catch (error) {
      console.error('Error saving to folder:', error);
      toast({
        title: 'Feil',
        description: 'Kunne ikke lagre leken.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Lagre i mappe</DialogTitle>
          <DialogDescription>
            Velg en mappe eller opprett en ny for å organisere favorittene dine.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <RadioGroup value={selectedFolderId} onValueChange={setSelectedFolderId}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="none" id="none" />
              <Label htmlFor="none">Ingen mappe</Label>
            </div>

            {folders.map((folder) => (
              <div key={folder.id} className="flex items-center space-x-2">
                <RadioGroupItem value={folder.id} id={folder.id} />
                <Label htmlFor={folder.id}>{folder.name}</Label>
              </div>
            ))}

            <div className="flex items-center space-x-2">
              <RadioGroupItem value="new" id="new" />
              <Label htmlFor="new">Opprett ny mappe</Label>
            </div>
          </RadioGroup>

          {selectedFolderId === 'new' && (
            <div className="space-y-2">
              <Label htmlFor="folder-name">Mappenavn</Label>
              <Input
                id="folder-name"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="F.eks. Lego, Biler, etc."
              />
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Avbryt
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Lagrer...
              </>
            ) : (
              'Lagre'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
