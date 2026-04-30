import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SMSAuthForm } from "@/components/SMSAuthForm";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import {
  Loader2,
  ArrowLeft,
  Sparkles,
  Mail,
  Lock,
  User,
  MessageSquare,
  MapPin,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";

type AuthMode = "login" | "signup";

const AuthPage = () => {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Email auth state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<"child" | "parent">("child");

  const [showResetDialog, setShowResetDialog] = useState(false);

  // Handle magic link/hash tokens if redirected here
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.substring(1));
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");
    if (!accessToken) return;

    const setMagicSession = async () => {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken || "",
      });
      if (error) {
        console.error("AuthPage token processing error:", error);
        toast.error("Kunne ikke fullføre innlogging. Prøv igjen.");
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", user.id)
          .single();

        const userName = profile?.full_name?.split(" ")[0] || "tilbake";
        toast.success(`Velkommen ${userName}!`);
      } else {
        toast.success("Velkommen!");
      }

      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      navigate("/");
    };

    setMagicSession();
  }, [navigate]);

  const handleEmailSignup = async () => {
    if (!name.trim()) {
      toast.error("Vennligst fyll ut navnet ditt");
      return;
    }
    if (!email || !password || password.length < 6) {
      toast.error("E-post og passord (minst 6 tegn) er påkrevd");
      return;
    }
    if (!address.trim()) {
      toast.error("Vennligst fyll ut adressen din");
      return;
    }
    setIsLoading(true);
    try {
      await signUp(email, password, name, role);

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from("profiles")
          .update({ home_address: address, location: address })
          .eq("id", user.id);
      }

      navigate("/");
    } catch (error: any) {
      console.error("Signup error:", error);
      toast.error(error.message || "Kunne ikke opprette konto");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error("Vennligst fyll ut e-post og passord");
      return;
    }
    setIsLoading(true);
    try {
      await signIn(email, password);
      navigate("/");
    } catch (error) {
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const isSignup = authMode === "signup";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4 pb-24 relative overflow-hidden">
      {/* Decorative ambient blobs (premium feel) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 w-72 h-72 rounded-full bg-primary/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-secondary/20 blur-3xl"
      />

      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate("/")}
        className="absolute top-4 left-4 z-20 rounded-full bg-card/70 backdrop-blur hover:bg-card"
        aria-label="Tilbake"
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>

      <Card className="w-full max-w-md shadow-2xl border-border/60 bg-card/95 backdrop-blur relative z-10 overflow-hidden">
        {/* Hero header */}
        <div className="relative px-6 pt-8 pb-6 text-center bg-gradient-to-b from-primary/10 to-transparent">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center shadow-lg shadow-primary/30 mb-4">
            <Sparkles className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isSignup ? "Opprett kontoen din" : "Velkommen tilbake"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isSignup
              ? "Bli med på Lekebytte – det tar under ett minutt"
              : "Logg inn for å fortsette å bytte leker"}
          </p>
        </div>

        <CardContent className="px-6 pb-6 space-y-5">
          {/* Master mode segmented control */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-muted">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`h-10 rounded-full text-sm font-semibold transition-all ${
                authMode === "login"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Logg inn
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("signup")}
              className={`h-10 rounded-full text-sm font-semibold transition-all ${
                authMode === "signup"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Opprett konto
            </button>
          </div>

          <Tabs defaultValue="sms" className="w-full">
            <TabsList className="grid w-full grid-cols-2 h-11">
              <TabsTrigger value="sms" className="gap-2 h-9">
                <MessageSquare className="w-4 h-4" />
                SMS
              </TabsTrigger>
              <TabsTrigger value="email" className="gap-2 h-9">
                <Mail className="w-4 h-4" />
                E-post
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sms" className="space-y-4 mt-5">
              <SMSAuthForm initialMode={authMode === "signup" ? "signup" : "login"} />
            </TabsContent>

            <TabsContent value="email" className="space-y-4 mt-5">
              {!isSignup ? (
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-medium flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      E-post
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="din@epost.no"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className="text-sm font-medium flex items-center gap-2">
                        <Lock className="w-4 h-4 text-muted-foreground" />
                        Passord
                      </Label>
                      <button
                        type="button"
                        onClick={() => {
                          if (!email) {
                            toast.error("Skriv inn e-postadressen din først");
                            return;
                          }
                          setShowResetDialog(true);
                        }}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        Glemt passord?
                      </button>
                    </div>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-11 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        aria-label={showPassword ? "Skjul passord" : "Vis passord"}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    size="lg"
                    className="w-full h-11 font-semibold shadow-md shadow-primary/20"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Logger inn…
                      </>
                    ) : (
                      "Logg inn"
                    )}
                  </Button>

                  <p className="text-center text-sm text-muted-foreground">
                    Har du ikke konto?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthMode("signup")}
                      className="font-semibold text-primary hover:underline"
                    >
                      Opprett en
                    </button>
                  </p>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name" className="text-sm font-medium flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      Navn <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Ditt navn"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-sm font-medium flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      E-post <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="signup-email"
                      type="email"
                      autoComplete="email"
                      inputMode="email"
                      placeholder="din@epost.no"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-11"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-sm font-medium flex items-center gap-2">
                      <Lock className="w-4 h-4 text-muted-foreground" />
                      Passord <span className="text-destructive">*</span>
                    </Label>
                    <div className="relative">
                      <Input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Minst 6 tegn"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="h-11 pr-10"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        aria-label={showPassword ? "Skjul passord" : "Vis passord"}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">Bruk minst 6 tegn.</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      Adresse <span className="text-destructive">*</span>
                    </Label>
                    <GooglePlacesAutocomplete
                      value={address}
                      onChange={(value) => setAddress(value)}
                      placeholder="Søk etter adresse…"
                      className="h-11"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-sm font-medium flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      Jeg er
                    </Label>
                    <Select value={role} onValueChange={(value: "child" | "parent") => setRole(value)}>
                      <SelectTrigger id="role" className="h-11">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="child">Barn 👶</SelectItem>
                        <SelectItem value="parent">Forelder 👨‍👩‍👧‍👦</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    onClick={handleEmailSignup}
                    disabled={isLoading}
                    size="lg"
                    className="w-full h-11 font-semibold shadow-md shadow-primary/20"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Oppretter konto…
                      </>
                    ) : (
                      "Opprett konto"
                    )}
                  </Button>

                  <p className="text-[11px] leading-snug text-center text-muted-foreground">
                    Ved å opprette konto godtar du våre{" "}
                    <a href="/cms/vilkar" className="underline hover:text-foreground">vilkår</a>
                    {" "}og{" "}
                    <a href="/cms/personvern" className="underline hover:text-foreground">personvern</a>.
                  </p>

                  <p className="text-center text-sm text-muted-foreground">
                    Har du allerede konto?{" "}
                    <button
                      type="button"
                      onClick={() => setAuthMode("login")}
                      className="font-semibold text-primary hover:underline"
                    >
                      Logg inn
                    </button>
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Trust strip */}
          <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-muted-foreground">
            <ShieldCheck className="w-3.5 h-3.5 text-success" />
            <span>Trygg & kryptert innlogging · GDPR</span>
          </div>
        </CardContent>
      </Card>

      {/* Password Reset Dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl flex items-center gap-2">
              <span>🔐</span> Glemt passordet?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base space-y-3 pt-2">
              <span className="block text-foreground/90">
                Vi sender deg en magisk link til{" "}
                <span className="font-semibold">{email || "din e-post"}</span> 📧
              </span>
              <span className="block bg-primary/5 p-3 rounded-lg border border-primary/20 text-sm text-foreground/80">
                💡 Tips: Lag et passord som er lett å huske, med minst 6 tegn.
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                try {
                  await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/auth`,
                  });
                  toast.success("✨ Sjekk eposten din! Vi sendte deg en link til " + email);
                } catch (error) {
                  toast.error("Kunne ikke sende link. Prøv igjen!");
                }
              }}
            >
              Send meg link
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BottomNav />
    </div>
  );
};

export default AuthPage;
