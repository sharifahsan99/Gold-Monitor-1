import serverless from "serverless-http";
import type { Handler } from "@netlify/functions";
import { createApiApp } from "../src/api/createApiApp";

const { app } = createApiApp({ attachTerminalHandlers: true });
const expressHandler = serverless(app);

export const handler: Handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;

  let normalizedEvent = event;
  if (
    (event.path === "/.netlify/functions/api" || event.path === "/.netlify/functions/api/") &&
    event.rawUrl
  ) {
    try {
      const parsed = new URL(event.rawUrl);
      if (parsed.pathname.startsWith("/api")) {
        normalizedEvent = { ...event, path: parsed.pathname };
      }
    } catch {
      // ignore invalid rawUrl
    }
  }

  return (await expressHandler(normalizedEvent, context)) as any;
};
