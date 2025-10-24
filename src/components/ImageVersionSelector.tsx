import { Check, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

interface ImageVersionSelectorProps {
  originalImage: string;
  backgroundRemovedImage: string | null;
  enhancedImage: string | null;
  selectedVersion: 'original' | 'enhanced';
  onSelectVersion: (version: 'original' | 'enhanced') => void;
  isEnhancing: boolean;
  uploadTime: number | null;
}

export const ImageVersionSelector = ({
  originalImage,
  backgroundRemovedImage,
  enhancedImage,
  selectedVersion,
  onSelectVersion,
  isEnhancing,
  uploadTime,
}: ImageVersionSelectorProps) => {
  console.log('ImageVersionSelector props:', {
    hasOriginal: !!originalImage,
    hasBackgroundRemoved: !!backgroundRemovedImage,
    hasEnhanced: !!enhancedImage,
    isEnhancing,
    selectedVersion
  });
  const [elapsedTime, setElapsedTime] = useState(0);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    if (!isEnhancing || !uploadTime) {
      setElapsedTime(0);
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - uploadTime) / 1000);
      setElapsedTime(elapsed);
    }, 100);

    return () => clearInterval(interval);
  }, [isEnhancing, uploadTime]);

  const funMessages = [
    "✨ AI-magien jobber med bildet ditt!",
    "🎨 Kunstneren vår maler...",
    "🌟 Lager et superkult bilde!",
    "🚀 Snart ferdig med noe fantastisk!",
    "🎪 AI-sirkuset er i gang!",
  ];

  const getCurrentMessage = () => {
    const index = Math.floor(elapsedTime / 3) % funMessages.length;
    return funMessages[index];
  };

  const versions = [
    {
      id: 'original' as const,
      label: 'Original',
      image: originalImage,
      description: 'Ditt opplastede bilde',
    },
    {
      id: 'enhanced' as const,
      label: 'Studio ✨',
      image: enhancedImage,
      description: 'AI-forbedret versjon',
      isLoading: isEnhancing && !enhancedImage,
    },
  ];

  return (
    <>
      <div className="space-y-4">
        <div className="text-sm font-medium text-foreground">
          Velg hvilken versjon du vil bruke:
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {versions.map((version) => (
            <button
              key={version.id}
              onClick={() => version.image && onSelectVersion(version.id)}
              disabled={!version.image || version.isLoading}
              className={cn(
                "relative rounded-lg overflow-hidden border-2 transition-all duration-200",
                "hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed",
                selectedVersion === version.id
                  ? version.id === 'enhanced'
                    ? "border-primary ring-2 ring-primary ring-offset-2"
                    : "border-primary"
                  : "border-border hover:border-primary/50"
              )}
            >
              <div className="aspect-square bg-muted relative">
                {version.isLoading ? (
                  <div className="flex flex-col items-center justify-center h-full gap-3 bg-gradient-to-br from-purple-50 to-pink-50">
                    <LoadingSpinner size="md" />
                    <p className="text-sm font-medium text-purple-600 animate-pulse">
                      Genererer...
                    </p>
                  </div>
                ) : version.image ? (
                  <>
                    <img
                      src={version.image}
                      alt={version.label}
                      className="w-full h-full object-contain"
                    />
                    
                    {/* Elegant overlay for AI processing */}
                    {isEnhancing && version.id === 'enhanced' && (
                      <div className="absolute inset-0 bg-background/80 backdrop-blur-md flex flex-col items-center justify-center gap-4 animate-in fade-in duration-300">
                        <div className="relative">
                          <div className="absolute inset-0 bg-primary/20 blur-2xl rounded-full animate-pulse" />
                          <LoadingSpinner size="lg" className="relative" />
                        </div>
                        <div className="text-center space-y-2 px-4">
                          <p className="text-sm font-semibold text-foreground animate-pulse">
                            {getCurrentMessage()}
                          </p>
                          <div className="inline-flex items-center gap-2 bg-card/50 backdrop-blur-sm px-3 py-1.5 rounded-full border border-border/50">
                            <div className="h-2 w-2 bg-primary rounded-full animate-pulse" />
                            <span className="text-xs font-mono text-muted-foreground">
                              {elapsedTime}s
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {version.id === 'enhanced' && !isEnhancing && (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewImage(version.image!);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            setPreviewImage(version.image!);
                          }
                        }}
                        className="absolute bottom-2 right-2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors cursor-pointer"
                        title="Forhåndsvisning"
                      >
                        <Maximize2 className="h-4 w-4" />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                    Ikke tilgjengelig
                  </div>
                )}
                
                {selectedVersion === version.id && version.image && !version.isLoading && (
                  <div className="absolute top-2 right-2 bg-primary text-primary-foreground rounded-full p-1.5">
                    <Check className="h-4 w-4" />
                  </div>
                )}
              </div>
              
              <div className="p-3 bg-card">
                <div className="font-medium text-sm">{version.label}</div>
                <div className="text-xs text-muted-foreground">{version.description}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-4xl">
          {previewImage && (
            <img
              src={previewImage}
              alt="Preview"
              className="w-full h-auto max-h-[80vh] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
