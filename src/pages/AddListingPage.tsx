import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Camera, ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { categories } from "@/data/demoListings";
import { useToast } from "@/hooks/use-toast";

const AddListingPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    image: null as string | null,
    title: "",
    description: "",
    category: "",
    condition: "",
    coins: "",
    swapOnly: false,
    location: "",
  });

  const totalSteps = 5;
  const progress = (step / totalSteps) * 100;

  const conditions = [
    { id: "som ny", label: "Som ny", emoji: "🌟" },
    { id: "veldig god", label: "Veldig god", emoji: "😊" },
    { id: "god", label: "God", emoji: "👍" },
    { id: "ok", label: "OK", emoji: "👌" },
  ];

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
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, image: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    toast({
      title: "Suksess! 🎉",
      description: "Din annonse er publisert og venter på foreldregodkjenning.",
    });
    navigate("/");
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
            disabled={step === 1}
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
          <Card className="p-8 border-none shadow-lg">
            <h2 className="text-xl font-bold mb-2">Last opp bilde</h2>
            <p className="text-muted-foreground mb-6">
              Ta et godt bilde av leken din
            </p>
            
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
                Vil du bytte eller selge?
              </label>
              <div className="flex gap-3">
                <Badge
                  className={`px-4 py-2 cursor-pointer text-sm ${
                    formData.swapOnly
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                  onClick={() => setFormData({ ...formData, swapOnly: true })}
                >
                  Kun bytte
                </Badge>
                <Badge
                  className={`px-4 py-2 cursor-pointer text-sm ${
                    !formData.swapOnly
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                  onClick={() => setFormData({ ...formData, swapOnly: false })}
                >
                  Selge for mynter
                </Badge>
              </div>
            </div>

            {!formData.swapOnly && (
              <div>
                <label className="block text-sm font-semibold mb-2">
                  Pris i mynter
                </label>
                <Input
                  type="number"
                  placeholder="F.eks. 75"
                  value={formData.coins}
                  onChange={(e) =>
                    setFormData({ ...formData, coins: e.target.value })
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
          >
            {step === totalSteps ? (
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
