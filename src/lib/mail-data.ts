import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Lists need previews, not the potentially megabytes of HTML in each message.
export const MAIL_LIST_COLUMNS = "id,folder,custom_folder_id,from_address,from_name,to_addresses,cc_addresses,subject,snippet,read,message_id,mailbox_id,delivery_status,alias_id,created_at,spam_reason,list_unsubscribe,list_unsubscribe_post,list_id,unsubscribed_at";

export function emailBodyOptions(id: string) {
  return queryOptions({
    queryKey: ["emails", "body", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("emails").select("html,text_body").eq("id", id).single();
      if (error) throw error;
      return data;
    },
    staleTime: 30_000,
  });
}