import { initBotId } from "botid/client/core";

initBotId({
  protect: [
    { path: "/api/posts", method: "GET" },
    { path: "/api/posts", method: "POST" },
    { path: "/api/posts/*", method: "PATCH" },
    { path: "/api/posts/*", method: "DELETE" },
    { path: "/api/metadata", method: "POST" },
  ],
});
