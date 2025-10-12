import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Bookmark } from 'lucide-react';
import { SearchFilters } from '@/hooks/useSearchFilters';
import { useSavedSearches } from '@/hooks/useSavedSearches';

interface SaveSearchDialogProps {
  filters: SearchFilters;
  hasActiveFilters: boolean;
}

export const SaveSearchDialog = ({
  filters,
  hasActiveFilters,
}: SaveSearchDialogProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [notificationFrequency, setNotificationFrequency] = useState('daily');
  const { createSavedSearch } = useSavedSearches();

  const handleSave = async () => {
    if (!searchName.trim()) return;

    await createSavedSearch.mutateAsync({
      searchName,
      filters,
      notificationsEnabled,
      notificationFrequency,
    });

    setSearchName('');
    setNotificationsEnabled(false);
    setIsOpen(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className="gap-2"
          disabled={!hasActiveFilters}
        >
          <Bookmark className="h-4 w-4" />
          Lagre søk
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lagre søk</DialogTitle>
          <DialogDescription>
            Gi søket ditt et navn og velg om du vil motta varsler når nye leker matcher søket.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="search-name">Søkenavn</Label>
            <Input
              id="search-name"
              placeholder="F.eks. 'LEGO innen 10 km'"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Motta varsler</Label>
              <p className="text-sm text-muted-foreground">
                Få beskjed når nye leker matcher søket
              </p>
            </div>
            <Switch
              checked={notificationsEnabled}
              onCheckedChange={setNotificationsEnabled}
            />
          </div>

          {notificationsEnabled && (
            <div className="space-y-2">
              <Label>Varslingsfrekvens</Label>
              <Select
                value={notificationFrequency}
                onValueChange={setNotificationFrequency}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="instant">Umiddelbart</SelectItem>
                  <SelectItem value="daily">Daglig</SelectItem>
                  <SelectItem value="weekly">Ukentlig</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <Button
            onClick={handleSave}
            className="w-full"
            disabled={!searchName.trim() || createSavedSearch.isPending}
          >
            {createSavedSearch.isPending ? 'Lagrer...' : 'Lagre søk'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
