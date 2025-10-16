import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, ArrowLeft, ArrowRight, Sparkles, Mail, Lock, User, Phone } from "lucide-react";
import BottomNav from "@/components/BottomNav";

// Populære norske navn for autocomplete
const POPULAR_NAMES = [
  "Alexander", "Andreas", "Anna", "Aurora", "Benjamin", "Charlotte", "Daniel", "David",
  "Elias", "Ella", "Emil", "Emma", "Filip", "Frida", "Gabriel", "Henrik", "Ida", "Ingrid",
  "Jakob", "Jonas", "Julia", "Kasper", "Kristoffer", "Lars", "Lena", "Liam", "Line", "Lucas",
  "Magnus", "Marcus", "Maria", "Martin", "Mathias", "Mia", "Nora", "Noah", "Oliver", "Oscar",
  "Philip", "Sara", "Sebastian", "Sigrid", "Sofia", "Theo", "Thomas", "Thea", "Viktor", "William"
];

type WizardStep = "choice" | "name" | "details" | "login";

const AuthPage = () => {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  
  const [currentStep, setCurrentStep] = useState<WizardStep>("choice");
  const [isLoading, setIsLoading] = useState(false);
  
  // Signup wizard state
  const [name, setName] = useState("");
  const [nameSuggestions, setNameSuggestions] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<'child' | 'parent'>('child');
  
  // Login state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Autocomplete for names
  useEffect(() => {
    if (name.length >= 2) {
      const filtered = POPULAR_NAMES.filter(n => 
        n.toLowerCase().startsWith(name.toLowerCase())
      ).slice(0, 5);
      setNameSuggestions(filtered);
    } else {
      setNameSuggestions([]);
    }
  }, [name]);

  const handleSignup = async () => {
    setIsLoading(true);
    try {
      await signUp(email, password, name, role);
      navigate("/");
    } catch (error) {
      console.error("Signup error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signIn(loginEmail, loginPassword);
      navigate("/");
    } catch (error) {
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Choice Screen
  if (currentStep === "choice") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 p-4 pb-20 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-20 left-10 w-20 h-20 bg-yellow-300 rounded-full opacity-50 animate-bounce" style={{ animationDelay: "0s", animationDuration: "3s" }}></div>
          <div className="absolute top-40 right-20 w-16 h-16 bg-blue-300 rounded-full opacity-50 animate-bounce" style={{ animationDelay: "1s", animationDuration: "4s" }}></div>
          <div className="absolute bottom-40 left-20 w-24 h-24 bg-green-300 rounded-full opacity-50 animate-bounce" style={{ animationDelay: "2s", animationDuration: "3.5s" }}></div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/")}
          className="absolute top-4 left-4 z-20 bg-white/20 hover:bg-white/30 text-white"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>

        <Card className="w-full max-w-md relative z-10 shadow-2xl border-4 border-white">
          <CardContent className="p-8 space-y-8">
            <div className="text-center space-y-3 animate-fade-in">
              <Sparkles className="w-16 h-16 mx-auto text-yellow-500 animate-pulse" />
              <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-pink-600">
                Velkommen! 🎉
              </h1>
              <p className="text-lg text-muted-foreground">
                La oss komme i gang!
              </p>
            </div>

            <div className="space-y-4">
              <Button
                onClick={() => setCurrentStep("name")}
                className="w-full h-16 text-xl font-bold bg-gradient-to-r from-green-400 to-blue-500 hover:from-green-500 hover:to-blue-600 text-white shadow-lg transform transition hover:scale-105"
              >
                Ny bruker? Registrer deg! 🚀
              </Button>
              
              <Button
                onClick={() => setCurrentStep("login")}
                variant="outline"
                className="w-full h-16 text-xl font-bold border-4 hover:bg-gray-50 transform transition hover:scale-105"
              >
                Har konto? Logg inn! 🎮
              </Button>
            </div>
          </CardContent>
        </Card>
        <BottomNav />
      </div>
    );
  }

  // Name Step
  if (currentStep === "name") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 p-4 pb-20 relative overflow-hidden">
        {/* Animated stars */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(20)].map((_, i) => (
            <Sparkles
              key={i}
              className="absolute text-yellow-300 animate-pulse"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                width: `${Math.random() * 20 + 10}px`,
                height: `${Math.random() * 20 + 10}px`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${Math.random() * 3 + 2}s`
              }}
            />
          ))}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentStep("choice")}
          className="absolute top-4 left-4 z-20 bg-white/20 hover:bg-white/30 text-white"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>

        <Card className="w-full max-w-2xl relative z-10 shadow-2xl border-4 border-white">
          <CardContent className="p-8 space-y-8">
            <div className="text-center space-y-4 animate-fade-in">
              <div className="text-6xl animate-bounce">👋</div>
              <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
                Hei der! Hva heter du?
              </h2>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                placeholder="Skriv navnet ditt..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-20 text-6xl font-black text-center border-4 border-purple-300 focus:border-purple-500 rounded-2xl"
                autoFocus
              />

              {/* Autocomplete suggestions */}
              {nameSuggestions.length > 0 && (
                <div className="grid grid-cols-2 gap-3 animate-scale-in">
                  {nameSuggestions.map((suggestion) => (
                    <Button
                      key={suggestion}
                      onClick={() => setName(suggestion)}
                      variant="outline"
                      className="h-16 text-2xl font-bold border-3 hover:bg-purple-50 hover:border-purple-400 transform transition hover:scale-105"
                    >
                      {suggestion} ✨
                    </Button>
                  ))}
                </div>
              )}
            </div>

            <Button
              onClick={() => setCurrentStep("details")}
              disabled={name.length < 2}
              className="w-full h-16 text-2xl font-bold bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white shadow-lg disabled:opacity-50 transform transition hover:scale-105"
            >
              Neste! <ArrowRight className="ml-2 h-8 w-8" />
            </Button>
          </CardContent>
        </Card>
        <BottomNav />
      </div>
    );
  }

  // Details Step
  if (currentStep === "details") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-400 via-blue-500 to-purple-600 p-4 pb-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentStep("name")}
          className="absolute top-4 left-4 z-20 bg-white/20 hover:bg-white/30 text-white"
        >
          <ArrowLeft className="h-6 w-6" />
        </Button>

        <Card className="w-full max-w-md relative z-10 shadow-2xl border-4 border-white">
          <CardContent className="p-6 space-y-6">
            <div className="text-center space-y-2 animate-fade-in">
              <div className="text-5xl">🎯</div>
              <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-blue-600">
                Hei {name}! 🎊
              </h2>
              <p className="text-lg font-medium text-muted-foreground">
                Fortell oss litt mer!
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-lg font-bold flex items-center gap-2">
                  <Mail className="w-5 h-5" />
                  E-post
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="din@epost.no"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 text-lg border-2"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-lg font-bold flex items-center gap-2">
                  <Phone className="w-5 h-5" />
                  Telefon (valgfritt)
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="123 45 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-12 text-lg border-2"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-lg font-bold flex items-center gap-2">
                  <Lock className="w-5 h-5" />
                  Passord
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 text-lg border-2"
                  required
                  minLength={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role" className="text-lg font-bold flex items-center gap-2">
                  <User className="w-5 h-5" />
                  Jeg er en
                </Label>
                <Select value={role} onValueChange={(value: 'child' | 'parent') => setRole(value)}>
                  <SelectTrigger id="role" className="h-12 text-lg border-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="child" className="text-lg">Barn 👶</SelectItem>
                    <SelectItem value="parent" className="text-lg">Forelder 👨‍👩‍👧‍👦</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleSignup}
              disabled={!email || !password || password.length < 6 || isLoading}
              className="w-full h-14 text-xl font-bold bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white shadow-lg disabled:opacity-50 transform transition hover:scale-105"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                  Laster...
                </>
              ) : (
                <>
                  Ferdig! 🎉
                </>
              )}
            </Button>
          </CardContent>
        </Card>
        <BottomNav />
      </div>
    );
  }

  // Login Screen
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-4 pb-20">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setCurrentStep("choice")}
        className="absolute top-4 left-4 z-20 bg-white/20 hover:bg-white/30 text-white"
      >
        <ArrowLeft className="h-6 w-6" />
      </Button>

      <Card className="w-full max-w-md relative z-10 shadow-2xl border-4 border-white">
        <CardContent className="p-6 space-y-6">
          <div className="text-center space-y-2 animate-fade-in">
            <div className="text-5xl">🎮</div>
            <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-pink-600">
              Velkommen tilbake!
            </h2>
            <p className="text-lg font-medium text-muted-foreground">
              Logg inn for å fortsette
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email" className="text-lg font-bold flex items-center gap-2">
                <Mail className="w-5 h-5" />
                E-post
              </Label>
              <Input
                id="login-email"
                type="email"
                placeholder="din@epost.no"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="h-12 text-lg border-2"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password" className="text-lg font-bold flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Passord
              </Label>
              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="h-12 text-lg border-2"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-14 text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white shadow-lg disabled:opacity-50 transform transition hover:scale-105"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                  Logger inn...
                </>
              ) : (
                <>
                  Logg inn! 🚀
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
      <BottomNav />
    </div>
  );
};

export default AuthPage;