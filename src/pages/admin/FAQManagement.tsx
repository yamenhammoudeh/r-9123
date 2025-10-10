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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Save, GripVertical } from 'lucide-react';

const FAQManagement = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFAQ, setSelectedFAQ] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    question: { no: '', en: '' },
    answer: { no: '', en: '' },
    category: 'general',
    display_order: 0,
    is_published: true,
  });

  const { data: faqs, isLoading } = useQuery({
    queryKey: ['faq-admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('faq_items' as any)
        .select('*')
        .order('display_order', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (selectedFAQ) {
        const { error } = await supabase
          .from('faq_items' as any)
          .update(data)
          .eq('id', selectedFAQ.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('faq_items' as any).insert(data);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faq-admin'] });
      toast({ title: selectedFAQ ? 'FAQ oppdatert' : 'FAQ opprettet' });
      setIsDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('faq_items' as any).delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['faq-admin'] });
      toast({ title: 'FAQ slettet' });
    },
  });

  const resetForm = () => {
    setSelectedFAQ(null);
    setFormData({
      question: { no: '', en: '' },
      answer: { no: '', en: '' },
      category: 'general',
      display_order: faqs?.length || 0,
      is_published: true,
    });
  };

  const handleEdit = (faq: any) => {
    setSelectedFAQ(faq);
    setFormData({
      question: faq.question || { no: '', en: '' },
      answer: faq.answer || { no: '', en: '' },
      category: faq.category || 'general',
      display_order: faq.display_order || 0,
      is_published: faq.is_published,
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">FAQ Administrasjon</h2>
          <p className="text-muted-foreground">Administrer ofte stilte spørsmål</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={resetForm}>
              <Plus className="h-4 w-4 mr-2" />
              Nytt spørsmål
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {selectedFAQ ? 'Rediger FAQ' : 'Opprett nytt FAQ'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Kategori</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">Generelt</SelectItem>
                      <SelectItem value="account">Konto</SelectItem>
                      <SelectItem value="listing">Annonser</SelectItem>
                      <SelectItem value="payment">Betaling</SelectItem>
                      <SelectItem value="safety">Sikkerhet</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Visningsrekkefølge</Label>
                  <Input
                    type="number"
                    value={formData.display_order}
                    onChange={(e) =>
                      setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })
                    }
                  />
                </div>
              </div>

              <Tabs defaultValue="no">
                <TabsList>
                  <TabsTrigger value="no">Norsk</TabsTrigger>
                  <TabsTrigger value="en">Engelsk</TabsTrigger>
                </TabsList>
                <TabsContent value="no" className="space-y-4">
                  <div className="space-y-2">
                    <Label>Spørsmål (Norsk)</Label>
                    <Input
                      value={formData.question.no}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          question: { ...formData.question, no: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Svar (Norsk)</Label>
                    <Textarea
                      value={formData.answer.no}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          answer: { ...formData.answer, no: e.target.value },
                        })
                      }
                      rows={6}
                    />
                  </div>
                </TabsContent>
                <TabsContent value="en" className="space-y-4">
                  <div className="space-y-2">
                    <Label>Spørsmål (Engelsk)</Label>
                    <Input
                      value={formData.question.en}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          question: { ...formData.question, en: e.target.value },
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Svar (Engelsk)</Label>
                    <Textarea
                      value={formData.answer.en}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          answer: { ...formData.answer, en: e.target.value },
                        })
                      }
                      rows={6}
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
                {selectedFAQ ? 'Oppdater' : 'Opprett'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {faqs?.map((faq: any) => (
          <Card key={faq.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <GripVertical className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle className="text-lg">{faq.question?.no}</CardTitle>
                    <p className="text-sm text-muted-foreground">{faq.category}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => handleEdit(faq)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => deleteMutation.mutate(faq.id)}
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

export default FAQManagement;
