import { useState } from "react";
import Hero from "@/components/Hero";
import PropertyGrid from "@/components/PropertyGrid";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ToyUploadForm from "@/components/ToyUploadForm";
import AuthSection from "@/components/AuthSection";
import PointsDisplay from "@/components/PointsDisplay";
import MessageCenter from "@/components/MessageCenter";
import LanguageSelector from "@/components/LanguageSelector";
import AdminDashboard from "@/components/AdminDashboard";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [isAdmin] = useState(false); // This would normally come from auth context
  const [showUploadForm, setShowUploadForm] = useState(false);
  const { toast } = useToast();
  const [userPoints] = useState(100); // This would normally come from user context

  const handleToyUpload = () => {
    setShowUploadForm(!showUploadForm);
    if (!showUploadForm) {
      toast({
        title: "Ready to share!",
        description: "Upload your toy details below",
      });
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-4">
        <LanguageSelector />
        <PointsDisplay points={userPoints} />
      </div>
      
      <Navbar />
      <Hero />
      
      <section className="py-16">
        <div className="container mx-auto px-4">
          <AuthSection />
        </div>
      </section>
      
      <section className="py-16 bg-estate-50">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-4xl font-display text-estate-800">Available Toys</h2>
            <Button onClick={handleToyUpload} className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              {showUploadForm ? "Close Form" : "Share a Toy"}
            </Button>
          </div>
          
          {showUploadForm && (
            <div className="mb-16 bg-white p-8 rounded-lg shadow-lg">
              <ToyUploadForm />
            </div>
          )}
          
          <PropertyGrid />
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 max-w-6xl">
          <MessageCenter />
        </div>
      </section>

      {isAdmin && (
        <section className="py-16 bg-estate-50">
          <div className="container mx-auto px-4 max-w-6xl">
            <AdminDashboard />
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};

export default Index;