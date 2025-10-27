import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');

  useEffect(() => {
    const handleAuthCallback = async () => {
      try {
        // Extract tokens from URL hash
        const hash = window.location.hash;
        if (hash) {
          const params = new URLSearchParams(hash.substring(1));
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');
          const type = params.get('type');

          if (accessToken) {
            // Set session with tokens from magic link (any type)
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken || '',
            });

            if (error) {
              console.error('Error setting session:', error);
              setStatus('error');
              toast({
                title: "Innlogging mislyktes",
                description: "Kunne ikke fullføre innlogging. Prøv igjen.",
                variant: "destructive",
              });
              setTimeout(() => navigate('/welcome'), 2000);
              return;
            }

            // Clear hash to prevent re-processing
            window.history.replaceState(null, '', window.location.pathname);

            // Get user profile to show personalized welcome
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
              const { data: profile } = await supabase
                .from('profiles')
                .select('full_name')
                .eq('id', user.id)
                .single();
              
              const userName = profile?.full_name?.split(' ')[0] || 'tilbake';
              setStatus('success');
              toast({
                title: `Velkommen ${userName}!`,
                description: "Du er nå logget inn",
              });
            } else {
              setStatus('success');
              toast({
                title: "Velkommen!",
                description: "Du er nå logget inn",
              });
            }
            
            // Wait a moment for auth state to propagate
            setTimeout(() => {
              navigate('/');
            }, 500);
            return;
          }
        }

        // If no hash params, check if already authenticated
        const { data: { session } } = await supabase.auth.getSession();
        
        if (session) {
          setStatus('success');
          navigate('/');
        } else {
          // No session found, redirect to welcome
          setStatus('error');
          setTimeout(() => navigate('/welcome'), 1000);
        }
      } catch (error) {
        console.error('Auth callback error:', error);
        setStatus('error');
        toast({
          title: "Feil",
          description: "Noe gikk galt ved innlogging",
          variant: "destructive",
        });
        setTimeout(() => navigate('/welcome'), 2000);
      }
    };

    handleAuthCallback();
  }, [navigate, toast]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        {status === 'processing' && (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
            <h2 className="text-xl font-semibold">Logger inn...</h2>
            <p className="text-muted-foreground">Vennligst vent</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="text-4xl">✓</div>
            <h2 className="text-xl font-semibold text-green-600">Vellykket!</h2>
            <p className="text-muted-foreground">Omdirigerer...</p>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div className="text-4xl">✗</div>
            <h2 className="text-xl font-semibold text-destructive">Noe gikk galt</h2>
            <p className="text-muted-foreground">Omdirigerer til velkommen-siden...</p>
          </>
        )}
      </div>
    </div>
  );
}
