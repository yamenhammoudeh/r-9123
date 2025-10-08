import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const MessagesPage = () => {
  const conversations = [
    {
      id: 1,
      name: "Emma",
      lastMessage: "Is the LEGO set still available?",
      time: "2m ago",
      unread: 2,
      avatar: null,
    },
    {
      id: 2,
      name: "Lucas",
      lastMessage: "Thanks for the swap!",
      time: "1h ago",
      unread: 0,
      avatar: null,
    },
    {
      id: 3,
      name: "Sofia",
      lastMessage: "Can we meet at the park?",
      time: "3h ago",
      unread: 1,
      avatar: null,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 bg-card border-b border-border px-4 py-4">
        <h1 className="text-2xl font-bold text-foreground">Messages</h1>
      </header>

      <div className="px-4 py-4 space-y-3">
        {conversations.map((conv) => (
          <Card
            key={conv.id}
            className="p-4 active:scale-[0.98] transition-transform cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Avatar className="w-12 h-12 bg-primary/10 border-2 border-primary/20">
                <div className="w-full h-full flex items-center justify-center text-primary font-bold">
                  {conv.name[0]}
                </div>
              </Avatar>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="font-semibold text-sm truncate">{conv.name}</h3>
                  <span className="text-xs text-muted-foreground">{conv.time}</span>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground truncate flex-1">
                    {conv.lastMessage}
                  </p>
                  {conv.unread > 0 && (
                    <Badge className="ml-2 bg-primary text-primary-foreground rounded-full px-2">
                      {conv.unread}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {conversations.length === 0 && (
        <div className="flex flex-col items-center justify-center h-96 px-4 text-center">
          <p className="text-muted-foreground mb-2">No messages yet</p>
          <p className="text-sm text-muted-foreground">
            Start swapping to connect with others!
          </p>
        </div>
      )}
    </div>
  );
};

export default MessagesPage;
