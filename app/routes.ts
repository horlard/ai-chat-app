import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/chat.tsx"),
  route(":chatId", "routes/chat.tsx", { id: "chat" }),
] satisfies RouteConfig;
