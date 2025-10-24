import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Plus, Pencil, Trash2, FolderTree } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  emoji: string | null;
  parent_id: string | null;
  display_order: number;
}

const CategoryManagement = () => {
  const queryClient = useQueryClient();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    emoji: '',
    parent_id: '',
    display_order: 0
  });

  // Fetch all categories
  const { data: categories = [], isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order');
      
      if (error) throw error;
      return data as Category[];
    }
  });

  // Create category mutation
  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const { error } = await supabase
        .from('categories')
        .insert({
          name: data.name,
          emoji: data.emoji || null,
          parent_id: data.parent_id || null,
          display_order: data.display_order
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Kategori opprettet!');
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: () => {
      toast.error('Kunne ikke opprette kategori');
    }
  });

  // Update category mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const { error } = await supabase
        .from('categories')
        .update({
          name: data.name,
          emoji: data.emoji || null,
          parent_id: data.parent_id || null,
          display_order: data.display_order
        })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Kategori oppdatert!');
      setIsEditDialogOpen(false);
      setEditingCategory(null);
      resetForm();
    },
    onError: () => {
      toast.error('Kunne ikke oppdatere kategori');
    }
  });

  // Delete category mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success('Kategori slettet!');
    },
    onError: () => {
      toast.error('Kunne ikke slette kategori');
    }
  });

  const resetForm = () => {
    setFormData({
      name: '',
      emoji: '',
      parent_id: '',
      display_order: 0
    });
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      emoji: category.emoji || '',
      parent_id: category.parent_id || '',
      display_order: category.display_order
    });
    setIsEditDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Er du sikker på at du vil slette denne kategorien?')) {
      deleteMutation.mutate(id);
    }
  };

  const parentCategories = categories.filter(c => !c.parent_id);
  
  const getCategoryHierarchy = (category: Category): string => {
    if (!category.parent_id) return category.name;
    const parent = categories.find(c => c.id === category.parent_id);
    return parent ? `${parent.name} → ${category.name}` : category.name;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Kategoriehåndtering</h1>
          <p className="text-muted-foreground">Administrer produktkategorier og underkategorier</p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Ny kategori
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Opprett ny kategori</DialogTitle>
              <DialogDescription>Legg til en ny produktkategori</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Navn</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="F.eks. Leker"
                />
              </div>
              <div>
                <Label>Emoji</Label>
                <Input
                  value={formData.emoji}
                  onChange={(e) => setFormData({ ...formData, emoji: e.target.value })}
                  placeholder="🧸"
                  maxLength={2}
                />
              </div>
              <div>
                <Label>Overordnet kategori (valgfritt)</Label>
                <Select value={formData.parent_id || "none"} onValueChange={(value) => setFormData({ ...formData, parent_id: value === "none" ? "" : value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Velg overordnet kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Ingen (hovedkategori)</SelectItem>
                    {parentCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.emoji} {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Visningsrekkefølge</Label>
                <Input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                />
              </div>
              <Button 
                onClick={() => createMutation.mutate(formData)} 
                disabled={!formData.name || createMutation.isPending}
                className="w-full"
              >
                {createMutation.isPending ? 'Oppretter...' : 'Opprett kategori'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          <p>Laster kategorier...</p>
        ) : categories.length === 0 ? (
          <p>Ingen kategorier funnet</p>
        ) : (
          categories.map((category) => (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <span className="text-2xl">{category.emoji}</span>
                  {category.name}
                </CardTitle>
                <CardDescription className="flex items-center gap-1 text-xs">
                  {category.parent_id && (
                    <>
                      <FolderTree className="w-3 h-3" />
                      {getCategoryHierarchy(category)}
                    </>
                  )}
                  {!category.parent_id && 'Hovedkategori'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEdit(category)}
                    className="flex-1"
                  >
                    <Pencil className="w-3 h-3 mr-1" />
                    Rediger
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(category.id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rediger kategori</DialogTitle>
            <DialogDescription>Oppdater kategoriinformasjon</DialogDescription>
          </DialogHeader>
          {editingCategory && (
            <div className="space-y-4">
              <div>
                <Label>Navn</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="F.eks. Leker"
                />
              </div>
              <div>
                <Label>Emoji</Label>
                <Input
                  value={formData.emoji}
                  onChange={(e) => setFormData({ ...formData, emoji: e.target.value })}
                  placeholder="🧸"
                  maxLength={2}
                />
              </div>
              <div>
                <Label>Overordnet kategori (valgfritt)</Label>
                <Select value={formData.parent_id || "none"} onValueChange={(value) => setFormData({ ...formData, parent_id: value === "none" ? "" : value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Velg overordnet kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Ingen (hovedkategori)</SelectItem>
                    {parentCategories.filter(c => c.id !== editingCategory.id).map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.emoji} {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Visningsrekkefølge</Label>
                <Input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                />
              </div>
              <Button 
                onClick={() => updateMutation.mutate({ id: editingCategory.id, data: formData })} 
                disabled={!formData.name || updateMutation.isPending}
                className="w-full"
              >
                {updateMutation.isPending ? 'Oppdaterer...' : 'Oppdater kategori'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CategoryManagement;
