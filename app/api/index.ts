import { request } from "./request";

export const listChats = async () => {
  const response = await request.get("/chats");

  return response.data;
};

export const getChat = async (id: string) => {
  const response = await request.get(`/chats/${id}`);

  return response.data;
};

export const sendMessage = async (
  data: {
    chatId: string;
    content: string;
  },
  onStream?: (chunk: string) => void
) => {
  if (onStream) {
    // Stream response using fetch
    const baseURL = request.defaults.baseURL || "http://localhost:3000";
    const response = await fetch(`${baseURL}/chats`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();

    if (reader) {
      let fullContent = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter((line) => line.trim());

          for (const line of lines) {
            console.log("Raw line:", line);
            try {
              const parsed = JSON.parse(line);
              console.log("Parsed line:", parsed);
              if (parsed.role === "ASSISTANT" && parsed.content) {
                console.log("Calling onStream with content:", parsed.content);
                fullContent += parsed.content;
                onStream(parsed.content);
              }
            } catch (e) {
              console.log("Error parsing line:", e, "Raw line:", line);
              // Skip invalid JSON
            }
          }
        }
      } finally {
        reader.releaseLock();
      }

      // Return the full concatenated content
      return {
        id: data.chatId,
        content: fullContent,
        streamed: true,
      };
    }
  } else {
    // Non-streaming response (fallback)
    const response = await request.post(`/chats`, data);
    return response.data;
  }
};
