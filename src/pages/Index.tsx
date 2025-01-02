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

const Index = () => {
  const [isAdmin] = useState(false); // This would normally come from auth context

  return (
    <div className="min-h-screen bg-white">
      <div className="fixed top-4 right-4 z-50 flex items-center gap-4">
        <LanguageSelector />
        <PointsDisplay points={100} /> {/* This would normally come from user context */}
      </div>
      
      <Navbar />
      <Hero />
      
      <section className="py-16">
        <div className="container mx-auto px-4">
          <AuthSection />
        </div>
      </section>
      
      <section className="py-16 bg-estate-50">
        <div className="container mx-auto px-4 max-w-6xl text-center">
          <h2 className="text-5xl font-display text-estate-800 mb-16">Available Toys</h2>
          <PropertyGrid />
        </div>
      </section>

      <section className="py-16">
        <div className="container mx-auto px-4 max-w-6xl text-center">
          <h2 className="text-5xl font-display text-estate-800 mb-8">Share Your Toys</h2>
          <p className="text-lg text-estate-600 mb-16">Upload your toys to swap, sell, or give away!</p>
          <ToyUploadForm />
        </div>
      </section>

      <section className="py-16 bg-estate-50">
        <div className="container mx-auto px-4 max-w-6xl">
          <MessageCenter />
        </div>
      </section>

      {isAdmin && (
        <section className="py-16">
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