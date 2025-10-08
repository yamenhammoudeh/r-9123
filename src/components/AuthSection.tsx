import { useState } from "react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { User, Lock, Mail } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTranslation } from "react-i18next";

const AuthSection = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { signIn, user, signOut, session } = useAuth();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLogin) {
      await signIn(email, password);
    }
  };

  if (user && session) {
    return (
      <div className="max-w-md mx-auto text-center">
        <h2 className="text-3xl font-display text-estate-800 mb-4">
          Velkommen, {user.email}!
        </h2>
        <Button onClick={signOut}>Logg ut</Button>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto">
      <h2 className="text-3xl font-display text-estate-800 mb-8 text-center">
        {isLogin ? t("login") : t("signup")}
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="relative">
          <Lock className="absolute left-3 top-3 text-estate-400" />
          <Input
            type="password"
            placeholder="Password"
            className="pl-10"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full">
          {isLogin ? t("login") : t("signup")}
        </Button>
      </form>
      <p className="mt-4 text-center text-estate-600">
        {isLogin ? "Don't have an account? " : "Already have an account? "}
        <button
          onClick={() => setIsLogin(!isLogin)}
          className="text-blue-600 hover:underline"
        >
          {isLogin ? t("signup") : t("login")}
        </button>
      </p>
    </div>
  );
};

export default AuthSection;