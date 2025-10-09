import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { Upload, Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

interface CoverImageSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const GRADIENT_OPTIONS = [
  "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
  "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
  "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
  "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
  "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
  "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
  "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
  "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
];

export function CoverImageSelector({ open, onOpenChange }: CoverImageSelectorProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [selectedGradient, setSelectedGradient] = useState<string | null>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}/cover-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('covers')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('covers')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ cover_image_url: publicUrl })
        .eq('id', user.id);

      if (updateError) throw updateError;

      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['public-profile', user.id] });
      toast({ title: "Omslagsbilde oppdatert!" });
      onOpenChange(false);
    } catch (error) {
      console.error('Error uploading cover:', error);
      toast({ title: "Kunne ikke laste opp bilde", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleGradientSelect = async (gradient: string) => {
    if (!user) return;

    setSelectedGradient(gradient);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ cover_image_url: gradient })
        .eq('id', user.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['public-profile', user.id] });
      toast({ title: "Omslagsbilde oppdatert!" });
      onOpenChange(false);
    } catch (error) {
      console.error('Error updating cover:', error);
      toast({ title: "Kunne ikke oppdatere bilde", variant: "destructive" });
    } finally {
      setSelectedGradient(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Velg omslagsbilde</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="gradients" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="gradients">Gradienter</TabsTrigger>
            <TabsTrigger value="upload">Last opp</TabsTrigger>
          </TabsList>

          <TabsContent value="gradients" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {GRADIENT_OPTIONS.map((gradient, index) => (
                <button
                  key={index}
                  className="h-24 rounded-lg transition-transform hover:scale-105 active:scale-95 border-2 border-transparent hover:border-primary"
                  style={{ background: gradient }}
                  onClick={() => handleGradientSelect(gradient)}
                  disabled={selectedGradient === gradient}
                >
                  {selectedGradient === gradient && (
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-white" />
                  )}
                </button>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <input
                type="file"
                id="cover-upload"
                className="hidden"
                accept="image/*"
                onChange={handleFileUpload}
                disabled={uploading}
              />
              <label htmlFor="cover-upload" className="cursor-pointer">
                <div className="flex flex-col items-center gap-2">
                  {uploading ? (
                    <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
                  ) : (
                    <Upload className="h-12 w-12 text-muted-foreground" />
                  )}
                  <p className="text-sm text-muted-foreground">
                    {uploading ? "Laster opp..." : "Klikk for å laste opp bilde"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Anbefalt størrelse: 1500x500px
                  </p>
                </div>
              </label>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
