import { useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { useToast } from "./ui/use-toast";
import { removeBackground, loadImage } from "@/lib/backgroundRemoval";

interface ImageUploadProps {
  onImageUpload: (imageBlob: Blob) => void;
}

const ImageUpload = ({ onImageUpload }: ImageUploadProps) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      setIsProcessing(true);
      const image = await loadImage(file);
      const processedImageBlob = await removeBackground(image);
      onImageUpload(processedImageBlob);
      
      toast({
        title: "Success!",
        description: "Background removed successfully",
      });
    } catch (error) {
      console.error("Error processing image:", error);
      toast({
        title: "Error",
        description: "Failed to process image. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <input
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        id="image-upload"
        disabled={isProcessing}
      />
      <label
        htmlFor="image-upload"
        className="cursor-pointer flex flex-col items-center gap-2"
      >
        <div className="w-full h-40 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
          {isProcessing ? (
            <div className="flex flex-col items-center gap-2">
              <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
              <span className="text-sm text-gray-500">Processing image...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <Upload className="h-8 w-8 text-gray-500" />
              <span className="text-sm text-gray-500">Upload toy image</span>
            </div>
          )}
        </div>
        <Button
          variant="outline"
          disabled={isProcessing}
          className="mt-2"
        >
          {isProcessing ? "Processing..." : "Select Image"}
        </Button>
      </label>
    </div>
  );
};

export default ImageUpload;