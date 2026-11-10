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
import { lovable } from "@/integrations/lovable/index";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";

type AuthMode = "login" | "signup";

const AuthPage = () => {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();

  const [authMode, setAuthMode] = useState<AuthMode>(
    new URLSearchParams(window.location.search).get("mode") === "signup" ? "signup" : "login"
  );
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

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={async () => {
                const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
                if (r.error) { toast.error("Kunne ikke logge inn med Google"); return; }
                if (r.redirected) return;
                navigate("/");
              }}
              className="w-full h-11 rounded-full flex items-center justify-center gap-[10px] px-3 text-sm font-medium transition-all active:scale-[0.98] hover:shadow-md"
              style={{ background: "#FFFFFF", border: "1px solid #747775", color: "#1F1F1F" }}
            >
              <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
              Fortsett med Google
            </button>
            <button
              type="button"
              onClick={async () => {
                const r = await lovable.auth.signInWithOAuth("apple", { redirect_uri: window.location.origin });
                if (r.error) { toast.error("Kunne ikke logge inn med Apple"); return; }
                if (r.redirected) return;
                navigate("/");
              }}
              className="w-full h-11 rounded-full flex items-center justify-center gap-[10px] px-3 text-sm font-medium bg-foreground text-background transition-all active:scale-[0.98] hover:shadow-md"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.6 2.18-1.53 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.24 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.3-.88-2.33-3.5zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.65-1.05 1.68-.92 2.67.97.08 1.96-.49 2.56-1.22z"/></svg>
              Fortsett med Apple
            </button>
            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">eller med mobil / e-post</span>
              <div className="h-px flex-1 bg-border" />
            </div>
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
          <div className="text-center text-xs text-muted-foreground mt-2">
            Ved å fortsette godtar du <a href="/vilkar" className="underline">vilkårene</a> og <a href="/personvern" className="underline">personvernerklæringen</a>.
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
