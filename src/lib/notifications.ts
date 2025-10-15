import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface NotificationPayload {
  title: string;
  body: string;
  data?: {
    url?: string;
    type?: string;
    [key: string]: any;
  };
}

// Check if we're on a native platform
const isNativePlatform = () => Capacitor.isNativePlatform();

export const requestPermissions = async (): Promise<boolean> => {
  if (!isNativePlatform()) {
    console.log('Push notifications only available on native platforms');
    return false;
  }
  
  try {
    const result = await PushNotifications.requestPermissions();
    
    if (result.receive === 'granted') {
      await PushNotifications.register();
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Error requesting permissions:', error);
    return false;
  }
};

export const registerToken = async (userId: string): Promise<void> => {
  if (!isNativePlatform()) {
    return; // Skip on web
  }
  
  try {
    // Get platform
    const platform = getPlatform();
    
    // Listen for registration
    await PushNotifications.addListener('registration', async (token) => {
      console.log('Push registration success, token: ' + token.value);
      
      // Save token to database
      const { error } = await supabase
        .from('fcm_tokens')
        .upsert({
          user_id: userId,
          token: token.value,
          platform,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'token'
        });
      
      if (error) {
        console.error('Error saving FCM token:', error);
      }
    });

    await PushNotifications.addListener('registrationError', (error) => {
      console.error('Error on registration: ' + JSON.stringify(error));
    });
  } catch (error) {
    console.error('Error registering token:', error);
  }
};

export const setupNotificationListeners = (navigate: (path: string) => void): void => {
  if (!isNativePlatform()) {
    return; // Skip on web
  }
  
  // Notification received while app is in foreground
  PushNotifications.addListener('pushNotificationReceived', (notification) => {
    console.log('Push notification received: ', notification);
    
    toast(notification.title || 'Ny notifikasjon', {
      description: notification.body,
      action: notification.data?.url ? {
        label: 'Se',
        onClick: () => navigateFromNotification(notification.data, navigate)
      } : undefined
    });
  });

  // Notification clicked/tapped
  PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
    console.log('Push notification action performed', notification);
    
    navigateFromNotification(notification.notification.data, navigate);
  });
};

export const navigateFromNotification = (data: any, navigate: (path: string) => void): void => {
  if (!data) return;
  
  if (data.url) {
    navigate(data.url);
  } else if (data.type) {
    // Handle different notification types
    switch (data.type) {
      case 'message':
        navigate(`/messages?conversation=${data.conversationId}`);
        break;
      case 'offer':
        navigate(`/offers/${data.offerId}`);
        break;
      case 'search_match':
        navigate(`/search?savedSearchId=${data.searchId}`);
        break;
      default:
        navigate('/notifications');
    }
  }
};

export const removeToken = async (): Promise<void> => {
  if (!isNativePlatform()) {
    return; // Skip on web
  }
  
  try {
    const { data: tokens } = await supabase
      .from('fcm_tokens')
      .select('token')
      .eq('user_id', (await supabase.auth.getUser()).data.user?.id);
    
    if (tokens && tokens.length > 0) {
      await supabase
        .from('fcm_tokens')
        .delete()
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id);
    }
    
    await PushNotifications.removeAllListeners();
  } catch (error) {
    console.error('Error removing token:', error);
  }
};

const getPlatform = (): string => {
  const userAgent = navigator.userAgent.toLowerCase();
  
  if (/iphone|ipad|ipod/.test(userAgent)) {
    return 'ios';
  } else if (/android/.test(userAgent)) {
    return 'android';
  }
  
  return 'web';
};
