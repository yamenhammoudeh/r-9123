import { Maximize2, Minimize2 } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { SubjectLift } from "@/lib/subjectLift";
import { GuidedCamera } from "@/components/GuidedCamera";
import { CategoryPicker } from "@/components/CategoryPicker";
import { AIWritingAnimation } from "@/components/AIWritingAnimation";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Camera, ArrowLeft, ArrowRight, Check, Loader2, Sparkles, MapPin } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { removeBackground, loadImage } from "@/lib/backgroundRemoval";
import { ImageVersionSelector } from "@/components/ImageVersionSelector";
import { MagicPhotoTools, type MagicMode } from "@/components/MagicPhotoTools";
import { composeStudioPhoto, trimCutout, cleanCutout } from "@/lib/studioPhoto";
import { geocodePlace } from "@/lib/geocode";
import { describeToy, partialDescription, type ToyDescription } from "@/lib/describeToy";
import { say } from "@/lib/speech";
import { ReadAloudButton } from "@/components/fun/ReadAloudButton";
import { Icon3D, emojiIcon, type Icon3DName } from "@/components/fun/Icon3D";
import { AddressAutocomplete } from "@/components/AddressAutocomplete";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { z } from "zod";
import { playRetroHappySound } from "@/lib/soundEffects";

// Words that point to a category, for when the AI answer is loose ("bil", "Lego") or missing.
const CATEGORY_WORDS: Record<string, string[]> = {
  Biler: ["bil", "biler", "lastebil", "traktor", "tog", "fly", "buss", "motorsykkel", "kjøretøy", "racerbil", "brannbil", "politibil", "gravemaskin"],
  Dukker: ["dukke", "dukker", "barbie", "baby born", "figur", "actionfigur", "dukkehus"],
  Puslespill: ["puslespill", "puzzle", "brikker"],
  Brettspill: ["brettspill", "spill", "terning", "sjakk", "monopol", "ludo"],
  Kort: ["kort", "pokémon", "pokemon", "samlekort", "kortstokk"],
  Bøker: ["bok", "bøker", "tegneserie", "eventyr", "billedbok"],
  Videospill: ["videospill", "playstation", "xbox", "nintendo", "switch", "konsoll", "håndkontroll", "kontroller", "gamepad"],
  Sport: ["ball", "fotball", "sykkel", "sparkesykkel", "skate", "rulleskøyter", "ski", "racket", "hjelm"],
  Musikk: ["gitar", "piano", "tromme", "keyboard", "fløyte", "instrument", "xylofon", "mikrofon"],
  Elektronikk: ["nettbrett", "telefon", "høyttaler", "hodetelefoner", "robot", "drone", "kamera", "klokke"],
  Klær: ["genser", "jakke", "bukse", "kjole", "sko", "lue", "votter", "t-skjorte", "klær", "kostyme"],
  Leker: ["lego", "bamse", "kosedyr", "klosser", "leke"],
};
function matchCategory(raw: string, names: string[]): string {
  const text = raw.toLowerCase().trim();
  if (!text) return "";
  const exact = names.find(n => n.toLowerCase() === text);
  if (exact) return exact;
  const named = names.find(n => text.includes(n.toLowerCase()));
  if (named) return named;
  const words = text.split(/[^a-zæøåé0-9-]+/).filter(Boolean);
  let best = "", bestHits = 0;
  for (const n of names) {
    const keys = CATEGORY_WORDS[n] || [];
    const hits = keys.filter(k => k.includes(" ") ? text.includes(k) : words.some(w => w === k || (k.length > 3 && w.startsWith(k)))).length;
    if (hits > bestHits) { best = n; bestHits = hits; }
  }
  return best;
}

