import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Save, Languages } from 'lucide-react';

const LanguageManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedKey, setSelectedKey] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    key_name: '',
    translations: { no: '', en: '' },
    category: 'general',
  });

  const { data: translationKeys } = useQuery({
    queryKey: ['translation-keys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('translation_keys' as any)
        .select('*')
        .order('category', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (selectedKey) {
        const { error } = await supabase
          .from('translation_keys' as any)
          .update({
            ...data,
            updated_at: new Date().toISOString(),
          })
          .eq('id', selectedKey.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('translation_keys' as any).insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['translation-keys'] });
      toast({ title: selectedKey ? 'Oversettelse oppdatert' : 'Oversettelse lagt til' });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const resetForm = () => {
    setSelectedKey(null);
    setFormData({
      key_name: '',
      translations: { no: '', en: '' },
      category: 'general',
    });
  };

  const handleEdit = (key: any) => {
    setSelectedKey(key);
    setFormData({
      key_name: key.key_name,
      translations: key.translations || { no: '', en: '' },
      category: key.category,
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Languages className="h-7 w-7" />
            Språkadministrasjon
          </h2>
          <p className="text-muted-foreground">Administrer oversettelser</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Ny oversettelse
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {selectedKey ? 'Rediger oversettelse' : 'Ny oversettelse'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nøkkel (f.eks. nav.home)</Label>
                <Input
                  value={formData.key_name}
                  onChange={(e) => setFormData({ ...formData, key_name: e.target.value })}
                  disabled={!!selectedKey}
                />
              </div>
              <div className="space-y-2">
                <Label>Kategori</Label>
                <Input
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Norsk</Label>
                  <Input
                    value={formData.translations.no}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        translations: { ...formData.translations, no: e.target.value },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Engelsk</Label>
                  <Input
                    value={formData.translations.en}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        translations: { ...formData.translations, en: e.target.value },
                      })
                    }
                  />
                </div>
              </div>
              <Button onClick={() => saveMutation.mutate(formData)} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                {selectedKey ? 'Oppdater' : 'Opprett'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Oversettelser</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nøkkel</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Norsk</TableHead>
                <TableHead>Engelsk</TableHead>
                <TableHead>Handlinger</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {translationKeys?.map((key: any) => (
                <TableRow key={key.id}>
                  <TableCell className="font-mono text-sm">{key.key_name}</TableCell>
                  <TableCell>{key.category}</TableCell>
                  <TableCell>{key.translations?.no}</TableCell>
                  <TableCell>{key.translations?.en}</TableCell>
                  <TableCell>
                    <Button size="sm" variant="outline" onClick={() => handleEdit(key)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

export default LanguageManagement;
