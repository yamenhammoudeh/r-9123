import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, ArrowLeft, Chrome } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import BottomNav from "@/components/BottomNav";

const AuthPage = () => {
  const navigate = useNavigate();
  const { signIn, signUp, resetPassword, signInWithGoogle, signInWithFacebook, signInWithApple, getEnabledProviders } = useAuth();
  const [enabledProviders, setEnabledProviders] = useState<string[]>(['email']);
  
  const [isLoading, setIsLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [loginMethod, setLoginMethod] = useState<'email' | 'phone'>('email');
  const [showOtpInput, setShowOtpInput] = useState(false);
  
  // Login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPhone, setLoginPhone] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  
  // Signup form
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPhone, setSignupPhone] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [signupFullName, setSignupFullName] = useState("");
  const [signupRole, setSignupRole] = useState<'child' | 'parent'>('child');
  const [signupMethod, setSignupMethod] = useState<'email' | 'phone'>('email');
  
  // Reset password
  const [resetEmail, setResetEmail] = useState("");

  // Fetch enabled auth providers
  useEffect(() => {
    const fetchProviders = async () => {
      const providers = await getEnabledProviders();
      setEnabledProviders(providers);
    };
    fetchProviders();
  }, [getEnabledProviders]);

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

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signUp(signupEmail, signupPassword, signupFullName, signupRole);
      navigate("/");
    } catch (error) {
      console.error("Signup error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await resetPassword(resetEmail);
      setShowForgotPassword(false);
      setResetEmail("");
    } catch (error) {
      console.error("Reset password error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-primary/5 to-background p-3 pb-16">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/")}
          className="absolute top-2 left-2 z-20"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Tilbakestill passord</CardTitle>
            <CardDescription className="text-sm">
              Skriv inn e-postadressen din for å få en lenke for å tilbakestille passordet
            </CardDescription>
          </CardHeader>
          <CardContent className="pb-4">
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="text-sm">E-post</Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="din@epost.no"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                  className="h-9"
                />
              </div>
              <div className="space-y-2">
                <Button type="submit" className="w-full h-9" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Send tilbakestillingslenke
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full h-9"
                  onClick={() => setShowForgotPassword(false)}
                >
                  Tilbake til innlogging
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-primary/5 to-background p-3 pb-16">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => navigate("/")}
        className="absolute top-2 left-2 z-20"
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 pb-4">
          <CardTitle className="text-xl text-center">Lekebytte</CardTitle>
          <CardDescription className="text-center text-sm">
            Logg inn eller registrer deg for å begynne å bytte leker
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-4">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login">Logg inn</TabsTrigger>
              <TabsTrigger value="signup">Registrer deg</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login" className="space-y-3">
              {/* Social Login Buttons */}
              {(enabledProviders.includes('google') || enabledProviders.includes('facebook') || enabledProviders.includes('apple')) && (
                <>
                  <div className="space-y-2">
                    {enabledProviders.includes('google') && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-9"
                        onClick={signInWithGoogle}
                      >
                        <Chrome className="mr-2 h-4 w-4" />
                        <span className="text-sm">Fortsett med Google</span>
                      </Button>
                    )}
                    {enabledProviders.includes('facebook') && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-9"
                        onClick={signInWithFacebook}
                      >
                        <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                        </svg>
                        <span className="text-sm">Fortsett med Facebook</span>
                      </Button>
                    )}
                    {enabledProviders.includes('apple') && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-9"
                        onClick={signInWithApple}
                      >
                        <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                        </svg>
                        <span className="text-sm">Fortsett med Apple</span>
                      </Button>
                    )}
                  </div>
                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <Separator />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">Eller</span>
                    </div>
                  </div>
                </>
              )}
              
              <form onSubmit={handleLogin} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-sm">E-post</Label>
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="din@epost.no"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    required
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password" className="text-sm">Passord</Label>
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                    className="h-9"
                  />
                </div>
                <Button
                  type="button"
                  variant="link"
                  className="px-0 text-xs h-auto"
                  onClick={() => setShowForgotPassword(true)}
                >
                  Glemt passord?
                </Button>
                <Button type="submit" className="w-full h-9" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Logg inn
                </Button>
              </form>
            </TabsContent>
            
            <TabsContent value="signup" className="space-y-3">
              {/* Social Signup Buttons */}
              {(enabledProviders.includes('google') || enabledProviders.includes('facebook') || enabledProviders.includes('apple')) && (
                <>
                  <div className="space-y-2">
                    {enabledProviders.includes('google') && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-9"
                        onClick={signInWithGoogle}
                      >
                        <Chrome className="mr-2 h-4 w-4" />
                        <span className="text-sm">Registrer med Google</span>
                      </Button>
                    )}
                    {enabledProviders.includes('facebook') && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-9"
                        onClick={signInWithFacebook}
                      >
                        <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                        </svg>
                        <span className="text-sm">Registrer med Facebook</span>
                      </Button>
                    )}
                    {enabledProviders.includes('apple') && (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-9"
                        onClick={signInWithApple}
                      >
                        <svg className="mr-2 h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                        </svg>
                        <span className="text-sm">Registrer med Apple</span>
                      </Button>
                    )}
                  </div>
                  <div className="relative py-2">
                    <div className="absolute inset-0 flex items-center">
                      <Separator />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">Eller</span>
                    </div>
                  </div>
                </>
              )}
              
              <form onSubmit={handleSignup} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="signup-name" className="text-sm">Fullt navn</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    placeholder="Ola Nordmann"
                    value={signupFullName}
                    onChange={(e) => setSignupFullName(e.target.value)}
                    required
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-email" className="text-sm">E-post</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    placeholder="din@epost.no"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    required
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-password" className="text-sm">Passord</Label>
                  <Input
                    id="signup-password"
                    type="password"
                    placeholder="••••••••"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    required
                    minLength={6}
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="signup-role" className="text-sm">Jeg er en</Label>
                  <Select value={signupRole} onValueChange={(value: 'child' | 'parent') => setSignupRole(value)}>
                    <SelectTrigger id="signup-role" className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="child">Barn</SelectItem>
                      <SelectItem value="parent">Forelder</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full h-9" disabled={isLoading}>
                  {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Registrer deg
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      <BottomNav />
    </div>
  );
};

export default AuthPage;
