import { supabase } from "@/integrations/supabase/client";
import welcomeSwap1 from "@/assets/welcome-swap-1.jpg";
import welcomeSwap2 from "@/assets/welcome-swap-2.jpg";
import welcomeSwap3 from "@/assets/welcome-swap-3.jpg";
import welcomeSwap4 from "@/assets/welcome-swap-4.jpg";

export const uploadWelcomeImages = async () => {
  const images = [
    { url: welcomeSwap1, name: 'welcome-swap-1.jpg' },
    { url: welcomeSwap2, name: 'welcome-swap-2.jpg' },
    { url: welcomeSwap3, name: 'welcome-swap-3.jpg' },
    { url: welcomeSwap4, name: 'welcome-swap-4.jpg' },
  ];

  const uploadedUrls: string[] = [];

  for (const image of images) {
    try {
      // Fetch the image as a blob
      const response = await fetch(image.url);
      const blob = await response.blob();

      // Upload to Supabase storage
      const { error: uploadError } = await supabase.storage
        .from('onboarding-images')
        .upload(image.name, blob, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('onboarding-images')
        .getPublicUrl(image.name);

      uploadedUrls.push(publicUrl);
    } catch (error) {
      console.error(`Error uploading ${image.name}:`, error);
    }
  }

  // Update admin settings with the uploaded URLs
  if (uploadedUrls.length > 0) {
    const { error } = await supabase
      .from('admin_settings')
      .upsert({
        category: 'welcome_page',
        setting_key: 'images',
        setting_value: { urls: uploadedUrls },
      }, { onConflict: 'category,setting_key' });

    if (error) {
      console.error('Error updating welcome page settings:', error);
    } else {
      console.log('Welcome page images uploaded successfully!');
    }
  }

  return uploadedUrls;
};