const AddListingPage = () => {
  const {
    t
  } = useTranslation();
  const navigate = useNavigate();
  // Posting for a school swap day (from the swap day page): the toy is grouped on that day.
  const [searchParams] = useSearchParams();
  const swapDayId = searchParams.get("byttedag");
  const { data: swapDay } = useQuery({
    queryKey: ["swap-day-by-id", swapDayId],
    enabled: !!swapDayId,
    queryFn: async () => {
      const { data } = await (supabase as any).from("swap_days").select("id,title,school_name,join_code").eq("id", swapDayId).maybeSingle();
      return data as { id: string; title: string; school_name: string; join_code: string } | null;
    },
  });
  const {
    toast
  } = useToast();
  const {
    user
  } = useAuth();

  // Fetch categories from database
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('display_order');
      
      if (error) throw error;
      return data;
    }
  });
  const [step, setStep] = useState(1);
  const [magicResults, setMagicResults] = useState<Partial<Record<MagicMode, string>>>({});
  const [magicSelected, setMagicSelected] = useState<MagicMode>("original");
  const [magicBusy, setMagicBusy] = useState<MagicMode | null>(null);
  const [liveDesc, setLiveDesc] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  // The child chose to write the name and description without waiting for Bamse.
  const [writeSelf, setWriteSelf] = useState(false);
  const writeSelfRef = useRef(false);
  writeSelfRef.current = writeSelf;
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [uploadTime, setUploadTime] = useState<number | null>(null);
  const [enhancementError, setEnhancementError] = useState<string | null>(null);
  const [descFull, setDescFull] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [extraCategories, setExtraCategories] = useState<string[]>([]);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [additionalImages, setAdditionalImages] = useState<File[]>([]);
  const [processedImages, setProcessedImages] = useState({
    original: null as string | null,
    backgroundRemoved: null as string | null,
    enhanced: null as string | null
  });
  const [selectedImageVersion, setSelectedImageVersion] = useState<'original' | 'enhanced'>('original');
  const [formData, setFormData] = useState({
    image: null as string | null,
    title: "",
    description: "",
    category: "",
    condition: "",
    listingTypes: ["swap"] as ("swap" | "sell" | "giveaway")[],
    price: "",
    estimatedPrice: "",
    location: ""
  });
  const [isEstimatingPrice, setIsEstimatingPrice] = useState(false);
  const [priceEstimate, setPriceEstimate] = useState<{
    price: number;
    report: string;
  } | null>(null);
  const [showPriceReport, setShowPriceReport] = useState(false);

  // Schema validation for secure input handling
  const listingSubmitSchema = z.object({
    title: z.string().trim().min(1, { message: "Tittel er påkrevd" }).max(120, { message: "Tittel er for lang" }),
    description: z.string().trim().min(1, { message: "Beskrivelse er påkrevd" }).max(1200, { message: "Beskrivelse er for lang" }),
    category: z.string().trim().min(1, { message: "Kategori er påkrevd" }),
    condition: z.string().trim().min(1, { message: "Tilstand er påkrevd" }),
    location: z.string().trim().min(1, { message: "Lokasjon er påkrevd" }).max(255, { message: "Lokasjon er for lang" }),
    listingTypes: z.array(z.enum(["swap", "sell", "giveaway"])).min(1, { message: "Velg minst én handling" }),
    price: z.string().optional(),
  }).superRefine((data, ctx) => {
    // Cannot select both sell and giveaway
    if (data.listingTypes.includes("sell") && data.listingTypes.includes("giveaway")) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Du kan ikke velge både selge og gi bort samtidig", path: ["listingTypes"] });
    }
    // Price required if sell is selected
    if (data.listingTypes.includes("sell")) {
      if (!data.price || isNaN(Number(data.price)) || Number(data.price) <= 0) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Pris må være et positivt tall", path: ["price"] });
      }
    }
  });

  // Automatically run AI analysis when entering step 2
  useEffect(() => {
    if (step === 2 && formData.image && !formData.title && !isAnalyzing) {
      handleAIAnalysis();
    }
  }, [step]);

  // Step 3: pick the category that fits the photo automatically (the child can still change it).
  const [autoCategory, setAutoCategory] = useState("");
  useEffect(() => {
    if (step !== 3 || formData.category || !(categories as any[]).length) return;
    let alive = true;
    const names = (categories as any[]).map((c: any) => String(c.name));
    const pick = (raw: string) => {
      const name = matchCategory(raw, names);
      if (!alive || !name) return false;
      setFormData((f: any) => f.category ? f : { ...f, category: name });
      setAutoCategory(name);
      return true;
    };
    const src = magicResults.original || formData.image;
    const fromText = () => pick(`${formData.title} ${formData.description}`);
    if (!src) { fromText(); return; }
    startDescribe(src)
      .then((d: any) => { if (!pick(String(d?.category || ""))) fromText(); })
      .catch(() => fromText());
    return () => { alive = false; };
  }, [step, categories]);

  // Get GPS location on component mount
  useEffect(() => {
    if (step === 6 && !formData.location) {
      getCurrentLocation();
    }
  }, [step]);
  const getCurrentLocation = async () => {
    setIsLoadingLocation(true);
    try {
      if (!navigator.geolocation) {
        toast({
          title: "GPS ikke støttet",
          description: "Din nettleser støtter ikke GPS",
          variant: "destructive"
        });
        setIsLoadingLocation(false);
        return;
      }
      navigator.geolocation.getCurrentPosition(async position => {
        const {
          latitude,
          longitude
        } = position.coords;
        try {
          // Use OpenStreetMap Nominatim for reverse geocoding (free)
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?` + `format=json&` + `lat=${latitude}&` + `lon=${longitude}&` + `addressdetails=1`, {
            headers: {
              'Accept-Language': 'no,nb,nn'
            }
          });
          if (!response.ok) throw new Error('Geocoding failed');
          const data = await response.json();

          // Format address in Norwegian style
          const addr = data.address;
          const parts: string[] = [];
          if (addr.road) {
            parts.push(addr.house_number ? `${addr.road} ${addr.house_number}` : addr.road);
          }
          const location = addr.city || addr.town || addr.village || addr.municipality;
          if (addr.postcode && location) {
            parts.push(`${addr.postcode} ${location}`);
          } else if (location) {
            parts.push(location);
          }
          const formattedAddress = parts.join(", ") || data.display_name;
          setFormData(prev => ({
            ...prev,
            location: formattedAddress
          }));
          toast({
            title: "📍 Adresse hentet!",
            description: "Du kan redigere adressen hvis du vil"
          });
        } catch (error) {
          console.error('Geocoding error:', error);
          toast({
            title: "Kunne ikke hente adresse",
            description: "Prøv å skrive inn adressen manuelt",
            variant: "destructive"
          });
        }
        setIsLoadingLocation(false);
      }, error => {
        console.error('GPS error:', error);
        toast({
          title: "Kunne ikke hente posisjon",
          description: "Skriv inn adressen manuelt",
          variant: "destructive"
        });
        setIsLoadingLocation(false);
      }, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    } catch (error) {
      console.error('Location error:', error);
      toast({
        title: "GPS-feil",
        description: "Kunne ikke hente posisjon",
        variant: "destructive"
      });
      setIsLoadingLocation(false);
    }
  };
  const calculateEstimatedPrice = () => {
    if (!formData.estimatedPrice || !formData.condition) return null;
    const newPrice = parseFloat(formData.estimatedPrice);
    const percentages: {
      [key: string]: number;
    } = {
      "som ny": 0.6,
      "veldig god": 0.5,
      "god": 0.4,
      "ok": 0.3,
      "defekt": 0.1
    };
    const percentage = percentages[formData.condition] || 0.3;
    return Math.round(newPrice * percentage);
  };
  const handleListingTypeToggle = (type: "swap" | "sell" | "giveaway") => {
    setFormData(prev => {
      const currentTypes = prev.listingTypes;
      let newTypes: ("swap" | "sell" | "giveaway")[];
      
      if (currentTypes.includes(type)) {
        // Remove type if already selected (but keep at least swap)
        newTypes = currentTypes.filter(t => t !== type);
        if (newTypes.length === 0) newTypes = ["swap"];
      } else {
        // Add type
        newTypes = [...currentTypes, type];
        // Remove giveaway if sell is being added, or vice versa
        if (type === "sell" && newTypes.includes("giveaway")) {
          newTypes = newTypes.filter(t => t !== "giveaway");
        } else if (type === "giveaway" && newTypes.includes("sell")) {
          newTypes = newTypes.filter(t => t !== "sell");
        }
      }
      
      return {
        ...prev,
        listingTypes: newTypes,
        price: newTypes.includes("sell") ? prev.price : ""
      };
    });
  };

  const handleAIPriceEstimate = async () => {
    if (!formData.image || !formData.description || !formData.condition) {
      toast({
        title: "Mangler informasjon",
        description: "Vennligst legg til bilde, beskrivelse og tilstand først",
        variant: "destructive"
      });
      return;
    }

    setIsEstimatingPrice(true);
    try {
      const { data, error } = await supabase.functions.invoke('estimate-toy-price', {
        body: {
          imageData: formData.image,
          title: formData.title,
          description: formData.description,
          condition: formData.condition,
          category: formData.category
        }
      });

      if (error) throw error;

      if (data?.price && data?.report) {
        setPriceEstimate({
          price: data.price,
          report: data.report
        });
        setFormData(prev => ({ ...prev, price: data.price.toString() }));
        setShowPriceReport(true);
        toast({
          title: "🎯 Prisestimat klart!",
          description: `AI foreslår ${data.price} kr basert på markedspris`,
        });
      }
    } catch (error) {
      console.error('Price estimate error:', error);
      toast({
        title: "Kunne ikke estimere pris",
        description: "Prøv igjen senere",
        variant: "destructive"
      });
    } finally {
      setIsEstimatingPrice(false);
    }
  };
  const totalSteps = 6;
  // What Bamse says on each step (read aloud for small children).
  const STEP_SPEECH = [
    "Ta et bilde av leken din. Trykk på den store knappen!",
    "Hva heter leken? Bamse skriver et forslag. Vent litt, eller skriv selv.",
    "Hva slags leke er det? Trykk på bildet som passer.",
    "Hvor fin er leken? Trykk på en av knappene.",
    "Vil du bytte, selge eller gi bort leken? Trykk på det du vil.",
    "Nesten ferdig! Hvor er leken? Trykk på knappen, så finner vi stedet.",
  ];
  const LISTING_TYPES: { id: "swap" | "sell" | "giveaway"; icon: Icon3DName; label: string; hint: string; tint: string }[] = [
    { id: "swap", icon: "swap", label: "Bytte", hint: "mot en annen leke", tint: "bg-sky-50" },
    { id: "sell", icon: "coin", label: "Selge", hint: "for coins", tint: "bg-amber-50" },
    { id: "giveaway", icon: "gift", label: "Gi bort", hint: "til noen som vil ha den", tint: "bg-rose-50" },
  ];
  const WIZARD_STEPS: { icon: Icon3DName; title: string }[] = [
    { icon: "camera", title: "Bilde" },
    { icon: "pencil", title: "Navn" },
    { icon: "teddy", title: "Type" },
    { icon: "star", title: "Tilstand" },
    { icon: "handshake", title: "Bytte eller selge" },
    { icon: "pin", title: "Sted" },
  ];
  const progress = step / totalSteps * 100;
  useEffect(() => {
    say(STEP_SPEECH[step - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  const conditions = [{
    id: "som ny",
    label: "Som ny",
    emoji: "🌟"
  }, {
    id: "veldig god",
    label: "Veldig god",
    emoji: "😊"
  }, {
    id: "god",
    label: "God",
    emoji: "👍"
  }, {
    id: "ok",
    label: "OK",
    emoji: "👌"
  }, {
    id: "defekt",
    label: "Defekt",
    emoji: "🔧"
  }];
  const handleNext = () => {
    if (step === 1 && !formData.image) {
      toast({
        title: "Vennligst last opp et bilde",
        variant: "destructive"
      });
      return;
    }
    // Studio photo may still be finishing – that's fine, it swaps in by itself.
    if (step === 2 && isAnalyzing && !writeSelf) {
      toast({
        title: "AI jobber fortsatt! ⏳",
        description: "Vent til beskrivelsen er ferdig generert",
        variant: "destructive"
      });
      return;
    }
    if (step === 2 && (!formData.title || !formData.description)) {
      toast({
        title: "Vennligst fyll ut alle felt",
        variant: "destructive"
      });
      return;
    }
    if (step === 3 && !formData.category) {
      toast({
        title: "Vennligst velg en kategori",
        variant: "destructive"
      });
      return;
    }
    if (step === 4 && !formData.condition) {
      toast({
        title: "Vennligst velg tilstand",
        variant: "destructive"
      });
      return;
    }
    if (step === 5 && formData.listingTypes.includes("sell") && !(Number(formData.price) > 0)) {
      toast({
        title: "Skriv en pris",
        variant: "destructive"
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
        setFormData({
          ...formData,
          image: imageData
        });
        setProcessedImages({
          original: imageData,
          backgroundRemoved: null,
          enhanced: null
        });
        setSelectedImageVersion('original');
        setMagicResults({ original: imageData });
        setMagicSelected("original");
        cutoutRef.current = null;
        // Make a studio photo automatically and start writing the text right away,
        // so both are ready (or nearly) when the child taps Neste.
        handleMagic("studio", imageData, true);
        startDescribe(imageData);
      };
      reader.readAsDataURL(file);
    }
  };
  // Detect if user is on mobile device (iPhone/Safari)
  const isMobileDevice = () => {
    return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  };

  const resizeImageForAI = async (imageData: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const startTime = Date.now();
      
      // Timeout for image loading (10 seconds for mobile)
      const timeout = setTimeout(() => {
        console.error('Image loading timeout after 10 seconds');
        reject(new Error('Image loading timeout'));
      }, 10000);
      
      img.onload = () => {
        clearTimeout(timeout);
        const loadTime = Date.now() - startTime;
        console.log(`✅ Image loaded in ${loadTime}ms, size: ${img.width}x${img.height}`);
        
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            console.error('Failed to get canvas context');
            resolve(imageData);
            return;
          }

          // Use smaller dimensions for mobile (1024px) vs desktop (1536px)
          const maxDimension = isMobileDevice() ? 1024 : 1536;
          let width = img.width;
          let height = img.height;

          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
            console.log(`📐 Resizing from ${img.width}x${img.height} to ${width}x${height}`);
          }

          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          
          // Use lower quality (0.6) for AI to reduce payload size
          const resizedData = canvas.toDataURL('image/jpeg', 0.6);
          const sizeInMB = (resizedData.length * 0.75 / 1024 / 1024).toFixed(2); // Estimate base64 size
          console.log(`💾 Resized image size: ~${sizeInMB}MB`);
          
          // Validate size (max 5MB base64)
          if (resizedData.length > 5 * 1024 * 1024 * 1.33) { // 5MB with base64 overhead
            console.error('Image too large after resizing');
            reject(new Error('Image file too large'));
            return;
          }
          
          // Clean up
          URL.revokeObjectURL(img.src);
          
          resolve(resizedData);
        } catch (error) {
          console.error('Error resizing image:', error);
          resolve(imageData); // Fallback to original
        }
      };
      
      img.onerror = () => {
        clearTimeout(timeout);
        console.error('Failed to load image');
        reject(new Error('Failed to load image'));
      };
      
      img.src = imageData;
    });
  };

  const autoEnhanceImage = async (file: File, originalImageData: string) => {
    setIsEnhancing(true);
    setEnhancementError(null);
    const processStartTime = Date.now();
    
    try {
      console.log('🚀 Starting auto-enhancement process...');
      console.log(`📱 Device: ${isMobileDevice() ? 'Mobile' : 'Desktop'}`);
      console.log(`🌐 Connection: ${(navigator as any).connection?.effectiveType || 'unknown'}`);

      // Step 1: Background handling (skip heavy removal on mobile)
      console.log('⏳ Step 1/3: Preparing image...');
      let backgroundRemovedImage: string;
      if (isMobileDevice()) {
        console.log('📵 Mobile detected: Skipping background removal for performance');
        backgroundRemovedImage = originalImageData;
      } else {
        const step1Start = Date.now();
        const img = await loadImage(file);
        const backgroundRemovedBlob = await removeBackground(img);
        console.log(`✅ Background removed in ${Date.now() - step1Start}ms`);

        const reader = new FileReader();
        backgroundRemovedImage = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(backgroundRemovedBlob);
        });
        
        setProcessedImages(prev => ({
          ...prev,
          backgroundRemoved: backgroundRemovedImage
        }));
      }

      // Step 2: Resize image for AI processing
      console.log('⏳ Step 2/3: Resizing image for AI...');
      const step2Start = Date.now();
      let resizedImage: string;
      try {
        resizedImage = await resizeImageForAI(backgroundRemovedImage);
        console.log(`✅ Image resized in ${Date.now() - step2Start}ms`);
      } catch (resizeError) {
        console.error('❌ Resize failed:', resizeError);
        
        // If image is too large, fail gracefully
        if (resizeError instanceof Error && resizeError.message === 'Image file too large') {
          throw new Error('Bildet er for stort. Prøv å ta et mindre bilde.');
        }
        
        // For other resize errors, use background removed image
        console.log('⚠️ Using background removed image as fallback');
        resizedImage = backgroundRemovedImage;
      }

      // Step 3: Enhance with AI (with extended timeout for mobile)
      console.log('⏳ Step 3/3: Enhancing with AI...');
      const step3Start = Date.now();
      
      // Use longer timeout for mobile devices (60s vs 40s)
      const timeoutDuration = isMobileDevice() ? 60000 : 40000;
      console.log(`⏰ AI timeout set to ${timeoutDuration / 1000}s`);
      
      const enhancePromise = supabase.functions.invoke('enhance-toy-image', {
        body: {
          imageData: resizedImage
        }
      });
      
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => {
          console.error(`❌ Enhancement timeout after ${timeoutDuration / 1000}s`);
          reject(new Error('Enhancement timeout'));
        }, timeoutDuration)
      );
      
      const {
        data,
        error
      } = (await Promise.race([enhancePromise, timeoutPromise])) as any;
      
      if (error) {
        console.error('❌ Enhancement API error:', error);
        throw error;
      }
      if (data?.error) {
        console.error('❌ Enhancement data error:', data.error);
        throw new Error(data.error);
      }
      if (data?.enhancedImage) {
        console.log(`✅ AI enhancement complete in ${Date.now() - step3Start}ms`);
        
        // Sjekk om dette er en fallback
        if (data.fallback) {
          console.log('⚠️ Using original image (AI not available in region)');
          // Ikke vis feilmelding, bare behold original
          setSelectedImageVersion('original');
          toast({
            title: "Originalbildet er klart! 📸",
            description: "AI-studio ikke tilgjengelig akkurat nå, men bildet ditt fungerer perfekt!"
          });
        } else {
          console.log(`🎉 Total process time: ${Date.now() - processStartTime}ms`);
          
          setProcessedImages(prev => ({
            ...prev,
            enhanced: data.enhancedImage
          }));

          // Auto-select enhanced version as default
          setSelectedImageVersion('enhanced');
          setFormData(prev => ({
            ...prev,
            image: data.enhancedImage
          }));
          
          toast({
            title: "✨ Studio-bilde klart!",
            description: "Wow! Se hvor kult det ble! Studio-versjonen er valgt som hoved bildet 🎨"
          });
        }
      } else {
        console.error('❌ No enhanced image in response');
        throw new Error('Ugyldig respons fra AI');
      }
    } catch (error) {
      console.error('❌ Auto enhancement error:', error);
      const totalTime = Date.now() - processStartTime;
      console.log(`⏱️ Failed after ${totalTime}ms`);
      
      const errorMessage = error instanceof Error ? error.message : "Kunne ikke forbedre bildet";
      setEnhancementError(errorMessage);
      
      // Keep original image selected and functional
      setSelectedImageVersion('original');
      setFormData(prev => ({
        ...prev,
        image: originalImageData
      }));
      
      // Ikke vis error toast for region-blokkering (håndtert av edge function nå)
      if (!errorMessage.includes('region') && !errorMessage.includes('country') && !errorMessage.includes('available')) {
        // Show specific error messages
        let userMessage = "Ikke noe problem! Originalbildet fungerer helt fint 😊";
        
        if (errorMessage.includes('timeout')) {
          userMessage = isMobileDevice() 
            ? "Dette tok litt for lang tid. Prøv med bedre nettforbindelse 📶" 
            : "AI tok for lang tid. Originalbildet fungerer fint 😊";
        } else if (errorMessage.includes('too large')) {
          userMessage = "Bildet er for stort. Prøv å ta et mindre bilde eller komprimer det først 📸";
        } else if (errorMessage.includes('network') || errorMessage.includes('fetch')) {
          userMessage = "Nettverksfeil. Sjekk internett-forbindelsen din 🌐";
        }
        
        toast({
          title: "AI-studio ikke tilgjengelig",
          description: userMessage,
          variant: "default"
        });
      }
    } finally {
      setIsEnhancing(false);
      setUploadTime(null);
    }
  };
  // Kid-friendly AI photo magic: remove background, fun background or studio photo.
  // Free, self-hosted photo magic: rembg on our server cuts out the toy, the app builds the studio look.
  const cutoutRef = useRef<{ src: string; cut: string } | null>(null);

  const downscale = (src: string, max = 1600) =>
    new Promise<string>((resolve) => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * k);
        c.height = Math.round(img.height * k);
        c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.9));
      };
      img.onerror = () => resolve(src);
      img.src = src;
    });

  const getCutout = async (original: string) => {
    if (cutoutRef.current?.src === original) return cutoutRef.current.cut;
    // iPhone: Apple's own subject lifting on the device – best edges, ~1 s, free.
    if (Capacitor.isNativePlatform()) {
      try {
        const { image } = await SubjectLift.lift({ image: await downscale(original) });
        const cut = await cleanCutout(image, { refine: false }).catch(() => image);
        cutoutRef.current = { src: original, cut };
        return cut;
      } catch (e) {
        console.warn("On-device cut-out not available, using server", e);
      }
    }
    // Send raw JPEG bytes (no base64): the server just streams them to rembg and back.
    const photo = await (await fetch(await downscale(original))).blob();
    const { data: { session } } = await supabase.auth.getSession();
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
    const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/remove-background`, {
      method: "POST",
      headers: { "Content-Type": "image/jpeg", apikey: key, Authorization: `Bearer ${session?.access_token || key}` },
      body: await photo.arrayBuffer(),
    });
    if (!resp.ok) {
      let msg = `Bakgrunnsfjerning feilet (${resp.status})`;
      try { msg = (await resp.json())?.error || msg; } catch { /* not json */ }
      throw new Error(msg);
    }
    const data = await resp.blob();
    if (!data.size) throw new Error("Ingen utklipp fra serveren");
    const raw = URL.createObjectURL(new Blob([data], { type: "image/png" }));
    const cut = await cleanCutout(raw).catch(() => raw);
    cutoutRef.current = { src: original, cut };
    return cut;
  };

  const handleMagic = async (mode: MagicMode, originalOverride?: string, quiet = false) => {
    const original = originalOverride || magicResults.original;
    if (!original) return;
    const cached = originalOverride ? undefined : magicResults[mode];
    if (cached || mode === "original") {
      setMagicSelected(mode);
      setFormData(prev => ({ ...prev, image: cached || original }));
      return;
    }
    setMagicBusy(mode);
    setIsEnhancing(true);
    try {
      const cut = await getCutout(original);
      const result = mode === "remove_bg" ? await trimCutout(cut) : await composeStudioPhoto(cut, mode === "fun" ? "fun" : "studio");
      setMagicResults(prev => ({ ...prev, original, [mode]: result }));
      setMagicSelected(mode);
      setProcessedImages(prev => ({ ...prev, enhanced: result }));
      setFormData(prev => ({ ...prev, image: result }));
      if (!quiet) {
        try { playRetroHappySound(); } catch { /* sound is optional */ }
        toast({ title: "Tadaa! ✨", description: "Se så proft bildet ble!" });
      }
    } catch (err) {
      console.error("Magic photo error:", err);
      toast({
        title: "Fikk ikke til magien denne gangen",
        description: err instanceof Error ? err.message : "Originalbildet fungerer fint.",
      });
    } finally {
      setMagicBusy(null);
      setIsEnhancing(false);
    }
  };

  const handleEnhanceImage = async () => {
    if (!formData.image || !imageFile) {
      toast({
        title: "Mangler bilde",
        description: "Last opp et bilde først",
        variant: "destructive"
      });
      return;
    }
    setIsEnhancing(true);
    try {
      // Step 1: Remove background
      toast({
        title: "Fjerner bakgrunn...",
        description: "Dette kan ta noen sekunder"
      });
      const img = await loadImage(imageFile);
      const backgroundRemovedBlob = await removeBackground(img);

      // Convert blob to base64 (or skip background removal on mobile)
      let backgroundRemovedImage: string;
      if (isMobileDevice()) {
        console.log('📵 Mobile detected: Skipping background removal for performance');
        backgroundRemovedImage = formData.image as string;
      } else {
        // Convert blob to base64
        const reader = new FileReader();
        backgroundRemovedImage = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(backgroundRemovedBlob);
        });
        setProcessedImages((prev) => ({
          ...prev,
          backgroundRemoved: backgroundRemovedImage,
        }));
      }

      // Step 2: Enhance with AI
      toast({
        title: "Lager studio-versjon...",
        description: "AI jobber med bildet ditt"
      });
      const {
        data,
        error
      } = await supabase.functions.invoke('enhance-toy-image', {
        body: {
          imageData: backgroundRemovedImage
        }
      });
      if (error) throw error;
      if (data?.error) {
        throw new Error(data.error);
      }
      if (data?.enhancedImage) {
        setProcessedImages(prev => ({
          ...prev,
          enhanced: data.enhancedImage
        }));
        toast({
          title: "✨ Bildeforbedring fullført!",
          description: "Velg hvilken versjon du vil bruke"
        });
      } else {
        throw new Error('Ugyldig respons fra AI');
      }
    } catch (error) {
      console.error('Image enhancement error:', error);
      toast({
        title: "Kunne ikke forbedre bildet",
        description: error instanceof Error ? error.message : "Prøv igjen senere",
        variant: "destructive"
      });
    } finally {
      setIsEnhancing(false);
    }
  };
  const handleSelectImageVersion = (version: 'original' | 'enhanced') => {
    setSelectedImageVersion(version);
    const selectedImage = version === 'original' ? processedImages.original : processedImages.enhanced;
    if (selectedImage) {
      setFormData({
        ...formData,
        image: selectedImage
      });
    }
  };
  // Description is started as soon as the photo is added; step 2 just waits for it.
  const describeRef = useRef<{ src: string; text: string; promise: Promise<ToyDescription> } | null>(null);
  const startDescribe = (src: string) => {
    if (describeRef.current?.src === src) return describeRef.current.promise;
    const entry = { src, text: "", promise: Promise.resolve(null as unknown as ToyDescription) };
    entry.promise = describeToy(src, (soFar) => {
      entry.text = soFar;
      if (describeRef.current === entry) setLiveDesc(partialDescription(soFar));
    });
    entry.promise.catch(() => {
      if (describeRef.current === entry) describeRef.current = null; // allow a retry
    });
    describeRef.current = entry;
    setLiveDesc("");
    return entry.promise;
  };

  const handleAIAnalysis = async () => {
    if (!formData.image) {
      toast({
        title: "Mangler bilde",
        description: "Last opp et bilde først for å bruke AI-analyse",
        variant: "destructive"
      });
      return;
    }
    setIsAnalyzing(true);
    try {
      // Free: local vision model on our own server (no paid AI API). Streams text as it writes.
      const data: any = await startDescribe(magicResults.original || formData.image);
      // Match the suggested category to a real category name.
      const names = (categories as any[]).map((c: any) => String(c.name));
      const match = { name: matchCategory(String(data.category || ""), names) || matchCategory(`${data.title} ${data.description}`, names) };
      if (data?.title && data?.description) {
        // Never overwrite what the child has typed themselves.
        const own = writeSelfRef.current;
        setFormData((f: any) => ({
          ...f,
          title: own && f.title ? f.title : data.title,
          description: own && f.description ? f.description : data.description,
          category: f.category || match?.name || "",
          ...(data.estimatedNewPrice ? { estimatedPrice: data.estimatedNewPrice.toString() } : {})
        }));
        if (!own) {
          toast({
            title: "Bamse har skrevet for deg!",
            description: "Sjekk teksten, og endre hvis du vil."
          });
          say("Bamse har skrevet et forslag. Sjekk at det stemmer.");
        }
      } else {
        throw new Error('Ugyldig respons fra AI');
      }
    } catch (error) {
      console.error('AI analysis error:', error);
      toast({
        title: "Bamse klarte ikke å skrive denne gangen",
        description: "Skriv navnet på leken selv – det går fint!",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  const handleAdditionalImagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const totalImages = additionalImages.length + files.length;
    if (totalImages > 19) {
      // Max 19 additional images (20 total including main)
      toast({
        title: "For mange bilder",
        description: `Du kan laste opp maks 20 bilder totalt. Du har ${additionalImages.length} allerede.`,
        variant: "destructive"
      });
      return;
    }
    setAdditionalImages(prev => [...prev, ...files]);
    toast({
      title: "Bilder lagt til! 📸",
      description: `${files.length} ${files.length === 1 ? 'bilde' : 'bilder'} lagt til`
    });
  };
  const removeAdditionalImage = (index: number) => {
    setAdditionalImages(prev => prev.filter((_, i) => i !== index));
  };
  const handleSubmit = async (): Promise<string | null> => {
    if (!user) {
      toast({
        title: "Ikke logget inn",
        description: "Du må logge inn for å legge ut annonser",
        variant: "destructive"
      });
      navigate("/auth");
      return null;
    }
    if (!formData.image) {
      toast({
        title: "Mangler bilde",
        description: "Vennligst last opp et bilde",
        variant: "destructive"
      });
      return null;
    }
    if (!formData.title || !formData.description) {
      toast({
        title: "Mangler informasjon",
        description: "Tittel og beskrivelse må fylles ut",
        variant: "destructive"
      });
      return null;
    }
    if (!formData.category) {
      toast({
        title: "Mangler kategori",
        description: "Vennligst velg en kategori",
        variant: "destructive"
      });
      return null;
    }
    if (!formData.condition) {
      toast({
        title: "Mangler tilstand",
        description: "Vennligst velg tilstand på leken",
        variant: "destructive"
      });
      return null;
    }
    if (!formData.location) {
      toast({
        title: "Mangler lokasjon",
        description: "Vennligst angi hvor du er",
        variant: "destructive"
      });
      return null;
    }
    if (formData.listingTypes.includes("sell") && !formData.price) {
      toast({
        title: "Mangler pris",
        description: "Vennligst angi en pris",
        variant: "destructive"
      });
      return null;
    }

    // Zod validering (sikker/robust)
    const validation = listingSubmitSchema.safeParse({
      title: formData.title,
      description: formData.description,
      category: formData.category,
      condition: formData.condition,
      location: formData.location,
      listingTypes: formData.listingTypes,
      price: formData.price,
    });
    if (!validation.success) {
      const msg = validation.error.errors?.[0]?.message || "Ugyldig data";
      toast({ title: "Sjekk feltene", description: msg, variant: "destructive" });
      return null;
    }

    setIsSubmitting(true);
    try {
      // Convert base64 image to blob for the main image
      const base64Image = formData.image;
      const base64Response = await fetch(base64Image);
      const blob = await base64Response.blob();

      // Upload main image (selected version - studio or original)
      const mainFileName = `${user.id}/${Date.now()}_main.png`;
      const {
        error: mainUploadError
      } = await supabase.storage.from('listing-images').upload(mainFileName, blob);
      if (mainUploadError) throw mainUploadError;

      // Get public URL for main image
      const {
        data: {
          publicUrl: mainPublicUrl
        }
      } = supabase.storage.from('listing-images').getPublicUrl(mainFileName);

      // Upload additional images
      const additionalImageUrls: string[] = [];
      for (let i = 0; i < additionalImages.length; i++) {
        const file = additionalImages[i];
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}/${Date.now()}_${i + 1}.${fileExt}`;
        const {
          error: uploadError
        } = await supabase.storage.from('listing-images').upload(fileName, file);
        if (uploadError) {
          console.error('Error uploading additional image:', uploadError);
          continue; // Skip this image but continue with others
        }
        const {
          data: {
            publicUrl
          }
        } = supabase.storage.from('listing-images').getPublicUrl(fileName);
        additionalImageUrls.push(publicUrl);
      }

      // Combine all image URLs with main image first
      const allImageUrls = [mainPublicUrl, ...additionalImageUrls];

      // Determine listing_type and additional_option based on selections
      const hasSwap = formData.listingTypes.includes("swap");
      const hasSell = formData.listingTypes.includes("sell");
      const hasGiveaway = formData.listingTypes.includes("giveaway");
      
      let listingType = 'swap'; // Default
      let additionalOption = null;
      
      if (hasSwap && hasSell) {
        listingType = 'swap';
        additionalOption = 'sell';
      } else if (hasSwap && hasGiveaway) {
        listingType = 'swap';
        additionalOption = 'giveaway';
      } else if (hasSell) {
        listingType = 'sell';
        additionalOption = null;
      } else if (hasGiveaway) {
        listingType = 'giveaway';
        additionalOption = null;
      }
      
      // Insert listing into database
      const {
        data: insertData,
        error: insertError
      } = await (async () => {
        // Coordinates for the map (looked up from the place text; never blocks publishing for long).
        const pos = await Promise.race([geocodePlace(formData.location || ""), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
        return supabase.from('listings').insert({
        user_id: user.id,
        title: formData.title,
        description: formData.description,
        category: formData.category,
        extra_categories: extraCategories,
        condition: formData.condition,
        listing_type: listingType,
        additional_option: additionalOption,
        price: hasSell ? parseFloat(formData.price) : null,
        location: formData.location,
        latitude: pos?.lat ?? null,
        longitude: pos?.lng ?? null,
        images: allImageUrls,
        status: 'active', // Always published immediately
        ...(swapDayId ? { swap_day_id: swapDayId } : {})
      } as any).select().single();
      })();
      
      if (insertError) throw insertError;
      
      // Play happy retro sound
      playRetroHappySound();
      
      // Return listing ID for success page
      return insertData?.id || null;
    } catch (error) {
      console.error("Error creating listing:", error);
      const errMsg = (error as any)?.message || (error as any)?.error_description || "Kunne ikke publisere annonsen. Prøv igjen.";
      toast({
        title: "Feil",
        description: errMsg,
        variant: "destructive"
      });
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handlePublishClick = async () => {
    const listingId = await handleSubmit();
    if (listingId) {
      navigate(swapDay ? `/byttedag/${swapDay.join_code}` : `/listing-success/${listingId}`);
    }
  };
  return <div className="min-h-screen bg-background pb-40">
      {/* Compact Header */}
      <div className="app-wizard-header app-header px-3 pt-2 pb-3 sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Button size="icon" variant="ghost" onClick={handleBack} aria-label="Tilbake" className="app-header-btn h-11 w-11 rounded-full bg-transparent">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-extrabold leading-tight">Legg ut en leke</h1>
            <p className="app-header-muted text-xs">Steg {step} av {totalSteps} · {WIZARD_STEPS[step - 1].title}</p>
          </div>
          <ReadAloudButton text={STEP_SPEECH[step - 1]} className="app-header-btn bg-transparent" />
        </div>
        <ol className="mt-3 flex items-center gap-1.5" aria-label="Steg">
          {WIZARD_STEPS.map((ws, i) => (
            <li key={ws.title} className="flex-1">
              <div
                aria-current={i + 1 === step ? "step" : undefined}
                className={`relative grid h-11 place-items-center rounded-2xl transition-all ${i + 1 < step ? "bg-primary/15" : i + 1 === step ? "bg-secondary shadow-sm scale-105" : "bg-muted opacity-60 grayscale"}`}
              >
                <Icon3D name={ws.icon} size={28} />
                {i + 1 < step && <span aria-hidden="true" className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">✓</span>}
                <span className="sr-only">{ws.title}</span>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {swapDay && (
        <div className="mx-3 mt-3 flex items-center gap-3 rounded-[14px] bg-[hsl(var(--sun-soft))] px-4 py-2.5">
          <span className="text-2xl" aria-hidden="true">🏫</span>
          <span className="min-w-0">
            <span className="block text-xs text-muted-foreground">Legges ut til byttedagen</span>
            <span className="block truncate text-sm font-bold">{swapDay.title} · {swapDay.school_name}</span>
          </span>
        </div>
      )}
      <div className="p-3">
        {/* Step 1: Photo Upload */}
        {step === 1 && <Card className="app-wizard-panel p-4 border-none shadow-none bg-transparent space-y-3">
            <div>
              <h2 className="text-2xl font-extrabold mb-1">{formData.image ? "Så fin leke!" : "Ta et bilde av leken"}</h2>
              <p className="text-sm text-muted-foreground">
                {formData.image ? (magicBusy ? "Vent litt – vi gjør bildet fint." : "Så fint! Trykk Neste.") : "Legg leken på gulvet eller bordet, i godt lys."}
              </p>
            </div>
            
            <GuidedCamera open={cameraOpen} onClose={() => setCameraOpen(false)} onPickFile={() => document.getElementById('main-photo-input')?.click()} onCapture={(f) => handleImageUpload({ target: { files: [f] } } as any)} />
            <label className={formData.image ? "hidden" : "block"} onClick={(e) => { if (navigator.mediaDevices?.getUserMedia && (e.target as HTMLElement).tagName !== 'INPUT') { e.preventDefault(); setCameraOpen(true); } }}>
              <input id="main-photo-input" type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              <div className="app-wizard-photo relative aspect-square overflow-hidden rounded-[28px] cursor-pointer flex items-center justify-center bg-[hsl(var(--sky-soft))] active:scale-[0.99] transition-transform">
                <span aria-hidden="true" className="absolute -top-10 -left-10 h-40 w-40 rounded-full bg-secondary/70" />
                <span aria-hidden="true" className="absolute -bottom-12 -right-8 h-48 w-48 rounded-full bg-[hsl(var(--peach-soft))]" />
                <div className="relative text-center px-6">
                  <div className="relative mx-auto mb-3 h-28 w-28">
                    {/* Rings rippling out: "tap here" */}
                    <span aria-hidden="true" className="tap-ripple absolute inset-0 rounded-full" />
                    <span aria-hidden="true" className="tap-ripple tap-ripple-2 absolute inset-0 rounded-full" />
                    <div className="tap-bob relative grid h-28 w-28 place-items-center rounded-full bg-card shadow-[0_10px_24px_hsl(var(--primary)/0.25)]">
                      <Icon3D name="camera" size={76} />
                    </div>
                    <span aria-hidden="true" className="cta-hand absolute -bottom-4 -right-3 text-4xl">👆</span>
                  </div>
                  <p className="text-xl font-extrabold">Trykk her!</p>
                  <p className="text-sm text-muted-foreground">Ta bilde eller velg fra album</p>
                </div>
              </div>
            </label>

            {formData.image && <>
                <MagicPhotoTools results={magicResults} selected={magicSelected} busy={magicBusy} onPick={handleMagic} onChangePhoto={() => document.getElementById('main-photo-input')?.click()} />

                {/* Additional Images Upload */}
                <div className="space-y-2 pt-2 border-t border-muted">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-semibold">Flere bilder (valgfritt)</h3>
                      <p className="text-[10px] text-muted-foreground">Maks 20 bilder totalt</p>
                    </div>
                    <Badge variant="secondary" className="text-xs h-5">{additionalImages.length + 1}/20</Badge>
                  </div>

                  {additionalImages.length < 19 && <label className="block">
                      <input type="file" accept="image/*" multiple onChange={handleAdditionalImagesUpload} className="hidden" />
                      <Button type="button" variant="outline" size="sm" className="w-full h-9 text-xs" onClick={e => e.currentTarget.previousElementSibling?.dispatchEvent(new MouseEvent('click'))}>
                        <Camera className="w-3 h-3 mr-1.5" />
                        Legg til flere bilder
                      </Button>
                    </label>}

                  {additionalImages.length > 0 && <div className="grid grid-cols-3 gap-1.5">
                      {additionalImages.map((file, index) => <div key={index} className="relative aspect-square">
                          <img src={URL.createObjectURL(file)} alt={`Extra ${index + 1}`} className="w-full h-full object-cover rounded-lg border border-muted" />
                          <button type="button" onClick={() => removeAdditionalImage(index)} className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold shadow-md hover:bg-destructive/90">
                            ×
                          </button>
                        </div>)}
                    </div>}
                </div>
              </>}
          </Card>}

        {/* Step 2: Title & Description */}
        {step === 2 && <Card className="app-wizard-panel p-3 border-none shadow-lg space-y-3">
            <div>
              <h2 className="text-2xl font-extrabold mb-1 flex items-center gap-2"><Icon3D name="pencil" size={32} /> Hva heter leken?</h2>
              <p className="text-xs text-muted-foreground">
                {isAnalyzing && !writeSelf ? "Bamse skriver et forslag. Vent litt, eller skriv selv." : writeSelf && !formData.title ? "Skriv navnet på leken, og litt om den." : "Sjekk at det stemmer, og endre hvis du vil."}
              </p>
            </div>

            {isAnalyzing && !writeSelf && <>
                <AIWritingAnimation image={processedImages.enhanced || processedImages.original} />
                {liveDesc && <p className="rounded-2xl bg-muted p-4 text-base leading-relaxed">{liveDesc}<span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-primary align-middle" /></p>}
                <button type="button" onClick={() => { setWriteSelf(true); say("Skriv navnet på leken, og litt om den."); }}
                  className="mx-auto flex items-center gap-2 rounded-full bg-background px-5 py-3 text-base font-bold ring-1 ring-border shadow-sm active:scale-95">
                  <Icon3D name="pencil" size={24} /> Jeg vil skrive selv
                </button>
              </>}
            {isAnalyzing && writeSelf && <p className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-2.5 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Bamse skriver fortsatt. Det du skriver selv blir stående.
              </p>}

            {(!isAnalyzing || writeSelf) && <>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Tittel *
                  </label>
                  <Input placeholder="F.eks. LEGO City Politistasjon" value={formData.title} onChange={e => setFormData({
              ...formData,
              title: e.target.value
            })} className="h-9 text-sm" />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-sm font-semibold">Beskrivelse *</label>
                    <button type="button" onClick={() => setDescFull(true)} className="flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-bold active:scale-95">
                      <Maximize2 className="w-3.5 h-3.5" /> Fullskjerm
                    </button>
                  </div>
                  <Textarea placeholder="Fortell litt om leken... Er alle deler med? Hva er spesielt?" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="min-h-[32vh] text-base leading-relaxed rounded-2xl p-4" />
                </div>
                {descFull && <div className="fixed inset-0 z-[100] bg-background flex flex-col animate-fade-in">
                  <div className="flex items-center justify-between p-4 border-b border-border">
                    <span className="text-lg font-bold">Beskrivelse</span>
                    <button type="button" onClick={() => setDescFull(false)} className="flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-2 font-bold">
                      <Minimize2 className="w-4 h-4" /> Ferdig
                    </button>
                  </div>
                  <textarea autoFocus value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="flex-1 w-full resize-none bg-background p-5 text-lg leading-relaxed text-foreground outline-none" placeholder="Fortell litt om leken..." />
                  <p className="px-5 py-3 text-xs text-muted-foreground border-t border-border">{formData.description.length} tegn</p>
                </div>}
              </>}
          </Card>}

        {/* Step 3: Category */}
        {step === 3 && <Card className="app-wizard-panel p-3 border-none shadow-lg">
            <h2 className="text-2xl font-extrabold mb-0.5 flex items-center gap-2"><Icon3D name="teddy" size={32} /> Hva slags leke er det?</h2>
            <p className="text-xs text-muted-foreground mb-3">
              {autoCategory && formData.category === autoCategory
                ? <>Bamse valgte <b className="text-foreground">{autoCategory}</b> ut fra bildet. Trykk på et annet bilde hvis det passer bedre.</>
                : "Trykk på bildet som passer best. Du kan velge flere – den første blir hovedkategori."}
            </p>

            <CategoryPicker categories={categories as any} selected={[formData.category, ...extraCategories].filter(Boolean)} onChange={(sel) => { setFormData({ ...formData, category: sel[0] || "" }); setExtraCategories(sel.slice(1)); }} />
          </Card>}

        {/* Step 4: Condition */}
        {step === 4 && <Card className="app-wizard-panel p-3 border-none shadow-lg">
            <h2 className="text-2xl font-extrabold mb-1 flex items-center gap-2"><Icon3D name="star" size={32} /> Hvor fin er den?</h2>
            <p className="text-xs text-muted-foreground mb-3">
              Vær ærlig, da blir byttene bedre!
            </p>

            <div className="space-y-2">
              {conditions.map(condition => <Card key={condition.id} className={`min-h-[64px] px-4 py-3 rounded-[20px] cursor-pointer transition-all border-2 flex items-center gap-3 active:scale-[0.98] ${formData.condition === condition.id ? "border-primary bg-primary/10 shadow-md" : "border-transparent bg-muted hover:border-primary/40"}`} onClick={() => setFormData({
            ...formData,
            condition: condition.id
          })}>
                  <Icon3D name={emojiIcon(condition.emoji)} size={40} />
                  <p className="font-bold flex-1 text-base">{condition.label}</p>
                  {formData.condition === condition.id && <Check className="w-6 h-6 text-primary" />}
                </Card>)}
            </div>
          </Card>}

        {/* Step 5: Price & Location */}
        {/* Step 5: Swap, sell or give away */}
        {step === 5 && <Card className="app-wizard-panel p-4 border-none shadow-lg space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold mb-0.5">Hva vil du gjøre med leken?</h2>
              <p className="text-sm text-muted-foreground">Du kan velge flere, men ikke både selge og gi bort</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {LISTING_TYPES.map((t, i) => {
                const on = formData.listingTypes.includes(t.id);
                return (
                  <button key={t.id} type="button" onClick={() => handleListingTypeToggle(t.id)}
                    aria-pressed={on}
                    style={{ animationDelay: `${i * 60}ms` }}
                    className={`relative flex flex-col items-center rounded-3xl px-2 pt-4 pb-3 animate-fade-in transition-all duration-300 active:scale-95 ${t.tint} ${on ? "ring-[3px] ring-primary shadow-xl -translate-y-0.5" : "ring-1 ring-border opacity-80 hover:opacity-100"}`}>
                    <Icon3D name={t.icon} size={64} className={`transition-transform duration-500 ${on ? "scale-110 animate-bounce-subtle" : "grayscale-[35%]"}`} />
                    <span className="mt-2 text-base font-extrabold text-foreground">{t.label}</span>
                    <span className="text-[11px] leading-tight text-muted-foreground text-center">{t.hint}</span>
                    {on && <span className="absolute top-2 right-2 grid w-6 h-6 place-items-center rounded-full bg-primary text-primary-foreground shadow animate-scale-in">
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    </span>}
                  </button>
                );
              })}
            </div>

            {formData.listingTypes.includes("sell") && <div className="rounded-3xl bg-muted/60 p-4 space-y-3 animate-fade-in">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="listing-price" className="text-sm font-bold flex items-center gap-1.5"><Icon3D name="coin" size={22} /> Hvor mye vil du ha?</label>
                  <Button type="button" size="sm" variant="outline" onClick={handleAIPriceEstimate} disabled={isEstimatingPrice || !formData.image} className="h-8 rounded-full text-xs px-3">
                    {isEstimatingPrice ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Bamse tenker</> : <><Sparkles className="w-3.5 h-3.5 mr-1" />Foreslå pris</>}
                  </Button>
                </div>
                <div className="relative">
                  <Input id="listing-price" type="number" inputMode="numeric" placeholder="100" value={formData.price}
                    onChange={e => setFormData({ ...formData, price: e.target.value })} required
                    className="h-14 rounded-2xl pr-12 text-2xl font-extrabold tabular-nums" />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">kr</span>
                </div>
                {formData.price && <p className="text-xs text-muted-foreground">Andre ser den som <span className="font-semibold text-foreground tabular-nums">{formData.price} coins</span></p>}
                {priceEstimate && <div className="rounded-2xl bg-background p-3 ring-1 ring-border animate-fade-in">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-muted-foreground">Bamse foreslår</p>
                        <p className="text-lg font-extrabold tabular-nums">{priceEstimate.price} kr</p>
                      </div>
                      <div className="flex gap-1.5">
                        <Button type="button" size="sm" className="h-8 rounded-full text-xs" onClick={() => setFormData({ ...formData, price: String(priceEstimate.price) })}>Bruk</Button>
                        <Button type="button" size="sm" variant="ghost" className="h-8 rounded-full text-xs" onClick={() => setShowPriceReport(!showPriceReport)}>{showPriceReport ? "Skjul" : "Hvorfor?"}</Button>
                      </div>
                    </div>
                    {showPriceReport && <p className="mt-2 border-t border-border pt-2 text-xs text-muted-foreground whitespace-pre-wrap">{priceEstimate.report}</p>}
                  </div>}
              </div>}
          </Card>}

        {/* Step 6: Where is the toy */}
        {step === 6 && <Card className="app-wizard-panel p-4 border-none shadow-lg space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold mb-0.5">Hvor er leken?</h2>
              <p className="text-sm text-muted-foreground">Andre ser bare området, ikke adressen din</p>
            </div>

            {/* The toy on a little map */}
            <div className="relative overflow-hidden rounded-3xl bg-[#e6f0e8] ring-1 ring-border" style={{ height: 208 }}>
              <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 400 208" preserveAspectRatio="xMidYMid slice">
                <circle cx="60" cy="50" r="30" fill="#cfe2d3" /><circle cx="345" cy="172" r="40" fill="#cfe2d3" /><circle cx="320" cy="40" r="18" fill="#cfe2d3" />
                <rect x="200" y="150" width="70" height="44" rx="10" fill="#d6e6f4" />
                <path d="M-10 148 C 80 126, 140 178, 230 146 S 360 96, 420 116" stroke="#fff" strokeWidth="16" fill="none" strokeLinecap="round" />
                <path d="M118 -10 C 130 60, 98 124, 140 220" stroke="#fff" strokeWidth="11" fill="none" strokeLinecap="round" />
                <path d="M300 -10 L 278 220" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" />
              </svg>
              {formData.location && <span className="absolute left-1/2 top-[64%] h-10 w-24 -translate-x-1/2 rounded-[50%] bg-primary/25 animate-ping" style={{ animationDuration: "2.4s" }} />}
              <div key={formData.location ? "set" : "empty"} className="absolute left-1/2 top-[8%] -translate-x-1/2 flex flex-col items-center animate-bounce-celebration">
                <div className="rounded-2xl bg-background p-1.5 shadow-xl ring-1 ring-border">
                  {formData.image ? <img src={formData.image} alt="" className="h-24 w-24 rounded-xl object-cover" /> : <Icon3D name="teddy" size={96} />}
                </div>
                <Icon3D name="pin" size={40} className="-mt-3" />
              </div>
              {(formData.location || formData.title) && <span className="absolute left-3 bottom-3 max-w-[70%] truncate rounded-full bg-background/95 px-3 py-1 text-xs font-bold shadow">
                {formData.location ? formData.location.split(",").slice(-1)[0].trim() : formData.title}
              </span>}
            </div>

            <Button type="button" onClick={getCurrentLocation} disabled={isLoadingLocation} className="w-full h-14 rounded-2xl text-base font-extrabold">
              {isLoadingLocation ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" />Finner deg</> : <><MapPin className="w-5 h-5 mr-2" />Bruk der jeg er nå</>}
            </Button>

            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Eller skriv stedet</label>
              <AddressAutocomplete value={formData.location} onChange={value => setFormData({ ...formData, location: value })} placeholder="F.eks. Figgjo" className="h-12 rounded-2xl text-base" />
            </div>

            <p className="flex items-center gap-2 text-xs text-muted-foreground">
              <Icon3D name="heart" size={20} /> Foreldrene dine og admin får beskjed når du legger ut leken
            </p>
          </Card>}

        {/* Action Buttons */}
        <div className="app-wizard-actions fixed inset-x-0 z-20 flex gap-2 px-4 py-3 bg-background/95 backdrop-blur-md border-t border-border">
          {step > 1 && <Button variant="outline" onClick={handleBack} className="flex-1 min-w-0 h-14 px-3 text-base font-bold rounded-full border-2">
              Tilbake
            </Button>}
          <Button onClick={step === totalSteps ? handlePublishClick : handleNext} className="flex-[1.6] min-w-0 h-14 px-4 text-lg font-extrabold rounded-full shadow-lg overflow-hidden" disabled={isSubmitting || step === 2 && isAnalyzing && !writeSelf}>
            {isSubmitting ? <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                Publiserer...
              </> : step === 2 && isAnalyzing && !writeSelf ? <>
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                <span className="truncate">Bamse skriver</span>
              </> : step === totalSteps ? <>
                <Check className="w-4 h-4 mr-1.5" />
                <span className="truncate">Legg ut leken</span> <Icon3D name="rocket" size={26} className="ml-1.5 shrink-0" />
              </> : <>
                Neste
                <ArrowRight className="w-4 h-4 ml-1.5" />
              </>}
          </Button>
        </div>
      </div>
    </div>;
};
export default AddListingPage;