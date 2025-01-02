import { MessageSquare } from "lucide-react";
import { Button } from "./ui/button";
import { ScrollArea } from "./ui/scroll-area";

const MessageCenter = () => {
  const messages = [
    { id: 1, user: "Alice", message: "Is the LEGO set still available?", time: "2m ago" },
    { id: 2, user: "Bob", message: "Would you trade the teddy bear for my toy car?", time: "1h ago" },
  ];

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
              <div className="flex justify-between items-center mb-2">
                <span className="font-medium text-estate-800">{msg.user}</span>
                <span className="text-sm text-estate-500">{msg.time}</span>
              </div>
              <p className="text-estate-600">{msg.message}</p>
              <Button variant="outline" size="sm" className="mt-2">
                Reply
              </Button>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};

export default MessageCenter;