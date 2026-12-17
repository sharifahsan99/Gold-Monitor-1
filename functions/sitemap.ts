import { Handler } from "@netlify/functions";
import fs from "fs";
import path from "path";
import {
  generateSitemapIndex,
  generatePageSitemap,
  generateCountrySitemap,
  generateNewsSitemap,
  generateImageSitemap,
  generateRobotsTxt,
} from "../src/services/sitemapGenerator";

function loadServerNewsArticles(): any[] {
  const candidates = [
    path.join(process.cwd(), "data", "news_articles.json"),
    path.join(__dirname, "..", "data", "news_articles.json"),
  ];
  for (const filePath of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // continue to next candidate
    }
  }
  return [];
}

export const handler: Handler = async (event) => {
  const type = event.queryStringParameters?.type || "index";
  const reqPath = (event.path || "").toLowerCase();

  let body = "";
  let contentType = "application/xml; charset=utf-8";

  if (type === "robots" || reqPath.endsWith("robots.txt")) {
    body = generateRobotsTxt();
    contentType = "text/plain; charset=utf-8";
  } else if (type === "page" || reqPath.endsWith("page-sitemap.xml")) {
    body = generatePageSitemap();
  } else if (type === "country" || reqPath.endsWith("country-sitemap.xml")) {
    body = generateCountrySitemap();
  } else if (type === "news" || reqPath.endsWith("news-sitemap.xml")) {
    body = generateNewsSitemap(loadServerNewsArticles());
  } else if (type === "image" || reqPath.endsWith("image-sitemap.xml")) {
    body = generateImageSitemap();
  } else {
    body = generateSitemapIndex();
  }

  return {
    statusCode: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=300, s-maxage=3600",
      "Access-Control-Allow-Origin": "*",
    },
    body,
  };
};
