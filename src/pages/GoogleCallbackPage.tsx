import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const GoogleCallbackPage = () => {
  const navigate = useNavigate();

  useEffect(() => {
    // Extract access token from URL hash
    const hash = window.location.hash;
    const params = new URLSearchParams(hash.substring(1));
    const accessToken = params.get('access_token');
    const error = params.get('error');

    if (error) {
      console.error('OAuth error:', error);
      // Post error to opener
      if (window.opener) {
        window.opener.postMessage(
          { type: 'google-oauth-error', error },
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
          { type: 'google-oauth-success', accessToken },
          window.location.origin
        );
      }
      
      // Close popup after a short delay
      setTimeout(() => {
        window.close();
      }, 500);
    } else {
      // No token found, redirect to error page
      navigate('/');
    }
  }, [navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h2 className="text-xl font-semibold mb-2">Autoriserer...</h2>
        <p className="text-muted-foreground">Dette vinduet lukkes automatisk.</p>
      </div>
    </div>
  );
};

export default GoogleCallbackPage;
