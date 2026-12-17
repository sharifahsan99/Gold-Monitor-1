import { Request, Response, NextFunction } from "express";

/**
 * Generates a simple hash string for ETag generation
 */
function generateHash(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `W/"${Math.abs(hash).toString(36)}"`;
}

export function cacheMiddleware(maxAgeSeconds: number = 60) {
  return (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== "GET") {
      return next();
    }

    // Set Cache-Control header
    res.setHeader("Cache-Control", `public, max-age=${maxAgeSeconds}, s-maxage=${maxAgeSeconds * 2}`);

    // Intercept res.send to calculate ETag and check conditional GET (If-None-Match)
    const originalSend = res.send.bind(res);

    res.send = (body: any): Response => {
      let bodyString = "";
      if (typeof body === "string") {
        bodyString = body;
      } else if (Buffer.isBuffer(body)) {
        bodyString = body.toString("utf8");
      } else if (typeof body === "object") {
        bodyString = JSON.stringify(body);
      }

      if (bodyString) {
        const etag = generateHash(bodyString);
        res.setHeader("ETag", etag);

        const clientEtag = req.headers["if-none-match"];
        if (clientEtag && clientEtag === etag) {
          res.status(304);
          return originalSend("");
        }
      }

      return originalSend(body);
    };

    next();
  };
}
