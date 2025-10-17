import { useEffect } from "react";
import { useParams } from "react-router-dom";

export default function SocialCallbackPage() {
  const { provider } = useParams<{ provider: string }>();

  useEffect(() => {
    // Extract access token from URL hash or query params
    const hash = window.location.hash;
    const search = window.location.search;
    const params = new URLSearchParams(hash.substring(1) || search);
    const accessToken = params.get('access_token') || params.get('code');
    const error = params.get('error');

    if (error) {
      console.error('OAuth error:', error);
      // Post error to opener
      if (window.opener) {
        window.opener.postMessage(
          { type: `${provider}-oauth-error`, error },
          window.location.origin
        );
      }
      window.close();
      return;
    }

    if (accessToken) {
      // Post token to opener window
      if (window.opener) {
        window.opener.postMessage(
          { type: `${provider}-oauth-success`, accessToken },
          window.location.origin
        );
      }
      
      // Close popup after a short delay
      setTimeout(() => {
        window.close();
      }, 500);
    } else {
      // No token found
      if (window.opener) {
        window.opener.postMessage(
          { type: `${provider}-oauth-error`, error: 'No access token' },
          window.location.origin
        );
      }
      setTimeout(() => {
        window.close();
      }, 1000);
    }
  }, [provider]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">Autoriserer...</h2>
        <p className="text-muted-foreground">Dette vinduet lukkes automatisk.</p>
      </div>
    </div>
  );
}
