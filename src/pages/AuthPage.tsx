import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SMSAuthForm } from "@/components/SMSAuthForm";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, ArrowLeft, ArrowRight, Sparkles, Mail, Lock, User, Phone } from "lucide-react";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";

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
  const [searchParams] = useSearchParams();
  const authMethod = searchParams.get("method");
  const { signIn, signUp } = useAuth();
  
  const [currentStep, setCurrentStep] = useState<WizardStep>("login");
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
  const [showResetDialog, setShowResetDialog] = useState(false);

  // Handle magic link/hash tokens if redirected here
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.substring(1));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (!accessToken) return;

    const setMagicSession = async () => {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken || ''
      });
      if (error) {
        console.error('AuthPage token processing error:', error);
        toast.error('Kunne ikke fullføre innlogging. Prøv igjen.');
        return;
      }

      // Get user profile to show personalized welcome
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .single();
        
        const userName = profile?.full_name?.split(' ')[0] || 'tilbake';
        toast.success(`Velkommen ${userName}!`);
      } else {
        toast.success('Velkommen!');
      }

      // Clear hash and go home
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      navigate('/');
    };

    setMagicSession();
  }, [navigate]);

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

  // Handle SMS auth method
  if (authMethod === "sms") {
    return <SMSAuthForm />;
  }

  // Handle Vipps auth method
  if (authMethod === "vipps") {
    const handleVippsLogin = async () => {
      setIsLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke('vipps-login');
        
        if (error) throw error;
        
        if (data.url) {
          // Redirect to Vipps
          window.location.href = data.url;
        }
      } catch (error) {
        console.error('Vipps login error:', error);
        setIsLoading(false);
      }
    };

    // Auto-initiate Vipps login
    if (!isLoading) {
      handleVippsLogin();
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
        <div className="text-center space-y-4">
          <Loader2 className="w-16 h-16 mx-auto animate-spin text-primary" />
          <h2 className="text-2xl font-bold">Kobler til Vipps...</h2>
          <p className="text-muted-foreground">Du blir viderekoblet til Vipps</p>
          <Button onClick={() => navigate("/welcome")} variant="outline">
            Avbryt
          </Button>
        </div>
      </div>
    );
  }

  // Choice Screen
  if (currentStep === "choice") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4 pb-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/")}
          className="absolute top-4 left-4 z-20"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-lg border">
          <CardContent className="p-8 space-y-6">
            <div className="text-center space-y-3">
              <Sparkles className="w-12 h-12 mx-auto text-primary" />
              <h1 className="text-2xl font-bold text-foreground">
                Velkommen! 🎉
              </h1>
              <p className="text-sm text-muted-foreground">
                La oss komme i gang!
              </p>
            </div>

            <div className="space-y-3">
              <Button
                onClick={() => setCurrentStep("name")}
                className="w-full h-12 text-base font-semibold"
              >
                Ny bruker? Registrer deg! 🚀
              </Button>
              
              <Button
                onClick={() => setCurrentStep("login")}
                variant="outline"
                className="w-full h-12 text-base font-semibold"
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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4 pb-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentStep("choice")}
          className="absolute top-4 left-4 z-20"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-lg shadow-lg border">
          <CardContent className="p-8 space-y-6">
            <div className="text-center space-y-3">
              <div className="text-4xl">👋</div>
              <h2 className="text-2xl font-bold text-foreground">
                Hei der! Hva heter du?
              </h2>
            </div>

            <div className="space-y-4">
              <Input
                type="text"
                placeholder="Skriv navnet ditt..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 text-xl font-semibold text-center"
                autoFocus
              />

              {/* Autocomplete suggestions */}
              {nameSuggestions.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {nameSuggestions.map((suggestion) => (
                    <Button
                      key={suggestion}
                      onClick={() => setName(suggestion)}
                      variant="outline"
                      className="h-10 text-sm font-medium"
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
              className="w-full h-12 text-base font-semibold"
            >
              Neste <ArrowRight className="ml-2 h-4 w-4" />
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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4 pb-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentStep("name")}
          className="absolute top-4 left-4 z-20"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-lg border">
          <CardContent className="p-6 space-y-6">
            <div className="text-center space-y-2">
              <div className="text-3xl">🎯</div>
              <h2 className="text-xl font-bold text-foreground">
                Hei {name}! 🎊
              </h2>
              <p className="text-sm text-muted-foreground">
                Fortell oss litt mer!
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  E-post
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="din@epost.no"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-10 text-sm"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Telefon (valgfritt)
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="123 45 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Passord
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 text-sm"
                  required
                  minLength={6}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role" className="text-sm font-medium flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Jeg er en
                </Label>
                <Select value={role} onValueChange={(value: 'child' | 'parent') => setRole(value)}>
                  <SelectTrigger id="role" className="h-10 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="child" className="text-sm">Barn 👶</SelectItem>
                    <SelectItem value="parent" className="text-sm">Forelder 👨‍👩‍👧‍👦</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleSignup}
              disabled={!email || !password || password.length < 6 || isLoading}
              className="w-full h-11 text-base font-semibold"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4 pb-20">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setCurrentStep("choice")}
        className="absolute top-4 left-4 z-20"
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>

      <Card className="w-full max-w-md shadow-lg border">
        <CardContent className="p-6 space-y-6">
          <div className="text-center space-y-2">
            <div className="text-3xl">🎮</div>
            <h2 className="text-xl font-bold text-foreground">
              Velkommen tilbake!
            </h2>
            <p className="text-sm text-muted-foreground">
              Logg inn for å fortsette
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email" className="text-sm font-medium flex items-center gap-2">
                <Mail className="w-4 h-4" />
                E-post
              </Label>
              <Input
                id="login-email"
                type="email"
                placeholder="din@epost.no"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="h-10 text-sm"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password" className="text-sm font-medium flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Passord
              </Label>
              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="h-10 text-sm"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 text-base font-semibold"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Logger inn...
                </>
              ) : (
                <>
                  Logg inn! 🚀
                </>
              )}
            </Button>
          </form>

          <div className="space-y-3 pt-4 border-t">
            <Button
              onClick={() => setCurrentStep("name")}
              variant="ghost"
              className="w-full text-sm"
            >
              Ny bruker? Registrer deg
            </Button>
            
            <button
              type="button"
              onClick={() => {
                if (!loginEmail) {
                  toast.error("Vennligst skriv inn e-postadressen din først");
                  return;
                }
                setShowResetDialog(true);
              }}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Glemt passord?
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Password Reset Dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl flex items-center gap-2">
              <span>🔐</span> Glemt passordet? Ingen stress!
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base space-y-4 pt-2">
              <p className="text-foreground/90">
                Vi sender deg en <span className="font-semibold text-primary">magisk link</span> til <span className="font-semibold">{loginEmail}</span> 📧
              </p>
              
              <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
                <p className="text-sm text-foreground/80 mb-2">
                  💡 <span className="font-semibold">Pro tips for nytt passord:</span>
                </p>
                <p className="text-sm text-foreground/70">
                  Lag et passord som er lett å huske! For eksempel:
                </p>
                <p className="text-base font-mono font-bold text-primary mt-2">
                  Dame!Un!Grrr! 🦁
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  (3 ord + tegn = sterkt og kult! 🚀)
                </p>
              </div>

              <p className="text-sm text-muted-foreground">
                Dette er for å være <span className="text-foreground font-medium">100% sikker</span> på at det er DU som eier kontoen! 🛡️
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                try {
                  await supabase.auth.resetPasswordForEmail(loginEmail, {
                    redirectTo: `${window.location.origin}/auth?method=email`
                  });
                  toast.success("✨ Sjekk eposten din! Vi sendte deg en link til " + loginEmail);
                } catch (error) {
                  toast.error("Kunne ikke sende link. Prøv igjen!");
                }
              }}
            >
              Send meg link! 📬
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      
      <BottomNav />
    </div>
  );
};

export default AuthPage;