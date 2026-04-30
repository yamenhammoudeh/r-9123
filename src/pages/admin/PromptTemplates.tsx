import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { FileText, Plus, Save, Trash2, Sparkles, Wand2 } from 'lucide-react';

interface PromptTemplate {
  id: string;
  template_key: string;
  name: string;
  description: string | null;
  category: string;
  system_prompt: string | null;
  user_prompt: string;
  variables: string[];
  temperature: number | null;
  max_tokens: number | null;
  json_mode: boolean;
  is_active: boolean;
  updated_at: string;
}

const emptyTemplate: Partial<PromptTemplate> = {
  template_key: '',
  name: '',
  description: '',
  category: 'general',
  system_prompt: '',
  user_prompt: '',
  variables: [],
  temperature: null,
  max_tokens: null,
  json_mode: false,
  is_active: true,
};

const CATEGORIES = [
  { value: 'image_analysis', label: 'Bildeanalyse' },
  { value: 'listing_writing', label: 'Annonse-skriving' },
  { value: 'general', label: 'Generelt' },
  { value: 'messaging', label: 'Meldinger' },
];

export default function PromptTemplates() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Partial<PromptTemplate> | null>(null);
  const [previewVars, setPreviewVars] = useState<Record<string, string>>({});

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ['ai-prompt-templates'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_prompt_templates' as any)
        .select('*')
        .order('category', { ascending: true })
        .order('name', { ascending: true });
      if (error) throw error;
      return (data || []) as unknown as PromptTemplate[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (tpl: Partial<PromptTemplate>) => {
      const payload: any = {
        template_key: tpl.template_key,
        name: tpl.name,
        description: tpl.description || null,
        category: tpl.category,
        system_prompt: tpl.system_prompt || null,
        user_prompt: tpl.user_prompt,
        variables: tpl.variables || [],
        temperature: tpl.temperature ?? null,
        max_tokens: tpl.max_tokens ?? null,
        json_mode: !!tpl.json_mode,
        is_active: tpl.is_active !== false,
      };
      if (tpl.id) {
        const { error } = await supabase
          .from('ai_prompt_templates' as any)
          .update(payload)
          .eq('id', tpl.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('ai_prompt_templates' as any)
          .insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai-prompt-templates'] });
      toast({ title: 'Lagret', description: 'Prompt-malen er oppdatert.' });
      setEditing(null);
    },
    onError: (e: any) => {
      toast({ title: 'Feil', description: e.message, variant: 'destructive' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('ai_prompt_templates' as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ai-prompt-templates'] });
      toast({ title: 'Slettet' });
    },
  });

  const renderPreview = (text: string) => {
    return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, k) => previewVars[k] || `{{${k}}}`);
  };

  const detectVariables = (text: string): string[] => {
    const matches = text.matchAll(/\{\{\s*(\w+)\s*\}\}/g);
    return Array.from(new Set(Array.from(matches).map((m) => m[1])));
  };

  const grouped = templates.reduce<Record<string, PromptTemplate[]>>((acc, t) => {
    (acc[t.category] ||= []).push(t);
    return acc;
  }, {});

  return (
    <div className="space-y-6 p-6 max-w-6xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Wand2 className="h-7 w-7 text-primary" />
            Prompt-maler
          </h1>
          <p className="text-muted-foreground mt-1">
            Tilpass tone og format på AI-genererte annonser, bildeanalyser og meldinger.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing({ ...emptyTemplate });
            setPreviewVars({});
          }}
        >
          <Plus className="h-4 w-4 mr-2" /> Ny mal
        </Button>
      </div>

      {isLoading && <p className="text-muted-foreground">Laster...</p>}

      {Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="space-y-3">
          <h2 className="text-lg font-semibold text-muted-foreground uppercase tracking-wide">
            {CATEGORIES.find((c) => c.value === category)?.label || category}
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((tpl) => (
              <Card key={tpl.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-base flex items-center gap-2">
                        {tpl.name}
                        {!tpl.is_active && (
                          <Badge variant="secondary">Inaktiv</Badge>
                        )}
                        {tpl.json_mode && <Badge variant="outline">JSON</Badge>}
                      </CardTitle>
                      <CardDescription className="text-xs font-mono">
                        {tpl.template_key}
                      </CardDescription>
                    </div>
                  </div>
                  {tpl.description && (
                    <p className="text-sm text-muted-foreground">{tpl.description}</p>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-xs text-muted-foreground line-clamp-3 font-mono bg-muted/50 p-2 rounded">
                    {tpl.user_prompt}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditing(tpl);
                        const vars: Record<string, string> = {};
                        detectVariables(tpl.user_prompt).forEach((v) => (vars[v] = ''));
                        setPreviewVars(vars);
                      }}
                    >
                      Rediger
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        if (confirm(`Slette "${tpl.name}"?`)) deleteMutation.mutate(tpl.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              {editing?.id ? 'Rediger mal' : 'Ny prompt-mal'}
            </DialogTitle>
          </DialogHeader>

          {editing && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Navn</Label>
                  <Input
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="f.eks. Bildeanalyse av leke"
                  />
                </div>
                <div>
                  <Label>Nøkkel (template_key)</Label>
                  <Input
                    value={editing.template_key || ''}
                    onChange={(e) =>
                      setEditing({ ...editing, template_key: e.target.value })
                    }
                    disabled={!!editing.id}
                    placeholder="snake_case_key"
                  />
                </div>
              </div>

              <div>
                <Label>Beskrivelse</Label>
                <Input
                  value={editing.description || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Kategori</Label>
                  <Select
                    value={editing.category || 'general'}
                    onValueChange={(v) => setEditing({ ...editing, category: v })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end gap-4">
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={!!editing.json_mode}
                      onCheckedChange={(v) =>
                        setEditing({ ...editing, json_mode: v })
                      }
                    />
                    <Label>JSON-svar</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={editing.is_active !== false}
                      onCheckedChange={(v) =>
                        setEditing({ ...editing, is_active: v })
                      }
                    />
                    <Label>Aktiv</Label>
                  </div>
                </div>
              </div>

              <div>
                <Label>System-prompt (valgfritt — setter tonen)</Label>
                <Textarea
                  rows={3}
                  value={editing.system_prompt || ''}
                  onChange={(e) =>
                    setEditing({ ...editing, system_prompt: e.target.value })
                  }
                  placeholder="Du er en hyggelig assistent som..."
                />
              </div>

              <div>
                <Label>Bruker-prompt</Label>
                <Textarea
                  rows={10}
                  value={editing.user_prompt || ''}
                  onChange={(e) => {
                    const text = e.target.value;
                    setEditing({
                      ...editing,
                      user_prompt: text,
                      variables: detectVariables(text),
                    });
                    const vars: Record<string, string> = { ...previewVars };
                    detectVariables(text).forEach((v) => {
                      if (!(v in vars)) vars[v] = '';
                    });
                    setPreviewVars(vars);
                  }}
                  className="font-mono text-sm"
                  placeholder="Bruk {{variabel}} for innsetting..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Bruk <code className="bg-muted px-1 rounded">{'{{variabel}}'}</code> for verdier som settes inn ved kjøring.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Temperatur (0-2, tomt = standard)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    min="0"
                    max="2"
                    value={editing.temperature ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        temperature: e.target.value ? parseFloat(e.target.value) : null,
                      })
                    }
                  />
                </div>
                <div>
                  <Label>Max tokens (tomt = standard)</Label>
                  <Input
                    type="number"
                    min="1"
                    value={editing.max_tokens ?? ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        max_tokens: e.target.value ? parseInt(e.target.value) : null,
                      })
                    }
                  />
                </div>
              </div>

              {detectVariables(editing.user_prompt || '').length > 0 && (
                <Card className="bg-muted/30">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Forhåndsvisning</CardTitle>
                    <CardDescription className="text-xs">
                      Fyll inn testverdier for å se hvordan prompten vil se ut.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      {detectVariables(editing.user_prompt || '').map((v) => (
                        <div key={v}>
                          <Label className="text-xs">{v}</Label>
                          <Input
                            value={previewVars[v] || ''}
                            onChange={(e) =>
                              setPreviewVars({ ...previewVars, [v]: e.target.value })
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <pre className="bg-background border rounded p-3 text-xs whitespace-pre-wrap font-mono mt-2">
                      {renderPreview(editing.user_prompt || '')}
                    </pre>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Avbryt
            </Button>
            <Button
              onClick={() => editing && upsertMutation.mutate(editing)}
              disabled={
                !editing?.template_key || !editing?.name || !editing?.user_prompt
              }
            >
              <Save className="h-4 w-4 mr-2" /> Lagre
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
