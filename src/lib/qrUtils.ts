import { supabase } from "@/integrations/supabase/client";

export const generateLinkToken = (userId: string): string => {
  const timestamp = Date.now();
  const token = btoa(`${userId}:${timestamp}`);
  return token;
};

export const decodeLinkToken = (token: string): { userId: string; timestamp: number } | null => {
  try {
    const decoded = atob(token);
    const [userId, timestampStr] = decoded.split(':');
    const timestamp = parseInt(timestampStr, 10);
    
    // Check if token is expired (24 hours)
    const twentyFourHours = 24 * 60 * 60 * 1000;
    if (Date.now() - timestamp > twentyFourHours) {
      return null;
    }
    
    return { userId, timestamp };
  } catch (error) {
    return null;
  }
};

export const linkParentToChild = async (parentId: string, childId: string, token: string) => {
  const { error } = await supabase
    .from('parent_child_links')
    .insert({
      parent_id: parentId,
      child_id: childId,
      link_token: token,
      status: 'active'
    });
  
  if (error) throw error;
  
  // Update child's parent_email
  const { data: parentProfile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', parentId)
    .single();
  
  if (parentProfile) {
    const { data: parentAuth } = await supabase.auth.admin.getUserById(parentId);
    
    await supabase
      .from('profiles')
      .update({ parent_email: parentAuth?.user?.email })
      .eq('id', childId);
  }
};
