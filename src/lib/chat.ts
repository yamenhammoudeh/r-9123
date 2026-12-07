import { supabase } from "@/integrations/supabase/client";

/** Find or create the chat between the current user and `otherUserId` about a toy. Returns the conversation id. */
export async function openConversation(listingId: string, otherUserId: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke("create-or-get-conversation", {
    body: { listingId, otherUserId },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  if (!data?.conversationId) throw new Error("Fant ikke samtalen");
  return data.conversationId as string;
}
