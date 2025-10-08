import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MessageCircle } from "lucide-react";

const MessagesPage = () => {
  const { t } = useTranslation();

  const conversations = [
    {
      id: "1",
      userName: "Noah",
      userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Noah",
      lastMessage: "Hei! Er Monopol-spillet fortsatt tilgjengelig?",
      time: "5 min",
      unread: 2,
      listingImage: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=100",
    },
    {
      id: "2",
      userName: "Sofie",
      userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Sofie",
      lastMessage: "Takk for byttet! Datteren min elsker teddybjørnene 🧸",
      time: "1 time",
      unread: 0,
      listingImage: "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=100",
    },
    {
      id: "3",
      userName: "Lucas",
      userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Lucas",
      lastMessage: "Kan vi møtes ved parken i morgen?",
      time: "3 timer",
      unread: 1,
      listingImage: "https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=100",
    },
    {
      id: "4",
      userName: "Ella",
      userAvatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ella",
      lastMessage: "Perfekt! Gleder meg til å få puslespillet 🧩",
      time: "I går",
      unread: 0,
      listingImage: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=100",
    },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-6 pb-8 rounded-b-3xl shadow-lg sticky top-0 z-10">
        <h1 className="text-2xl font-bold">{t("messages")}</h1>
      </div>

      {/* Conversations List */}
      <div className="p-4 space-y-2">
        {conversations.length > 0 ? (
          conversations.map((conversation) => (
            <Card
              key={conversation.id}
              className="p-4 cursor-pointer hover:shadow-md transition-all border-none"
            >
              <div className="flex gap-3">
                <Avatar className="w-12 h-12 flex-shrink-0">
                  <AvatarImage src={conversation.userAvatar} />
                  <AvatarFallback>{conversation.userName[0]}</AvatarFallback>
                </Avatar>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between mb-1">
                    <h3 className="font-semibold text-sm">{conversation.userName}</h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                      {conversation.time}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-1 mb-2">
                    {conversation.lastMessage}
                  </p>
                  {conversation.unread > 0 && (
                    <Badge variant="default" className="text-xs">
                      {conversation.unread} ny{conversation.unread > 1 ? 'e' : ''}
                    </Badge>
                  )}
                </div>

                <img
                  src={conversation.listingImage}
                  alt="Listing"
                  className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                />
              </div>
            </Card>
          ))
        ) : (
          <div className="text-center py-20">
            <MessageCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
            <h3 className="font-semibold text-lg mb-2">{t("noMessages")}</h3>
            <p className="text-sm text-muted-foreground">
              Start å bytte leker for å få meldinger!
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagesPage;
