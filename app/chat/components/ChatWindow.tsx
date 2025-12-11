import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { Input } from "~/components/ui/input";
import { Button } from "~/components/ui/button";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getChat, sendMessage } from "~/api";
import { useNavigate, useParams } from "react-router";
import type { ChatMessage, Chat } from "..";
import { v4 as uuidv4 } from "uuid";

export function ChatWindow() {
  const [input, setInput] = useState("");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { chatId } = useParams();

  const isPending =
    queryClient.isMutating({
      mutationKey: ["sendMessage"],
    }) > 0;
  // Get chat data from server or cache
  const { data: serverChat } = useQuery({
    queryKey: ["chat", chatId],
    queryFn: () => getChat(chatId!),
    enabled: !!chatId,
  });

  // Get optimistic chat data from cache (includes new chats)
  const optimisticChat = queryClient.getQueryData<Chat>(["chat", chatId]);

  // Use optimistic data if available, otherwise use server data
  const chat = serverChat || optimisticChat;

  const { mutate: send } = useMutation({
    mutationKey: ["sendMessage"],
    mutationFn: (data: { chatId: string; content: string }) =>
      sendMessage(data, (chunk: string) => {
        // Stream callback...update the assistant message in real-time
        queryClient.setQueryData(
          ["chat", data.chatId],
          (old: Chat | undefined) => {
            if (!old) {
              return old;
            }

            const messages = [...old.messages];
            const lastMessage = messages[messages.length - 1];

            // If the last message is from the assistant, update it with the new chunk
            if (lastMessage && lastMessage.role === "ASSISTANT") {
              messages[messages.length - 1] = {
                ...lastMessage,
                content: lastMessage.content + chunk,
              };
            } else {
              // Create a new assistant message
              messages.push({
                id: uuidv4(),
                content: chunk,
                role: "ASSISTANT" as const,
                createdAt: new Date().toISOString(),
                chatId: data.chatId,
              });
            }

            const updatedChat = {
              ...old,
              messages,
              updatedAt: new Date().toISOString(),
            };

            return updatedChat;
          }
        );
      }),
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: ["chat", variables.chatId] });

      const previousChat = queryClient.getQueryData(["chat", variables.chatId]);

      queryClient.setQueryData(
        ["chat", variables.chatId],
        (old: Chat | undefined) => {
          if (!old) {
            // If no chat exists yet, create a new one (for new chats)
            return {
              id: variables.chatId,
              title: "New Chat",
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              messages: [
                {
                  id: uuidv4(),
                  content: variables.content,
                  role: "USER" as const,
                  createdAt: new Date().toISOString(),
                  chatId: variables.chatId,
                },
              ],
            };
          }

          // Add the new message to existing chat
          return {
            ...old,
            updatedAt: new Date().toISOString(),
            messages: [
              ...old.messages,
              {
                id: uuidv4(),
                content: variables.content,
                role: "USER" as const,
                createdAt: new Date().toISOString(),
                chatId: variables.chatId,
              },
            ],
          };
        }
      );

      return { previousChat, chatId: variables.chatId, isNewChat: !chatId };
    },
    onSuccess: (data: Chat, variables, context) => {
      queryClient.invalidateQueries({ queryKey: ["chats"] });
      // For new chats, navigate to the server-assigned ID if different from our generated ID
      if (context?.isNewChat && data.id !== variables.chatId) {
        navigate(`/${variables.chatId}`);
      }

      // Update the specific chat cache with server response
      // queryClient.setQueryData(["chat", data.id], data);

      // Also update the original chatId cache if it's different (for new chats)
      if (data.id !== variables.chatId) {
        queryClient.setQueryData(["chat", variables.chatId], data);
      }

      // Update the chats list cache to include this chat
      // queryClient.setQueryData(["chats"], (oldChats: Chat[] | undefined) => {
      //   const existingChats = oldChats || [];
      //   const existingChatIndex = existingChats.findIndex(
      //     (chat) => chat.id === data.id
      //   );

      //   if (existingChatIndex >= 0) {
      //     // Update existing chat
      //     const updatedChats = [...existingChats];
      //     updatedChats[existingChatIndex] = {
      //       ...data,
      //       updatedAt: new Date().toISOString(),
      //     };
      //     return updatedChats;
      //   } else {
      //     // Add new chat to the list (remove any temporary chat with the old ID)
      //     const filteredChats = existingChats.filter(
      //       (chat) => chat.id !== variables.chatId
      //     );
      //     return [data, ...filteredChats];
      //   }
      // });
    },
    onError: (err, variables, context) => {
      if (context?.previousChat) {
        queryClient.setQueryData(
          ["chat", context.chatId],
          context.previousChat
        );
      }
    },
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chat?.messages]);

  const onSendMessage = (content: string) => {
    let id = chatId || uuidv4();

    // For new chats, navigate immediately so the optimistic update is visible
    if (!chatId) {
      navigate(`/${id}`);
    }

    send({ chatId: id, content });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    onSendMessage(input);
    setInput("");
  };

  return (
    <div className="flex-1 flex flex-col bg-background h-full">
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {Boolean(chat?.messages?.length === 0 || !chatId) ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-foreground mb-2">
                Start a new conversation
              </h2>
              <p className="text-muted-foreground">
                Ask me anything and I'll help you out
              </p>
            </div>
          </div>
        ) : (
          <>
            {chat?.messages?.map((message: ChatMessage, index: number) => {
              const isLastUserMessage =
                message.role === "USER" && index === chat.messages.length - 1;
              return (
                <div key={message.id}>
                  <div
                    className={`flex gap-4 ${
                      message.role === "USER" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-md px-4 py-3 rounded-lg ${
                        message.role === "USER"
                          ? "bg-primary text-primary-foreground rounded-br-none"
                          : "bg-card text-card-foreground border border-border rounded-bl-none"
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                    </div>
                  </div>

                  {isPending && isLastUserMessage && (
                    <div className="flex justify-end mt-2 mr-2">
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <span className="inline-flex">
                          {"Sending".split("").map((letter, letterIndex) => (
                            <span
                              key={letterIndex}
                              className="transition-all duration-300"
                              style={{
                                animation: `glow-pulse 1.5s ease-in-out infinite`,
                                animationDelay: `${letterIndex * 0.15}s`,
                                textShadow: `0 0 4px currentColor, 0 0 8px currentColor`,
                                filter: `brightness(${1 + Math.sin(Date.now() / 200 + letterIndex) * 0.3})`,
                              }}
                            >
                              {letter}
                            </span>
                          ))}
                        </span>
                        <div className="flex gap-0.5 ml-1">
                          <div
                            className="w-1 h-1 bg-current rounded-full animate-pulse"
                            style={{
                              animationDelay: "0s",
                              boxShadow: "0 0 4px currentColor",
                            }}
                          />
                          <div
                            className="w-1 h-1 bg-current rounded-full animate-pulse"
                            style={{
                              animationDelay: "0.2s",
                              boxShadow: "0 0 4px currentColor",
                            }}
                          />
                          <div
                            className="w-1 h-1 bg-current rounded-full animate-pulse"
                            style={{
                              animationDelay: "0.4s",
                              boxShadow: "0 0 4px currentColor",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="border-t border-border p-4 bg-background">
        <form onSubmit={handleSubmit} className="flex gap-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 bg-secondary text-foreground border-input placeholder:text-muted-foreground"
          />
          <Button
            type="submit"
            disabled={!input.trim() || isPending}
            className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
