import { Plus, MessageCircle } from "lucide-react";
import { Button } from "~/components/ui/button";
import type { Chat } from "..";
import { formatDistanceToNow } from "date-fns";
import { useNavigate, useParams } from "react-router";

interface ChatSidebarProps {
  chats: Chat[];
  onNewChat: () => void;
}

export function ChatSidebar({ chats, onNewChat }: ChatSidebarProps) {
  const navigate = useNavigate();
  const { chatId } = useParams();
  return (
    <div className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col h-full">
      <div className="p-4 border-b border-sidebar-border">
        <Button
          onClick={onNewChat}
          className="w-full gap-2 bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-2">
          {chats.map((chat) => (
            <div key={chat.id} className="group mb-2">
              <button
                onClick={() => navigate(`/${chat.id}`)}
                className={`w-full text-left px-3 py-2 rounded-md transition-colors flex items-start justify-between gap-2 ${
                  chatId === chat.id
                    ? "bg-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
              >
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <MessageCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {chat.title || "New Chat"}
                    </p>
                    <p className="text-xs opacity-70">
                      {formatDistanceToNow(new Date(chat.createdAt!), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 border-t border-sidebar-border">
        <div className="text-xs text-sidebar-foreground/60 text-center">
          <p>AI Assistant</p>
        </div>
      </div>
    </div>
  );
}
