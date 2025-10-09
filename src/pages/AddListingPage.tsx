import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Camera, ArrowLeft, ArrowRight, Check, Loader2, Sparkles, Wand2 } from "lucide-react";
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
import { removeBackground, loadImage } from "@/lib/backgroundRemoval";
import { ImageVersionSelector } from "@/components/ImageVersionSelector";

const AddListingPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [uploadTime, setUploadTime] = useState<number | null>(null);
  const [enhancementError, setEnhancementError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [processedImages, setProcessedImages] = useState({
    original: null as string | null,
    backgroundRemoved: null as string | null,
    enhanced: null as string | null,
  });
  const [selectedImageVersion, setSelectedImageVersion] = useState<'original' | 'enhanced'>('original');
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

  const handleNext = () => {
    if (step === 1 && !formData.image) {
      toast({
        title: "Vennligst last opp et bilde",
        variant: "destructive",
      });
      return;
    }
    if (step === 1 && isEnhancing) {
      toast({
        title: "Vent litt...",
        description: "Studio-versjonen blir fortsatt laget!",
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
    if (step > 1) {
      setStep(step - 1);
    } else {
      navigate(-1); // Go back to previous page
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      setUploadTime(Date.now());
      setEnhancementError(null);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const imageData = reader.result as string;
        setFormData({ ...formData, image: imageData });
        setProcessedImages({
          original: imageData,
          backgroundRemoved: null,
          enhanced: null,
        });
        setSelectedImageVersion('original');
        
        // Automatically start AI enhancement
        await autoEnhanceImage(file, imageData);
      };
      reader.readAsDataURL(file);
    }
  };

  const autoEnhanceImage = async (file: File, originalImageData: string) => {
    setIsEnhancing(true);
    setEnhancementError(null);
    
    const timeoutDuration = 60000; // 60 seconds timeout
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('Timeout: AI tok for lang tid')), timeoutDuration)
    );

    try {
      // Step 1: Remove background
      const img = await loadImage(file);
      const backgroundRemovedBlob = await removeBackground(img);
      
      // Convert blob to base64
      const reader = new FileReader();
      const backgroundRemovedImage = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(backgroundRemovedBlob);
      });

      setProcessedImages(prev => ({
        ...prev,
        backgroundRemoved: backgroundRemovedImage,
      }));

      // Step 2: Enhance with AI (with timeout)
      const enhancePromise = supabase.functions.invoke('enhance-toy-image', {
        body: { imageData: backgroundRemovedImage }
      });

      const { data, error } = await Promise.race([enhancePromise, timeoutPromise]) as any;

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.enhancedImage) {
        console.log('Setting enhanced image in state:', data.enhancedImage.substring(0, 50));
        setProcessedImages(prev => {
          const newState = {
            ...prev,
            enhanced: data.enhancedImage,
          };
          console.log('New processedImages state:', {
            hasOriginal: !!newState.original,
            hasBackgroundRemoved: !!newState.backgroundRemoved,
            hasEnhanced: !!newState.enhanced
          });
          return newState;
        });
        
        toast({
          title: "✨ Studio-bilde klart!",
          description: "Wow! Se hvor kult det ble! Velg mellom original eller studio-versjon 🎨",
        });
      } else {
        throw new Error('Ugyldig respons fra AI');
      }
    } catch (error) {
      console.error('Auto enhancement error:', error);
      const errorMessage = error instanceof Error ? error.message : "Prøv igjen senere";
      setEnhancementError(errorMessage);
      
      toast({
        title: "Oops! AI-studio feilet",
        description: errorMessage.includes('Timeout') 
          ? "AI tok for lang tid. Du kan fortsatt bruke originalbildet!" 
          : "Noe gikk galt, men originalbildet fungerer fint! 😊",
        variant: "destructive",
      });
    } finally {
      setIsEnhancing(false);
      setUploadTime(null);
    }
  };

  const handleEnhanceImage = async () => {
    if (!formData.image || !imageFile) {
      toast({
        title: "Mangler bilde",
        description: "Last opp et bilde først",
        variant: "destructive",
      });
      return;
    }

    setIsEnhancing(true);
    try {
      // Step 1: Remove background
      toast({
        title: "Fjerner bakgrunn...",
        description: "Dette kan ta noen sekunder",
      });

      const img = await loadImage(imageFile);
      const backgroundRemovedBlob = await removeBackground(img);
      
      // Convert blob to base64
      const reader = new FileReader();
      const backgroundRemovedImage = await new Promise<string>((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(backgroundRemovedBlob);
      });

      setProcessedImages(prev => ({
        ...prev,
        backgroundRemoved: backgroundRemovedImage,
      }));

      // Step 2: Enhance with AI
      toast({
        title: "Lager studio-versjon...",
        description: "AI jobber med bildet ditt",
      });

      const { data, error } = await supabase.functions.invoke('enhance-toy-image', {
        body: { imageData: backgroundRemovedImage }
      });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.enhancedImage) {
        setProcessedImages(prev => ({
          ...prev,
          enhanced: data.enhancedImage,
        }));
        
        toast({
          title: "✨ Bildeforbedring fullført!",
          description: "Velg hvilken versjon du vil bruke",
        });
      } else {
        throw new Error('Ugyldig respons fra AI');
      }
    } catch (error) {
      console.error('Image enhancement error:', error);
      toast({
        title: "Kunne ikke forbedre bildet",
        description: error instanceof Error ? error.message : "Prøv igjen senere",
        variant: "destructive",
      });
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleSelectImageVersion = (version: 'original' | 'enhanced') => {
    setSelectedImageVersion(version);
    const selectedImage = version === 'original' ? processedImages.original : processedImages.enhanced;
    if (selectedImage) {
      setFormData({ ...formData, image: selectedImage });
    }
  };

  const handleAIAnalysis = async () => {
    if (!formData.image) {
      toast({
        title: "Mangler bilde",
        description: "Last opp et bilde først for å bruke AI-analyse",
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('analyze-toy-image', {
        body: { imageData: formData.image }
      });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      if (data?.title && data?.description) {
        setFormData({
          ...formData,
          title: data.title,
          description: data.description,
          category: data.category || formData.category, // Use AI-selected category or keep current
        });
        
        toast({
          title: "✨ AI-analyse fullført!",
          description: data.category 
            ? "Tittel, beskrivelse og kategori er satt. Du kan endre dem hvis du vil."
            : "Tittel og beskrivelse er generert. Du kan redigere dem hvis du vil.",
        });
      } else {
        throw new Error('Ugyldig respons fra AI');
      }
    } catch (error) {
      console.error('AI analysis error:', error);
      toast({
        title: "Kunne ikke analysere bildet",
        description: error instanceof Error ? error.message : "Prøv igjen senere",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      toast({
        title: "Ikke logget inn",
        description: "Du må logge inn for å legge ut annonser",
        variant: "destructive",
      });
      navigate("/auth");
      return;
    }

    if (!imageFile) {
      toast({
        title: "Mangler bilde",
        description: "Vennligst last opp et bilde",
        variant: "destructive",
      });
      return;
    }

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
      // Upload image to Supabase Storage
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('listing-images')
        .upload(fileName, imageFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('listing-images')
        .getPublicUrl(fileName);

      // Get user role to determine listing status
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      const status = roleData?.role === 'child' ? 'pending' : 'active';

      // Insert listing into database
      const { error: insertError } = await supabase
        .from('listings')
        .insert({
          user_id: user.id,
          title: formData.title,
          description: formData.description,
          category: formData.category,
          condition: formData.condition,
          listing_type: formData.listingType,
          price: formData.listingType === "sell" ? parseFloat(formData.price) : null,
          location: formData.location,
          images: [publicUrl],
          status: status,
        });

      if (insertError) throw insertError;

      toast({
        title: "Suksess! 🎉",
        description: status === 'pending' 
          ? "Din annonse er publisert og venter på foreldregodkjenning."
          : "Din annonse er publisert!",
      });
      
      navigate("/my-listings");
    } catch (error) {
      console.error("Error creating listing:", error);
      toast({
        title: "Feil",
        description: "Kunne ikke publisere annonsen. Prøv igjen.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-green-50 to-white pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg sticky top-0 z-10">
        <div className="flex items-center gap-3 mb-4">
          <Button
            size="icon"
            variant="ghost"
            onClick={handleBack}
            className="text-primary-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{t("addListing")}</h1>
            <p className="text-sm opacity-90">Steg {step} av {totalSteps}</p>
          </div>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      <div className="p-6">
        {/* Step 1: Photo Upload */}
        {step === 1 && (
          <Card className="p-8 border-none shadow-lg space-y-6">
            <div>
              <h2 className="text-xl font-bold mb-2">Last opp bilde</h2>
              <p className="text-muted-foreground">
                Ta et godt bilde av leken din
              </p>
            </div>
            
            <label className="block">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <div
                className={`aspect-square rounded-2xl border-4 border-dashed cursor-pointer flex items-center justify-center transition-colors ${
                  formData.image
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/30 hover:border-primary"
                }`}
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

            {formData.image && (
              <ImageVersionSelector
                originalImage={processedImages.original!}
                backgroundRemovedImage={processedImages.backgroundRemoved}
                enhancedImage={processedImages.enhanced}
                selectedVersion={selectedImageVersion}
                onSelectVersion={handleSelectImageVersion}
                isEnhancing={isEnhancing}
                uploadTime={uploadTime}
              />
            )}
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

            <div className="flex flex-col items-center gap-3 mb-2">
              <Button
                type="button"
                onClick={handleAIAnalysis}
                disabled={!formData.image || isAnalyzing}
                className="w-full sm:w-auto bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyserer bilde...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    ✨ Hjelp av AI
                  </>
                )}
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                La AI lage tittel og beskrivelse basert på bildet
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

            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
              <p className="text-sm text-yellow-900 font-medium">
                ⚠️ Annonsen må godkjennes av foreldrene dine før den publiseres
              </p>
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
            disabled={isSubmitting || (step === 1 && isEnhancing)}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Publiserer...
              </>
            ) : (step === 1 && isEnhancing) ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Venter på Studio-bilde...
              </>
            ) : step === totalSteps ? (
              <>
                <Check className="w-5 h-5 mr-2" />
                Publiser
              </>
            ) : (
              <>
                Neste
                <ArrowRight className="w-5 h-5 ml-2" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AddListingPage;
