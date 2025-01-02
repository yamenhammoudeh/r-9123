import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import ImageUpload from "./ImageUpload";
import { useToast } from "./ui/use-toast";

const ToyUploadForm = () => {
  const [toyImage, setToyImage] = useState<Blob | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"swap" | "sell" | "giveaway">("swap");
  const [price, setPrice] = useState("");
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Here we would typically send the data to a backend
    console.log({
      title,
      description,
      type,
      price: type === "sell" ? price : undefined,
      image: toyImage
    });

    toast({
      title: "Success!",
      description: "Your toy has been uploaded successfully!",
    });

    // Reset form
    setToyImage(null);
    setTitle("");
    setDescription("");
    setType("swap");
    setPrice("");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-xl mx-auto">
      <div>
        <ImageUpload onImageUpload={setToyImage} />
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="title" className="block text-sm font-medium mb-1">
            Toy Name
          </label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter toy name"
            required
          />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium mb-1">
            Description
          </label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your toy..."
            required
          />
        </div>

        <div>
          <label htmlFor="type" className="block text-sm font-medium mb-1">
            Type
          </label>
          <Select value={type} onValueChange={(value: "swap" | "sell" | "giveaway") => setType(value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="swap">Swap</SelectItem>
              <SelectItem value="sell">Sell</SelectItem>
              <SelectItem value="giveaway">Giveaway</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {type === "sell" && (
          <div>
            <label htmlFor="price" className="block text-sm font-medium mb-1">
              Price ($)
            </label>
            <Input
              id="price"
              type="number"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Enter price"
              required
            />
          </div>
        )}
      </div>

      <Button type="submit" className="w-full">
        Upload Toy
      </Button>
    </form>
  );
};

export default ToyUploadForm;