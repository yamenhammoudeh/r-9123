import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SMSAuthForm } from "@/components/SMSAuthForm";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, ArrowLeft, Sparkles, Mail, Lock, User, MessageSquare, MapPin } from "lucide-react";
import { toast } from "sonner";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/integrations/supabase/client";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";

const AuthPage = () => {
  const navigate = useNavigate();
  const { signIn, signUp } = useAuth();
  
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [isLoading, setIsLoading] = useState(false);
  
  // Email auth state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [role, setRole] = useState<'child' | 'parent'>('child');
  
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

      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      navigate('/');
    };

    setMagicSession();
  }, [navigate]);

  const handleEmailSignup = async () => {
    if (!email || !password || password.length < 6 || !name) {
      toast.error("Vennligst fyll ut navn, e-post og passord (minst 6 tegn)");
      return;
    }
    if (!address.trim()) {
      toast.error("Vennligst fyll ut adressen din");
      return;
    }
    setIsLoading(true);
    try {
      await signUp(email, password, name, role);

      // Update profile with address after signup
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('profiles').update({
          home_address: address,
          location: address
        }).eq('id', user.id);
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
        <CardContent className="p-6 space-y-6">
          <div className="text-center space-y-2">
            <Sparkles className="w-12 h-12 mx-auto text-primary" />
            <h1 className="text-2xl font-bold text-foreground">
              Velkommen! 🎉
            </h1>
            <p className="text-sm text-muted-foreground">
              Velg hvordan du vil logge inn eller registrere deg
            </p>
          </div>

          <Tabs defaultValue="sms" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="sms" className="gap-2">
                <MessageSquare className="w-4 h-4" />
                SMS
              </TabsTrigger>
              <TabsTrigger value="email" className="gap-2">
                <Mail className="w-4 h-4" />
                E-post
              </TabsTrigger>
            </TabsList>

            <TabsContent value="sms" className="space-y-4 mt-6">
              <SMSAuthForm />
            </TabsContent>

            <TabsContent value="email" className="space-y-4 mt-6">
              <div className="space-y-3 mb-4">
                <Button
                  onClick={() => setAuthMode("login")}
                  variant={authMode === "login" ? "default" : "outline"}
                  className="w-full"
                >
                  Logg inn
                </Button>
                <Button
                  onClick={() => setAuthMode("signup")}
                  variant={authMode === "signup" ? "default" : "outline"}
                  className="w-full"
                >
                  Registrer deg
                </Button>
              </div>

              {authMode === "login" ? (
                <form onSubmit={handleEmailLogin} className="space-y-4">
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
                      className="h-10"
                      required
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
                      className="h-10"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-11"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Logger inn...
                      </>
                    ) : (
                      "Logg inn 🚀"
                    )}
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!email) {
                        toast.error("Vennligst skriv inn e-postadressen din først");
                        return;
                      }
                      setShowResetDialog(true);
                    }}
                    className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Glemt passord?
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="signup-name" className="text-sm font-medium flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Navn <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder="Ditt navn"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-email" className="text-sm font-medium flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      E-post <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="din@epost.no"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="h-10"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="signup-password" className="text-sm font-medium flex items-center gap-2">
                      <Lock className="w-4 h-4" />
                      Passord <span className="text-destructive">*</span>
                    </Label>
                    <Input
                      id="signup-password"
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10"
                      required
                      minLength={6}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      Adresse <span className="text-destructive">*</span>
                    </Label>
                    <GooglePlacesAutocomplete
                      value={address}
                      onChange={(value) => setAddress(value)}
                      placeholder="Søk etter adresse..."
                      className="h-10"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="role" className="text-sm font-medium flex items-center gap-2">
                      <User className="w-4 h-4" />
                      Jeg er en
                    </Label>
                    <Select value={role} onValueChange={(value: 'child' | 'parent') => setRole(value)}>
                      <SelectTrigger id="role" className="h-10">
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
                    className="w-full h-11"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Registrerer...
                      </>
                    ) : (
                      "Registrer deg 🎉"
                    )}
                  </Button>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Password Reset Dialog */}
      <AlertDialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl flex items-center gap-2">
              <span>🔐</span> Glemt passordet?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base space-y-4 pt-2">
              <p className="text-foreground/90">
                Vi sender deg en <span className="font-semibold text-primary">magisk link</span> til <span className="font-semibold">{email}</span> 📧
              </p>
              
              <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
                <p className="text-sm text-foreground/80 mb-2">
                  💡 <span className="font-semibold">Pro tips for nytt passord:</span>
                </p>
                <p className="text-sm text-foreground/70">
                  Lag et passord som er lett å huske med minst 6 tegn.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Avbryt</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                try {
                  await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/auth`
                  });
                  toast.success("✨ Sjekk eposten din! Vi sendte deg en link til " + email);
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
