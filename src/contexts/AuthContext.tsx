import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { registerToken, removeToken } from "@/lib/notifications";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  signUp: (email: string, password: string, fullName: string, role: 'child' | 'parent' | 'admin') => Promise<void>;
  signUpWithPhone: (phone: string, password: string, fullName: string, role: 'child' | 'parent' | 'admin') => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signInWithPhone: (phone: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  verifyOtp: (phone: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  getEnabledProviders: () => Promise<string[]>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (event === 'SIGNED_IN' && session?.user) {
          queryClient.invalidateQueries();
          // Register FCM token after sign in
          setTimeout(() => {
            registerToken(session.user.id);
          }, 0);
        }
        
        if (event === 'SIGNED_OUT') {
          queryClient.clear();
          // Remove FCM token on sign out
          setTimeout(() => {
            removeToken();
          }, 0);
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
      
      // Register token if already signed in
      if (session?.user) {
        setTimeout(() => {
          registerToken(session.user.id);
        }, 0);
      }
    });

    return () => subscription.unsubscribe();
  }, [queryClient]);

  const signUp = async (email: string, password: string, fullName: string, role: 'child' | 'parent' | 'admin') => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
            role: role
          }
        }
      });

      if (error) {
        // Better error handling for "user already exists" scenario
        if (error.message.includes('already registered') || error.message.includes('already exists') || error.message.includes('User already registered')) {
          toast({
            title: "E-posten er allerede i bruk",
            description: "Hvis du tror dette er en feil, kontakt administrator for hjelp.",
            variant: "destructive",
          });
        } else {
          toast({
            title: "Feil ved registrering",
            description: error.message,
            variant: "destructive",
          });
        }
        throw error;
      }

      toast({
        title: "Registrering vellykket!",
        description: "Du er nå registrert og kan logge inn.",
      });
    } catch (error: any) {
      // Error already handled above
      throw error;
    }
  };

  const signUpWithPhone = async (phone: string, password: string, fullName: string, role: 'child' | 'parent' | 'admin') => {
    try {
      const { error } = await supabase.auth.signUp({
        phone,
        password,
        options: {
          data: {
            full_name: fullName,
            role: role
          }
        }
      });

      if (error) throw error;

      toast({
        title: "SMS sendt!",
        description: "Skriv inn verifiseringskoden fra SMS",
      });
    } catch (error: any) {
      toast({
        title: "Feil ved registrering",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Fetch user's name for personalized welcome message
      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', data.user.id)
          .single();
        
        const userName = profile?.full_name?.split(' ')[0] || '';
        
        toast({
          title: userName ? `Velkommen ${userName} tilbake!` : "Velkommen tilbake!",
          description: "Du er nå logget inn",
        });
      }
    } catch (error: any) {
      toast({
        title: "Feil ved innlogging",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signInWithPhone = async (phone: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        phone,
        password,
      });

      if (error) throw error;

      toast({
        title: "SMS sendt!",
        description: "Skriv inn verifiseringskoden",
      });
    } catch (error: any) {
      toast({
        title: "Feil ved innlogging",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const verifyOtp = async (phone: string, token: string) => {
    try {
      const { error } = await supabase.auth.verifyOtp({
        phone,
        token,
        type: 'sms'
      });

      if (error) throw error;

      // Update profile with phone verification
      if (user) {
        await supabase
          .from('profiles')
          .update({ phone_verified: true, phone_number: phone })
          .eq('id', user.id);
      }

      toast({
        title: "Verifisert!",
        description: "Telefonnummeret ditt er nå verifisert",
      });
    } catch (error: any) {
      toast({
        title: "Feil ved verifisering",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      toast({
        title: "Logget ut",
        description: "Du er nå logget ut",
      });
    } catch (error: any) {
      toast({
        title: "Feil",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) throw error;

      toast({
        title: "E-post sendt!",
        description: "Sjekk e-posten din for å tilbakestille passordet",
      });
    } catch (error: any) {
      toast({
        title: "Feil",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const updatePassword = async (newPassword: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      toast({
        title: "Passord oppdatert!",
        description: "Ditt passord er nå endret",
      });
    } catch (error: any) {
      toast({
        title: "Feil",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signInWithGoogle = async () => {
    try {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const redirectTo = isMobile 
        ? 'no.toyswap.app://auth-callback'
        : `${window.location.origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: isMobile,
        }
      });

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Feil ved Google-innlogging",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signInWithFacebook = async () => {
    try {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const redirectTo = isMobile 
        ? 'no.toyswap.app://auth-callback'
        : `${window.location.origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'facebook',
        options: {
          redirectTo,
          skipBrowserRedirect: isMobile,
        }
      });

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Feil ved Facebook-innlogging",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const signInWithApple = async () => {
    try {
      const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
      const redirectTo = isMobile 
        ? 'no.toyswap.app://auth-callback'
        : `${window.location.origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'apple',
        options: {
          redirectTo,
          skipBrowserRedirect: isMobile,
        }
      });

      if (error) throw error;
    } catch (error: any) {
      toast({
        title: "Feil ved Apple-innlogging",
        description: error.message,
        variant: "destructive",
      });
      throw error;
    }
  };

  const getEnabledProviders = async (): Promise<string[]> => {
    try {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('setting_key, setting_value')
        .eq('category', 'auth')
        .like('setting_key', '%_enabled');

      if (error) throw error;

      const enabled = data
        ?.filter(setting => {
          const value = setting.setting_value as { enabled?: boolean } | null;
          return value?.enabled === true;
        })
        .map(setting => setting.setting_key.replace('_enabled', '')) || [];

      return enabled;
    } catch (error) {
      console.error('Error fetching enabled providers:', error);
      return ['email']; // Always return email as fallback
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      session, 
      signUp, 
      signUpWithPhone,
      signIn, 
      signInWithPhone,
      signInWithGoogle,
      signInWithFacebook,
      signInWithApple,
      verifyOtp,
      signOut, 
      resetPassword, 
      updatePassword,
      getEnabledProviders,
      isLoading 
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
