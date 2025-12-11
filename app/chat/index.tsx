import { ChatSidebar } from "./components/ChatSidebar";
import { ChatWindow } from "./components/ChatWindow";
import { useNavigate } from "react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { listChats } from "~/api";
import { useEffect } from "react";

export interface Chat {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ChatMessage = {
  id: string;
  role: "USER" | "ASSISTANT";
  content: string;
  createdAt: string;
  chatId: string;
};

export default function ChatView() {
  const queryClient = useQueryClient();
  const { data: chatsData } = useQuery({
    queryKey: ["chats"],
    queryFn: () => listChats(),
  });
  const navigate = useNavigate();

  const cachedChats = queryClient.getQueryData<Chat[]>(["chats"]) || [];

  const handleNewChat = () => {
    navigate(`/`);
  };

  useEffect(() => {
    if (chatsData) {
      queryClient.setQueryData(["chats"], chatsData);
    }
  }, [chatsData, queryClient]);

  return (
    <div className="flex h-screen bg-background">
      <ChatSidebar chats={cachedChats} onNewChat={handleNewChat} />
      <ChatWindow />
    </div>
  );
}
