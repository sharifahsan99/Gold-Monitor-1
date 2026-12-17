import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { getSEOMetadataByPath } from "./src/services/seoManager";
import { createApiApp } from "./src/api/createApiApp";
import { globalErrorHandler, notFoundHandler } from "./src/api/common/middleware/errorHandler";
import {
  generateSitemapIndex,
  generatePageSitemap,
  generateCountrySitemap,
  generateNewsSitemap,
  generateImageSitemap,
  generateRobotsTxt,
} from "./src/services/sitemapGenerator";

async function startServer() {
  const {
    app,
    envConfig,
    getNewsStore,
    getGlobalRatesStore,
    getRedirectsStore,
    recordRedirectHit,
    sanitizeServerArticleHtml,
  } = createApiApp({ attachTerminalHandlers: false });

  const PORT = envConfig.port;

  // Dynamically Generated XML Sitemaps and Robots.txt (30s cache so new posts appear immediately)
  app.get("/sitemap.xml", (_req, res) => {
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=30, s-maxage=30");
    res.send(generateSitemapIndex());
  });

  app.get("/page-sitemap.xml", (_req, res) => {
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=60, s-maxage=60");
    res.send(generatePageSitemap());
  });

  app.get("/country-sitemap.xml", (_req, res) => {
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=60, s-maxage=60");
    res.send(generateCountrySitemap());
  });

  app.get("/news-sitemap.xml", (_req, res) => {
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=30, s-maxage=30");
    res.send(generateNewsSitemap(getNewsStore()));
  });

  app.get("/image-sitemap.xml", (_req, res) => {
    res.header("Content-Type", "application/xml; charset=utf-8");
    res.header("Cache-Control", "public, max-age=60, s-maxage=60");
    res.send(generateImageSitemap());
  });

  app.get("/robots.txt", (_req, res) => {
    res.header("Content-Type", "text/plain; charset=utf-8");
    res.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    res.send(generateRobotsTxt());
  });

  app.get("/llms.txt", (_req, res) => {
    const llmsPath = path.join(process.cwd(), "public", "llms.txt");
    res.header("Content-Type", "text/markdown; charset=utf-8");
    res.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    if (fs.existsSync(llmsPath)) {
      return res.sendFile(llmsPath);
    }
    return res.send(
      "# GoldMonitor.org\n\n> Real-time global gold & silver price monitor.\n\n- [Home](https://goldmonitor.org/)\n- [Countries](https://goldmonitor.org/countries)\n- [Calculator](https://goldmonitor.org/calculator)\n- [News](https://goldmonitor.org/news)\n"
    );
  });

  app.get("/.well-known/ard.json", (_req, res) => {
    const ardPath = path.join(process.cwd(), "public", ".well-known", "ard.json");
    res.header("Content-Type", "application/json; charset=utf-8");
    res.header("Cache-Control", "public, max-age=3600, s-maxage=86400");
    if (fs.existsSync(ardPath)) {
      return res.sendFile(ardPath);
    }
    return res.json({
      entries: [
        {
          identifier: "urn:air:goldmonitor.org:api:gold-prices-v1",
          displayName: "GoldMonitor Public Gold & Silver Prices REST API",
          type: "application/openapi+json",
          url: "https://goldmonitor.org/api/v1/openapi.json",
        },
      ],
    });
  });

  // Live HTTP Redirect Interceptor Middleware (301 / 302 / 410) before HTML fallback
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const rawPath = (req.path || "").toLowerCase();
    if (!rawPath || rawPath.startsWith("/api") || rawPath.startsWith("/@") || rawPath.startsWith("/node_modules") || rawPath.startsWith("/assets/")) {
      return next();
    }
    const noTrailing = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;

    const matchedRule = getRedirectsStore().find((rule) => {
      if (!rule || !rule.enabled) return false;
      if (rule.matchTrailingSlash) {
        return noTrailing === rule.sourcePath;
      }
      return rawPath === rule.sourcePath;
    });

    if (!matchedRule) return next();

    recordRedirectHit(matchedRule);

    if (matchedRule.statusCode === 410) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=300");
      return res.status(410).send(
        `<!doctype html><html lang="en"><head><meta charset="utf-8" /><title>410 Gone | GoldMonitor</title><meta name="robots" content="noindex, nofollow" /></head><body style="font-family:sans-serif;max-width:600px;margin:48px auto;padding:16px"><h1>410 - Content Permanently Removed</h1><p>This URL has been permanently removed from GoldMonitor.</p><p><a href="/news">Browse Gold Market News</a> | <a href="/">Go to Homepage</a></p></body></html>`
      );
    }

    res.setHeader("Cache-Control", matchedRule.statusCode === 301 ? "public, max-age=3600" : "no-cache");
    return res.redirect(matchedRule.statusCode, matchedRule.targetUrl);
  });

  // Dynamic Server-Side HTML Rendering Engine for SEO & Google Indexing
  function renderHtmlWithSeo(
    html: string,
    urlPath: string,
    articles: any[] = [],
    liveRatesMap?: Record<string, any>
  ): { html: string; statusCode: number } {
    const seo = getSEOMetadataByPath(urlPath, articles, liveRatesMap);
    const normalizedPath = ((urlPath || "/").toLowerCase().trim().split("?")[0].split("#")[0].replace(/\/+$/, "")) || "/";

    const escapeAttr = (str: string) =>
      (str || "")
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const findMatchingArticle = () => {
      if (!normalizedPath.startsWith("/news/")) return null;
      const slugPart = decodeURIComponent(normalizedPath.slice(6)).trim().toLowerCase();
      const published = (articles || []).filter((a: any) => a && (!a.status || a.status === "published"));
      return (
        published.find((a: any) => {
          const s1 = (a.seo?.slug || "").toLowerCase().trim();
          const s2 = (a.slug || "").toLowerCase().trim();
          const s3 = (a.id || "").toLowerCase().trim();
          return s1 === slugPart || s2 === slugPart || s3 === slugPart;
        }) || null
      );
    };

    const isAdminNoIndexPath = ["/login", "/dashboard", "/analytics", "/mobile", "/automation", "/price-manager", "/manual-price"].some(
      (p) => normalizedPath === p || normalizedPath.startsWith(`${p}/`)
    );
    const statusCode = seo.isNoIndex && !isAdminNoIndexPath ? 404 : 200;

    let modified = html;

    if (/<title>[\s\S]*?<\/title>/i.test(modified)) {
      modified = modified.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(seo.title)}</title>`);
    } else {
      modified = modified.replace("</head>", `  <title>${escapeAttr(seo.title)}</title>\n</head>`);
    }

    if (/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="description" content="${escapeAttr(seo.description)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta name="description" content="${escapeAttr(seo.description)}" />\n</head>`);
    }

    if (seo.isNoIndex) {
      modified = modified.replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, "");
    } else if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
        `<link rel="canonical" href="${escapeAttr(seo.canonicalUrl)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <link rel="canonical" href="${escapeAttr(seo.canonicalUrl)}" />\n</head>`);
    }

    if (/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:title" content="${escapeAttr(seo.title)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta property="og:title" content="${escapeAttr(seo.title)}" />\n</head>`);
    }

    if (/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:description" content="${escapeAttr(seo.description)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta property="og:description" content="${escapeAttr(seo.description)}" />\n</head>`);
    }

    if (/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:url" content="${escapeAttr(seo.canonicalUrl)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta property="og:url" content="${escapeAttr(seo.canonicalUrl)}" />\n</head>`);
    }

    if (/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
        `<meta property="og:type" content="${escapeAttr(seo.pageType || "website")}" />`
      );
    }
    if (seo.imageUrl) {
      if (/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
        modified = modified.replace(
          /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
          `<meta property="og:image" content="${escapeAttr(seo.imageUrl)}" />`
        );
      }
      if (/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
        modified = modified.replace(
          /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
          `<meta name="twitter:image" content="${escapeAttr(seo.imageUrl)}" />`
        );
      }
    }

    if (/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta name="twitter:title" content="${escapeAttr(seo.title)}" />\n</head>`);
    }
    if (/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta name="twitter:description" content="${escapeAttr(seo.description)}" />\n</head>`);
    }
    modified = modified.replace("</head>", `  <meta property="og:updated_time" content="${new Date().toISOString()}" />\n</head>`);

    const robotsVal = seo.isNoIndex
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
    if (/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i.test(modified)) {
      modified = modified.replace(
        /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
        `<meta name="robots" content="${robotsVal}" />`
      );
    } else {
      modified = modified.replace("</head>", `  <meta name="robots" content="${robotsVal}" />\n</head>`);
    }

    if (seo.jsonLdSchemas && seo.jsonLdSchemas.length > 0) {
      const jsonLdMarkup = seo.jsonLdSchemas
        .map((s) => `<script type="application/ld+json" data-seo="jsonld">\n${JSON.stringify(s, null, 2).replace(/</g, "\\u003c")}\n</script>`)
        .join("\n");
      modified = modified.replace("</head>", `${jsonLdMarkup}\n</head>`);
    }

    const matchedArticle = findMatchingArticle();
    let ssrInnerHtml = "";

    if (matchedArticle && !seo.isNoIndex) {
      const safeBodyHtml = sanitizeServerArticleHtml(matchedArticle.content || matchedArticle.excerpt || "");
      const imgMarkup = matchedArticle.imageUrl
        ? `<img src="${escapeAttr(matchedArticle.imageUrl)}" alt="${escapeAttr(matchedArticle.imageAlt || matchedArticle.title)}" />`
        : "";
      ssrInnerHtml = `<main data-ssr="news-article"><article><header><h1>${escapeAttr(matchedArticle.title)}</h1><p>${escapeAttr(matchedArticle.author || "Shariful Islam")} • ${escapeAttr(matchedArticle.date || "")} • ${escapeAttr(matchedArticle.category || "Market Analysis")}</p></header>${imgMarkup}<p>${escapeAttr(matchedArticle.excerpt || "")}</p><div>${safeBodyHtml}</div><footer><nav><a href="/news">All Gold Market News</a> | <a href="/">Live Gold Prices</a></nav></footer></article></main>`;
    } else if (statusCode === 404) {
      ssrInnerHtml = `<main data-ssr="not-found"><h1>404 - Page Not Found</h1><p>${escapeAttr(seo.description)}</p><nav><a href="/news">Browse Latest Gold News</a> | <a href="/">GoldMonitor Home</a></nav></main>`;
    } else if (normalizedPath === "/news") {
      const published = (articles || []).filter((a: any) => a && (!a.status || a.status === "published"));
      const listItems = published
        .map((a: any) => {
          const slug = a.seo?.slug || a.slug || a.id;
          return `<li><a href="/news/${escapeAttr(slug)}">${escapeAttr(a.title)}</a><p>${escapeAttr(a.excerpt || "")}</p></li>`;
        })
        .join("");
      ssrInnerHtml = `<main data-ssr="news-index"><h1>Gold Market News &amp; Bullion Intelligence</h1><p>${escapeAttr(seo.description)}</p><ul>${listItems}</ul></main>`;
    } else if (!isAdminNoIndexPath) {
      ssrInnerHtml = `<main data-ssr="page"><h1>${escapeAttr(seo.title)}</h1><p>${escapeAttr(seo.description)}</p><nav><a href="/">Live Gold Prices</a> | <a href="/countries">Countries</a> | <a href="/calculator">Calculator</a> | <a href="/news">News</a></nav></main>`;
    }

    if (ssrInnerHtml) {
      modified = modified.replace('<div id="root"></div>', `<div id="root">${ssrInnerHtml}</div>`);
    }

    return { html: modified, statusCode };
  }

  // Vite middleware for development vs static build for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    app.use(async (req, res, next) => {
      if (req.method !== "GET") return next();
      const isApi = req.path.startsWith("/api");
      const isViteInternal = req.path.startsWith("/@") || req.path.startsWith("/node_modules") || req.path.startsWith("/__");
      const isAsset = req.path.match(/\.[a-zA-Z0-9]+$/);
      const acceptsHtml = req.headers.accept?.includes("text/html") || req.headers.accept?.includes("*/*");

      if (!isApi && !isViteInternal && !isAsset && acceptsHtml) {
        try {
          const indexPath = path.join(process.cwd(), "index.html");
          if (fs.existsSync(indexPath)) {
            let rawHtml = fs.readFileSync(indexPath, "utf-8");
            rawHtml = await vite.transformIndexHtml(req.originalUrl || req.url, rawHtml);
            const { html: rendered, statusCode } = renderHtmlWithSeo(rawHtml, req.path, getNewsStore(), getGlobalRatesStore());
            res.setHeader("Content-Type", "text/html; charset=utf-8");
            res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
            return res.status(statusCode).send(rendered);
          }
        } catch (err) {
          console.error("Dev HTML render error:", err);
        }
      }
      next();
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    const distIndexHtmlPath = path.join(distPath, "index.html");

    app.use(
      express.static(distPath, {
        index: false,
        dotfiles: "allow",
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, "/");
          if (normalized.includes("/assets/") && /\.(js|css)$/i.test(normalized)) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          } else if (/\.(webp|png|jpg|jpeg|svg|ico|woff2)$/i.test(normalized)) {
            res.setHeader("Cache-Control", "public, max-age=604800, stale-while-revalidate=86400");
          }
        },
      })
    );

    app.get("*", (req, res, next) => {
      if (req.path.startsWith("/api") || req.path.match(/\.[a-zA-Z0-9]+$/)) {
        return next();
      }
      try {
        if (fs.existsSync(distIndexHtmlPath)) {
          const rawHtml = fs.readFileSync(distIndexHtmlPath, "utf-8");
          const { html: rendered, statusCode } = renderHtmlWithSeo(rawHtml, req.path, getNewsStore(), getGlobalRatesStore());
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
          return res.status(statusCode).send(rendered);
        }
      } catch (err) {
        console.error("Prod HTML render error:", err);
      }
      res.sendFile(distIndexHtmlPath);
    });
  }

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GoldMonitor server running on http://0.0.0.0:${PORT} [NODE_ENV=${envConfig.nodeEnv}]`);
  });
}

startServer();
