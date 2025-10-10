import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Save } from 'lucide-react';

const PageManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPage, setSelectedPage] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    slug: '',
    title: { no: '', en: '' },
    content: { no: '', en: '' },
    meta_description: { no: '', en: '' },
    is_published: true,
  });

  const { data: pages, isLoading } = useQuery({
    queryKey: ['cms-pages-admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cms_pages' as any)
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (selectedPage) {
        const { error } = await supabase
          .from('cms_pages' as any)
          .update({
            ...data,
            updated_at: new Date().toISOString(),
          })
          .eq('id', selectedPage.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('cms_pages' as any).insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cms-pages-admin'] });
      toast({ title: selectedPage ? 'Side oppdatert' : 'Side opprettet' });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cms_pages' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cms-pages-admin'] });
      toast({ title: 'Side slettet' });
    },
  });

  const resetForm = () => {
    setSelectedPage(null);
    setFormData({
      slug: '',
      title: { no: '', en: '' },
      content: { no: '', en: '' },
      meta_description: { no: '', en: '' },
      is_published: true,
    });
  };

  const handleEdit = (page: any) => {
    setSelectedPage(page);
    setFormData({
      slug: page.slug,
      title: page.title || { no: '', en: '' },
      content: page.content || { no: '', en: '' },
      meta_description: page.meta_description || { no: '', en: '' },
      is_published: page.is_published,
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Sideadministrasjon</h2>
          <p className="text-muted-foreground">Administrer CMS-sider</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Ny side
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedPage ? 'Rediger side' : 'Opprett ny side'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Slug (URL-vennlig)</Label>
                <Input
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  placeholder="about-us"
                />
              </div>

              <Tabs defaultValue="no">
                <TabsList>
                  <TabsTrigger value="no">Norsk</TabsTrigger>
                  <TabsTrigger value="en">Engelsk</TabsTrigger>
                </TabsList>
                <TabsContent value="no" className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tittel (Norsk)</Label>
                    <Input
                      value={formData.title.no}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          title: { ...formData.title, no: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Innhold (Norsk)</Label>
                    <Textarea
                      value={formData.content.no}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          content: { ...formData.content, no: e.target.value },
                        })
                      }
                      rows={10}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Meta beskrivelse (Norsk)</Label>
                    <Textarea
                      value={formData.meta_description.no}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          meta_description: { ...formData.meta_description, no: e.target.value },
                        })
                      }
                      rows={2}
                    />
                  </div>
                </TabsContent>
                <TabsContent value="en" className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tittel (Engelsk)</Label>
                    <Input
                      value={formData.title.en}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          title: { ...formData.title, en: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Innhold (Engelsk)</Label>
                    <Textarea
                      value={formData.content.en}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          content: { ...formData.content, en: e.target.value },
                        })
                      }
                      rows={10}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Meta beskrivelse (Engelsk)</Label>
                    <Textarea
                      value={formData.meta_description.en}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          meta_description: { ...formData.meta_description, en: e.target.value },
                        })
                      }
                      rows={2}
                    />
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex items-center gap-2">
                <Switch
                  checked={formData.is_published}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_published: checked })
                  }
                />
                <Label>Publisert</Label>
              </div>

              <Button onClick={() => saveMutation.mutate(formData)} className="w-full">
                <Save className="h-4 w-4 mr-2" />
                {selectedPage ? 'Oppdater' : 'Opprett'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {pages?.map((page: any) => (
          <Card key={page.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>{page.title?.no || page.slug}</CardTitle>
                  <p className="text-sm text-muted-foreground">/{page.slug}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleEdit(page)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteMutation.mutate(page.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default PageManagement;
