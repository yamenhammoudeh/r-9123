import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ArrowUp, ArrowDown, Edit, Trash2, Plus, Eye, Upload } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface OnboardingSlide {
  id: string;
  slide_order: number;
  title: string;
  description: string;
  image_url: string;
  button_text: string | null;
  active: boolean;
}

const OnboardingManagement = () => {
  const [editingSlide, setEditingSlide] = useState<OnboardingSlide | null>(null);
  const [deleteSlideId, setDeleteSlideId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const queryClient = useQueryClient();

  const { data: slides = [], isLoading } = useQuery({
    queryKey: ["admin-onboarding-slides"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("onboarding_slides")
        .select("*")
        .order("slide_order", { ascending: true });
      
      if (error) throw error;
      return data as OnboardingSlide[];
    },
  });

  const updateSlideMutation = useMutation({
    mutationFn: async (slide: OnboardingSlide) => {
      const { error } = await supabase
        .from("onboarding_slides")
        .update({
          title: slide.title,
          description: slide.description,
          image_url: slide.image_url,
          button_text: slide.button_text,
          active: slide.active,
          slide_order: slide.slide_order,
        })
        .eq("id", slide.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-onboarding-slides"] });
      toast.success("Slide oppdatert!");
      setEditingSlide(null);
    },
    onError: () => {
      toast.error("Kunne ikke oppdatere slide");
    },
  });

  const deleteSlideMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("onboarding_slides")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-onboarding-slides"] });
      toast.success("Slide slettet!");
      setDeleteSlideId(null);
    },
    onError: () => {
      toast.error("Kunne ikke slette slide");
    },
  });

  const createSlideMutation = useMutation({
    mutationFn: async () => {
      const maxOrder = Math.max(...slides.map(s => s.slide_order), 0);
      const { error } = await supabase
        .from("onboarding_slides")
        .insert({
          slide_order: maxOrder + 1,
          title: "Ny slide",
          description: "Beskrivelse her",
          image_url: "/src/assets/onboarding-splash.jpg",
          active: true,
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-onboarding-slides"] });
      toast.success("Ny slide opprettet!");
    },
  });

  const reorderSlide = async (slideId: string, direction: "up" | "down") => {
    const currentSlide = slides.find(s => s.id === slideId);
    if (!currentSlide) return;

    const swapSlide = slides.find(s => 
      direction === "up" 
        ? s.slide_order === currentSlide.slide_order - 1
        : s.slide_order === currentSlide.slide_order + 1
    );

    if (!swapSlide) return;

    const { error } = await supabase.rpc("swap_slide_order" as any, {
      slide1_id: currentSlide.id,
      slide2_id: swapSlide.id,
    });

    if (!error) {
      // Manual swap for immediate UI update
      await supabase
        .from("onboarding_slides")
        .update({ slide_order: swapSlide.slide_order })
        .eq("id", currentSlide.id);
      
      await supabase
        .from("onboarding_slides")
        .update({ slide_order: currentSlide.slide_order })
        .eq("id", swapSlide.id);

      queryClient.invalidateQueries({ queryKey: ["admin-onboarding-slides"] });
      toast.success("Rekkefølge oppdatert!");
    }
  };

  const handleImageUpload = async (file: File) => {
    if (!editingSlide) return;
    
    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('onboarding-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('onboarding-images')
        .getPublicUrl(filePath);

      setEditingSlide({ ...editingSlide, image_url: data.publicUrl });
      toast.success("Bilde lastet opp!");
    } catch (error) {
      toast.error("Kunne ikke laste opp bilde");
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return <div className="p-6">Laster...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Onboarding Slides</h1>
          <p className="text-muted-foreground">Administrer velkomstskjermene</p>
        </div>
        <Button onClick={() => createSlideMutation.mutate()}>
          <Plus className="w-4 h-4 mr-2" />
          Ny Slide
        </Button>
      </div>

      <div className="grid gap-4">
        {slides.map((slide, index) => (
          <Card key={slide.id} className="p-4">
            <div className="flex items-start gap-4">
              <img
                src={slide.image_url}
                alt={slide.title}
                className="w-32 h-24 object-cover rounded-lg"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-muted-foreground">
                    #{slide.slide_order}
                  </span>
                  <h3 className="font-semibold text-lg">{slide.title}</h3>
                  <Switch
                    checked={slide.active}
                    onCheckedChange={(checked) => {
                      updateSlideMutation.mutate({ ...slide, active: checked });
                    }}
                  />
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {slide.description}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => reorderSlide(slide.id, "up")}
                  disabled={index === 0}
                >
                  <ArrowUp className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => reorderSlide(slide.id, "down")}
                  disabled={index === slides.length - 1}
                >
                  <ArrowDown className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setEditingSlide(slide)}
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setDeleteSlideId(slide.id)}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingSlide} onOpenChange={() => setEditingSlide(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Rediger Slide</DialogTitle>
          </DialogHeader>
          {editingSlide && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Tittel</Label>
                <Input
                  id="title"
                  value={editingSlide.title}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, title: e.target.value })
                  }
                />
              </div>
              <div>
                <Label htmlFor="description">Beskrivelse</Label>
                <Textarea
                  id="description"
                  value={editingSlide.description}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, description: e.target.value })
                  }
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="button_text">Knappetekst (valgfritt)</Label>
                <Input
                  id="button_text"
                  value={editingSlide.button_text || ""}
                  onChange={(e) =>
                    setEditingSlide({ ...editingSlide, button_text: e.target.value || null })
                  }
                  placeholder="Vis kun på siste slide"
                />
              </div>
              <div>
                <Label>Bilde</Label>
                <div className="flex items-center gap-4 mt-2">
                  <img
                    src={editingSlide.image_url}
                    alt="Preview"
                    className="w-32 h-24 object-cover rounded-lg"
                  />
                  <div>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file);
                      }}
                      disabled={isUploading}
                      className="mb-2"
                    />
                    <p className="text-xs text-muted-foreground">
                      Eller bruk URL direkte i feltet under
                    </p>
                    <Input
                      value={editingSlide.image_url}
                      onChange={(e) =>
                        setEditingSlide({ ...editingSlide, image_url: e.target.value })
                      }
                      placeholder="Bilde URL"
                      className="mt-2"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSlide(null)}>
              Avbryt
            </Button>
            <Button
              onClick={() => editingSlide && updateSlideMutation.mutate(editingSlide)}
              disabled={updateSlideMutation.isPending}
            >
              Lagre
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteSlideId} onOpenChange={() => setDeleteSlideId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Slett slide?</AlertDialogTitle>
            <AlertDialogDescription>
              Er du sikker på at du vil slette denne sliden? Dette kan ikke angres.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteSlideId && deleteSlideMutation.mutate(deleteSlideId)}
            >
              Slett
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OnboardingManagement;
