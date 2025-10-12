import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Switch } from './ui/switch';
import { Trash2, Search, Edit } from 'lucide-react';
import { useSavedSearches } from '@/hooks/useSavedSearches';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';
import { useNavigate } from 'react-router-dom';

export const SavedSearchesList = () => {
  const { savedSearches, updateSavedSearch, deleteSavedSearch } = useSavedSearches();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleToggleNotifications = async (id: string, enabled: boolean) => {
    await updateSavedSearch.mutateAsync({
      id,
      updates: { notifications_enabled: enabled },
    });
  };

  const handleDelete = async () => {
    if (deleteId) {
      await deleteSavedSearch.mutateAsync(deleteId);
      setDeleteId(null);
    }
  };

  const handleRunSearch = (search: any) => {
    const params = new URLSearchParams();
    if (search.search_query) params.set('q', search.search_query);
    if (search.categories?.length) params.set('categories', search.categories.join(','));
    if (search.listing_types?.length) params.set('types', search.listing_types.join(','));
    if (search.max_distance) params.set('distance', search.max_distance.toString());
    if (search.min_price) params.set('minPrice', search.min_price.toString());
    if (search.max_price) params.set('maxPrice', search.max_price.toString());
    if (search.condition) params.set('condition', search.condition);
    if (search.sort_by) params.set('sort', search.sort_by);
    
    navigate(`/search?${params.toString()}`);
  };

  if (savedSearches.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            Du har ingen lagrede søk ennå.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {savedSearches.map((search) => (
        <Card key={search.id}>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <CardTitle className="text-lg">{search.search_name}</CardTitle>
                <CardDescription>
                  {search.search_query && (
                    <span>Søkeord: "{search.search_query}" • </span>
                  )}
                  {search.categories?.length > 0 && (
                    <span>Kategorier: {search.categories.join(', ')} • </span>
                  )}
                  {search.max_distance && (
                    <span>Maks {search.max_distance} km</span>
                  )}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRunSearch(search)}
                >
                  <Search className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteId(search.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                {search.listing_types?.map((type) => (
                  <Badge key={type} variant="secondary">
                    {type === 'swap' ? 'Bytte' : type === 'sell' ? 'Salg' : 'Gisbort'}
                  </Badge>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Varsler</span>
                <Switch
                  checked={search.notifications_enabled}
                  onCheckedChange={(checked) =>
                    handleToggleNotifications(search.id, checked)
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slett lagret søk?</AlertDialogTitle>
            <AlertDialogDescription>
              Dette vil permanent slette det lagrede søket. Denne handlingen kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Slett</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};
