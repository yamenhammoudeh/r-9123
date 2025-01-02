import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useToast } from "@/hooks/use-toast";
import { User, Lock, Mail } from "lucide-react";

const AuthSection = () => {
  const [isLogin, setIsLogin] = useState(true);
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: isLogin ? "Welcome back!" : "Account created!",
      description: isLogin ? "Successfully logged in" : "Please check your email to verify your account",
    });
  };

  return (
    <div className="max-w-md mx-auto">
      <h2 className="text-3xl font-display text-estate-800 mb-8 text-center">
        {isLogin ? "Welcome Back" : "Create Account"}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <div className="relative">
            <User className="absolute left-3 top-3 text-estate-400" />
            <Input
              type="text"
              placeholder="Full Name"
              className="pl-10"
              required
            />
          </div>
        )}
        <div className="relative">
          <Mail className="absolute left-3 top-3 text-estate-400" />
          <Input
            type="email"
            placeholder="Email"
            className="pl-10"
            required
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-3 text-estate-400" />
          <Input
            type="password"
            placeholder="Password"
            className="pl-10"
            required
          />
        </div>
        <Button type="submit" className="w-full">
          {isLogin ? "Login" : "Sign Up"}
        </Button>
      </form>
      <p className="mt-4 text-center text-estate-600">
        {isLogin ? "Don't have an account? " : "Already have an account? "}
        <button
          onClick={() => setIsLogin(!isLogin)}
          className="text-blue-600 hover:underline"
        >
          {isLogin ? "Sign Up" : "Login"}
        </button>
      </p>
    </div>
  );
};

export default AuthSection;