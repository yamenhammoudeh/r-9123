import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';

interface Currency {
  id: string;
  name: string;
  code: string;
  symbol: string | null;
  is_default: boolean;
  is_active: boolean;
  display_order: number;
}

const CurrencySettings = () => {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [deleteDialogCurrency, setDeleteDialogCurrency] = useState<Currency | null>(null);
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    symbol: '',
  });

  const { data: currencies, isLoading } = useQuery({
    queryKey: ['currencies-admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('currencies')
        .select('*')
        .order('display_order');
      
      if (error) throw error;
      return data as Currency[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (newCurrency: { name: string; code: string; symbol: string | null }) => {
      const maxOrder = Math.max(...(currencies?.map(c => c.display_order) || [0]));
      const { data, error } = await supabase
        .from('currencies')
        .insert({
          ...newCurrency,
          display_order: maxOrder + 1,
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currencies-admin'] });
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      toast.success('Valuta lagt til');
      setIsAddDialogOpen(false);
      setFormData({ name: '', code: '', symbol: '' });
    },
    onError: (error: any) => {
      toast.error('Kunne ikke legge til valuta: ' + error.message);
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Currency> }) => {
      const { data, error } = await supabase
        .from('currencies')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currencies-admin'] });
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      toast.success('Valuta oppdatert');
      setIsEditDialogOpen(false);
      setEditingCurrency(null);
    },
    onError: (error: any) => {
      toast.error('Kunne ikke oppdatere valuta: ' + error.message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('currencies')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currencies-admin'] });
      queryClient.invalidateQueries({ queryKey: ['currencies'] });
      toast.success('Valuta slettet');
      setDeleteDialogCurrency(null);
    },
    onError: (error: any) => {
      toast.error('Kunne ikke slette valuta: ' + error.message);
    },
  });

  const handleSetDefault = async (currency: Currency) => {
    if (currency.is_default) return;
    
    updateMutation.mutate({
      id: currency.id,
      updates: { is_default: true, is_active: true },
    });
  };

  const handleToggleActive = async (currency: Currency) => {
    if (currency.is_default && currency.is_active) {
      toast.error('Kan ikke deaktivere standardvaluta');
      return;
    }
    
    updateMutation.mutate({
      id: currency.id,
      updates: { is_active: !currency.is_active },
    });
  };

  const handleAdd = () => {
    if (!formData.name) {
      toast.error('Navn er påkrevd');
      return;
    }
    
    createMutation.mutate({
      name: formData.name,
      code: (formData.code ?? '').toUpperCase(),
      symbol: (formData.symbol ?? '').trim() === '' ? null : formData.symbol,
    });
  };

  const handleEdit = () => {
    if (!editingCurrency) return;
    
    updateMutation.mutate({
      id: editingCurrency.id,
        updates: {
          name: editingCurrency.name,
          code: (editingCurrency.code ?? '').toUpperCase(),
          symbol: (editingCurrency.symbol ?? '').trim() === '' ? null : editingCurrency.symbol,
        },
    });
  };

  const openEditDialog = (currency: Currency) => {
    setEditingCurrency(currency);
    setIsEditDialogOpen(true);
  };

  if (isLoading) {
    return <div>Laster...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Valutastyring</h2>
          <p className="text-muted-foreground">
            Administrer valutaer som brukes i systemet
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Legg til valuta
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Legg til ny valuta</DialogTitle>
              <DialogDescription>
                Opprett en ny valuta som brukere kan velge
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Navn *</Label>
                <Input
                  id="name"
                  placeholder="F.eks. Norske kroner"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="code">Kode *</Label>
                <Input
                  id="code"
                  placeholder="F.eks. NOK"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="symbol">Symbol (valgfritt)</Label>
                <Input
                  id="symbol"
                  placeholder="F.eks. kr"
                  value={formData.symbol}
                  onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Avbryt
              </Button>
              <Button onClick={handleAdd}>Legg til</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Navn</TableHead>
              <TableHead>Kode</TableHead>
              <TableHead>Symbol</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Standard</TableHead>
              <TableHead className="text-right">Handlinger</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {currencies?.map((currency) => (
              <TableRow key={currency.id}>
                <TableCell className="font-medium">{currency.name}</TableCell>
                <TableCell>{currency.code}</TableCell>
                <TableCell>{currency.symbol || '-'}</TableCell>
                <TableCell>
                  <Switch
                    checked={currency.is_active}
                    onCheckedChange={() => handleToggleActive(currency)}
                  />
                </TableCell>
                <TableCell>
                  <Button
                    variant={currency.is_default ? 'default' : 'ghost'}
                    size="icon"
                    onClick={() => handleSetDefault(currency)}
                    disabled={currency.is_default}
                  >
                    <Star className={`h-4 w-4 ${currency.is_default ? 'fill-current' : ''}`} />
                  </Button>
                </TableCell>
                <TableCell className="text-right space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(currency)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteDialogCurrency(currency)}
                    disabled={currency.is_default}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rediger valuta</DialogTitle>
            <DialogDescription>
              Oppdater valutainformasjon
            </DialogDescription>
          </DialogHeader>
          {editingCurrency && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Navn</Label>
                <Input
                  id="edit-name"
                  value={editingCurrency.name}
                  onChange={(e) =>
                    setEditingCurrency({ ...editingCurrency, name: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="edit-code">Kode</Label>
                <Input
                  id="edit-code"
                  value={editingCurrency.code}
                  onChange={(e) =>
                    setEditingCurrency({ ...editingCurrency, code: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="edit-symbol">Symbol</Label>
                <Input
                  id="edit-symbol"
                  value={editingCurrency.symbol || ''}
                  onChange={(e) =>
                    setEditingCurrency({ ...editingCurrency, symbol: e.target.value })
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Avbryt
            </Button>
            <Button onClick={handleEdit}>Lagre</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteDialogCurrency}
        onOpenChange={() => setDeleteDialogCurrency(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Er du sikker?</AlertDialogTitle>
            <AlertDialogDescription>
              Dette vil permanent slette valutaen "{deleteDialogCurrency?.name}". Denne handlingen
              kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteDialogCurrency && deleteMutation.mutate(deleteDialogCurrency.id)}
            >
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CurrencySettings;
