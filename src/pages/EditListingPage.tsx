import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Camera, ArrowLeft, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { categories } from "@/data/demoListings";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";

const EditListingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    image: null as string | null,
    title: "",
    description: "",
    category: "",
    condition: "",
    listingType: "swap" as "swap" | "sell" | "giveaway",
    price: "",
    location: "",
  });

  const totalSteps = 5;
  const progress = (step / totalSteps) * 100;

  const conditions = [
    { id: "som ny", label: "Som ny", emoji: "🌟" },
    { id: "veldig god", label: "Veldig god", emoji: "😊" },
    { id: "god", label: "God", emoji: "👍" },
    { id: "ok", label: "OK", emoji: "👌" },
    { id: "defekt", label: "Defekt", emoji: "🔧" },
  ];

  const { data: listing, isLoading } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('listings')
        .select('*')
        .eq('id', id!)
        .single();

      if (error) throw error;
      return data;
    },
    enabled: !!id
  });

  useEffect(() => {
    if (listing) {
      const validListingType = listing.listing_type === "swap" || listing.listing_type === "sell" || listing.listing_type === "giveaway"
        ? listing.listing_type
        : "swap";

      setFormData({
        image: listing.images?.[0] || null,
        title: listing.title || "",
        description: listing.description || "",
        category: listing.category || "",
        condition: listing.condition || "",
        listingType: validListingType,
        price: listing.price?.toString() || "",
        location: listing.location || "",
      });
    }
  }, [listing]);

  const handleNext = () => {
    if (step === 1 && !formData.image) {
      toast({
        title: "Vennligst last opp et bilde",
        variant: "destructive",
      });
      return;
    }
    if (step === 2 && (!formData.title || !formData.description)) {
      toast({
        title: "Vennligst fyll ut alle felt",
        variant: "destructive",
      });
      return;
    }
    if (step === 3 && !formData.category) {
      toast({
        title: "Vennligst velg en kategori",
        variant: "destructive",
      });
      return;
    }
    if (step === 4 && !formData.condition) {
      toast({
        title: "Vennligst velg tilstand",
        variant: "destructive",
      });
      return;
    }
    if (step < totalSteps) setStep(step + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    if (!user || !listing) return;

    if (formData.listingType === "sell" && !formData.price) {
      toast({
        title: "Mangler pris",
        description: "Vennligst angi en pris",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      let imageUrl = formData.image;

      // Upload new image if changed
      if (imageFile) {
        const fileExt = imageFile.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('listing-images')
          .upload(fileName, imageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('listing-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      // Update listing in database
      const { error: updateError } = await supabase
        .from('listings')
        .update({
          title: formData.title,
          description: formData.description,
          category: formData.category,
          condition: formData.condition,
          listing_type: formData.listingType,
          price: formData.listingType === "sell" ? parseFloat(formData.price) : null,
          location: formData.location,
          images: imageUrl ? [imageUrl] : listing.images,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id!);

      if (updateError) throw updateError;

      toast({
        title: "Oppdatert! ✓",
        description: "Annonsen er oppdatert",
      });
      
      navigate("/profile/listings");
    } catch (error) {
      console.error("Error updating listing:", error);
      toast({
        title: "Feil",
        description: "Kunne ikke oppdatere annonsen. Prøv igjen.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={() => navigate("/profile/listings")}
            className="text-primary-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">Rediger annonse</h1>
            <p className="text-sm opacity-90">Steg {step} av {totalSteps}</p>
          </div>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="p-6">
        {/* Step 1: Photo Upload */}
        {step === 1 && (
          <Card className="p-8 border-none shadow-lg">
            <h2 className="text-xl font-bold mb-2">Oppdater bilde</h2>
            <p className="text-muted-foreground mb-6">
              Ta et nytt bilde eller behold det eksisterende
            </p>
            
            <label className="block">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div
                className="aspect-square rounded-2xl border-4 border-dashed cursor-pointer flex items-center justify-center transition-colors border-primary bg-primary/5"
              >
                {formData.image ? (
                  <img
                    src={formData.image}
                    alt="Preview"
                    className="w-full h-full object-cover rounded-2xl"
                  />
                ) : (
                  <div className="text-center">
                    <Camera className="w-16 h-16 mx-auto mb-3 text-muted-foreground" />
                    <p className="font-semibold">Trykk for å laste opp</p>
                  </div>
                )}
              </div>
            </label>
          </Card>
        )}

        {/* Step 2: Title & Description */}
        {step === 2 && (
          <Card className="p-8 border-none shadow-lg space-y-6">
            <div>
              <h2 className="text-xl font-bold mb-2">Beskriv leken din</h2>
              <p className="text-muted-foreground">
                Gi en god beskrivelse
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Tittel *
              </label>
              <Input
                placeholder="F.eks. LEGO City Politistasjon"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="h-12"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2">
                Beskrivelse *
              </label>
              <Textarea
                placeholder="Fortell litt om leken... Er alle deler med? Hva er spesielt?"
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="min-h-32"
              />
            </div>
          </Card>
        )}

        {/* Step 3: Category */}
        {step === 3 && (
          <Card className="p-8 border-none shadow-lg">
            <h2 className="text-xl font-bold mb-2">Velg kategori</h2>
            <p className="text-muted-foreground mb-6">
              Hva slags ting er det?
            </p>

            <div className="grid grid-cols-2 gap-3">
              {categories.map((category) => (
                <Card
                  key={category.id}
                  className={`p-6 cursor-pointer transition-all border-2 ${
                    formData.category === category.id
                      ? "border-primary bg-primary/10 shadow-lg"
                      : "border-muted hover:border-primary/50"
                  }`}
                  onClick={() =>
                    setFormData({ ...formData, category: category.id })
                  }
                >
                  <div className="text-4xl mb-2 text-center">{category.emoji}</div>
                  <p className="font-semibold text-center text-sm">
                    {category.name}
                  </p>
                </Card>
              ))}
            </div>
          </Card>
        )}

        {/* Step 4: Condition */}
        {step === 4 && (
          <Card className="p-8 border-none shadow-lg">
            <h2 className="text-xl font-bold mb-2">Tilstand</h2>
            <p className="text-muted-foreground mb-6">
              Hvordan er tilstanden?
            </p>

            <div className="space-y-3">
              {conditions.map((condition) => (
                <Card
                  key={condition.id}
                  className={`p-4 cursor-pointer transition-all border-2 flex items-center gap-3 ${
                    formData.condition === condition.id
                      ? "border-primary bg-primary/10 shadow-md"
                      : "border-muted hover:border-primary/50"
                  }`}
                  onClick={() =>
                    setFormData({ ...formData, condition: condition.id })
                  }
                >
                  <div className="text-3xl">{condition.emoji}</div>
                  <p className="font-semibold flex-1">{condition.label}</p>
                  {formData.condition === condition.id && (
                    <Check className="w-5 h-5 text-primary" />
                  )}
                </Card>
              ))}
            </div>
          </Card>
        )}

        {/* Step 5: Price & Location */}
        {step === 5 && (
          <Card className="p-8 border-none shadow-lg space-y-6">
            <div>
              <h2 className="text-xl font-bold mb-2">Pris og sted</h2>
              <p className="text-muted-foreground">
                Siste detaljer
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold mb-3">
                Hva vil du gjøre?
              </label>
              <div className="grid grid-cols-3 gap-3">
                <Badge
                  className={`px-4 py-3 cursor-pointer text-sm text-center ${
                    formData.listingType === "swap"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                  onClick={() => setFormData({ ...formData, listingType: "swap" })}
                >
                  Bytte
                </Badge>
                <Badge
                  className={`px-4 py-3 cursor-pointer text-sm text-center ${
                    formData.listingType === "sell"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                  onClick={() => setFormData({ ...formData, listingType: "sell" })}
                >
                  Selge
                </Badge>
                <Badge
                  className={`px-4 py-3 cursor-pointer text-sm text-center ${
                    formData.listingType === "giveaway"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  }`}
                  onClick={() => setFormData({ ...formData, listingType: "giveaway" })}
                >
                  Gis bort
                </Badge>
              </div>
            </div>

            {formData.listingType === "sell" && (
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Pris i mynter
                </label>
                <Input
                  type="number"
                  placeholder="F.eks. 75"
                  value={formData.price}
                  onChange={(e) =>
                    setFormData({ ...formData, price: e.target.value })
                  }
                  className="h-12"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold mb-2">
                Hvor er du? (ca. område)
              </label>
              <Input
                placeholder="F.eks. Majorstuen, Oslo"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
                className="h-12"
              />
            </div>
          </Card>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex gap-3">
          {step > 1 && (
            <Button
              variant="outline"
              onClick={handleBack}
              className="flex-1 h-14 text-base"
            >
              Tilbake
            </Button>
          )}
          <Button
            onClick={step === totalSteps ? handleSubmit : handleNext}
            className="flex-1 h-14 text-base"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Lagrer...
              </>
            ) : step === totalSteps ? (
              <>
                <Check className="w-5 h-5 mr-2" />
                Lagre
              </>
            ) : (
              <>
                Neste
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EditListingPage;
