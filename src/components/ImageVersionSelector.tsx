import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImageVersionSelectorProps {
  originalImage: string;
  backgroundRemovedImage: string | null;
  enhancedImage: string | null;
  selectedVersion: 'original' | 'background-removed' | 'enhanced';
  onSelectVersion: (version: 'original' | 'background-removed' | 'enhanced') => void;
}

export const ImageVersionSelector = ({
  originalImage,
  backgroundRemovedImage,
  enhancedImage,
  selectedVersion,
  onSelectVersion,
}: ImageVersionSelectorProps) => {
  const versions = [
    {
      id: 'original' as const,
      label: 'Original',
      image: originalImage,
      description: 'Ditt opplastede bilde',
    },
    {
      id: 'background-removed' as const,
      label: 'Uten bakgrunn',
      image: backgroundRemovedImage,
      description: 'Gjennomsiktig bakgrunn',
    },
    {
      id: 'enhanced' as const,
      label: 'Studio ✨',
      image: enhancedImage,
      description: 'AI-forbedret versjon',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="text-sm font-medium text-foreground">
        Velg hvilken versjon du vil bruke:
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {versions.map((version) => (
          <button
            key={version.id}
            onClick={() => version.image && onSelectVersion(version.id)}
            disabled={!version.image}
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
              {version.image ? (
                <img
                  src={version.image}
                  alt={version.label}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  Ikke tilgjengelig
                </div>
              )}
              
              {selectedVersion === version.id && version.image && (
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
  );
};
