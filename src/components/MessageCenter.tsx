import { MessageSquare, Send } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";
import { Input } from "./ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const MessageCenter = () => {
  const [newMessage, setNewMessage] = useState("");
  const { toast } = useToast();
  const messages = [
    { 
      id: 1, 
      user: "Alice", 
      message: "Is the LEGO set still available?", 
      time: "2m ago",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Alice"
    },
    { 
      id: 2, 
      user: "Bob", 
      message: "Would you trade the teddy bear for my toy car?", 
      time: "1h ago",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Bob"
    },
  ];

  const handleSendMessage = (messageId: number) => {
    if (!newMessage.trim()) return;
    
    toast({
      title: "Message Sent!",
      description: "Your message has been delivered.",
    });
    
    setNewMessage("");
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h2 className="text-3xl font-display text-estate-800 mb-6 flex items-center gap-2">
        <MessageSquare className="text-estate-600" />
        Messages
      </h2>
      <ScrollArea className="h-[400px] rounded-md border p-4">
        <div className="space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className="bg-estate-50 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <img 
                  src={msg.avatar} 
                  alt={msg.user} 
                  className="w-8 h-8 rounded-full"
                />
                <div className="flex-1">
                  <span className="font-medium text-estate-800">{msg.user}</span>
                  <span className="text-sm text-estate-500 ml-2">{msg.time}</span>
                </div>
              </div>
              <p className="text-estate-600 mb-4">{msg.message}</p>
              <div className="flex gap-2">
                <Input
                  placeholder="Type your reply..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1"
                />
                <Button 
                  onClick={() => handleSendMessage(msg.id)}
                  className="flex items-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  Reply
                </Button>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

export default MessageCenter;