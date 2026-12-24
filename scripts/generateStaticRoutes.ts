import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { getSEOMetadataByPath } from "../src/services/seoManager";
import { SUPPORTED_COUNTRY_GEO_MAP } from "../src/lib/geoRouter";
import { slugifyTitle } from "../src/lib/cmsStore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");
const DATA_DIR = path.join(ROOT_DIR, "data");

const SITE_ORIGIN = "https://goldmonitor.org";

function escapeAttr(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`[static-routes] Could not parse ${filePath}:`, err);
    return fallback;
  }
}

function extractSitemapPaths(xmlFileName: string): string[] {
  const xmlPath = path.join(PUBLIC_DIR, xmlFileName);
  if (!fs.existsSync(xmlPath)) return [];
  const xml = fs.readFileSync(xmlPath, "utf-8");
  const paths: string[] = [];
  const locRegex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let match: RegExpExecArray | null;
  while ((match = locRegex.exec(xml)) !== null) {
    try {
      const url = new URL(match[1].trim());
      if (url.origin === SITE_ORIGIN || url.hostname.endsWith("goldmonitor.org")) {
        paths.push(url.pathname || "/");
      }
    } catch {
      if (match[1].startsWith("/")) {
        paths.push(match[1]);
      }
    }
  }
  return paths;
}

function normalizeRoutePath(rawPath: string): string {
  const trimmed = (rawPath || "/").trim().split("?")[0].split("#")[0];
  if (!trimmed || trimmed === "/") return "/";
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeading.replace(/\/+/g, "/").replace(/\/+$/, "") || "/";
}

function injectMetaTag(
  html: string,
  regex: RegExp,
  replacementTag: string
): string {
  if (regex.test(html)) {
    return html.replace(regex, replacementTag);
  }
  return html.replace("</head>", `  ${replacementTag}\n</head>`);
}

function renderStaticRouteHtml(
  templateHtml: string,
  routePath: string,
  publishedArticles: any[],
  liveRatesMap: Record<string, any>
): { html: string; isNoIndex: boolean; canonicalUrl: string; title: string } {
  const seo = getSEOMetadataByPath(routePath, publishedArticles, liveRatesMap);
  let modified = templateHtml;

  // Strip any previously injected JSON-LD tags so re-runs stay idempotent
  modified = modified.replace(/\s*<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, "");

  // Title
  modified = injectMetaTag(
    modified,
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeAttr(seo.title)}</title>`
  );

  // Meta description
  modified = injectMetaTag(
    modified,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeAttr(seo.description)}" />`
  );

  // Canonical
  if (seo.isNoIndex) {
    modified = modified.replace(/\s*<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, "");
  } else {
    modified = injectMetaTag(
      modified,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeAttr(seo.canonicalUrl)}" />`
    );
  }

  // Robots
  const robotsVal = seo.isNoIndex
    ? "noindex, nofollow"
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
  modified = injectMetaTag(
    modified,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${robotsVal}" />`
  );

  // OpenGraph
  modified = injectMetaTag(
    modified,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeAttr(seo.title)}" />`
  );
  modified = injectMetaTag(
    modified,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeAttr(seo.description)}" />`
  );
  modified = injectMetaTag(
    modified,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeAttr(seo.canonicalUrl)}" />`
  );
  modified = injectMetaTag(
    modified,
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeAttr(seo.pageType || "website")}" />`
  );
  if (seo.imageUrl) {
    modified = injectMetaTag(
      modified,
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:image" content="${escapeAttr(seo.imageUrl)}" />`
    );
    modified = injectMetaTag(
      modified,
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:image" content="${escapeAttr(seo.imageUrl)}" />`
    );
  }

  // Twitter
  modified = injectMetaTag(
    modified,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeAttr(seo.title)}" />`
  );
  modified = injectMetaTag(
    modified,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeAttr(seo.description)}" />`
  );

  // Geo metadata for country pages
  if (seo.geoRegion) {
    modified = injectMetaTag(
      modified,
      /<meta\s+name="geo\.region"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="geo.region" content="${escapeAttr(seo.geoRegion)}" />`
    );
  }
  if (seo.geoPlacename) {
    modified = injectMetaTag(
      modified,
      /<meta\s+name="geo\.placename"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="geo.placename" content="${escapeAttr(seo.geoPlacename)}" />`
    );
  }
  if (seo.geoPosition) {
    modified = injectMetaTag(
      modified,
      /<meta\s+name="geo\.position"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="geo.position" content="${escapeAttr(seo.geoPosition)}" />`
    );
  }

  // JSON-LD structured data (escape '<' as \u003c to prevent script breakout)
  if (!seo.isNoIndex && Array.isArray(seo.jsonLdSchemas) && seo.jsonLdSchemas.length > 0) {
    const jsonLdMarkup = seo.jsonLdSchemas
      .map(
        (schema) =>
          `  <script type="application/ld+json" data-seo="jsonld">\n${JSON.stringify(
            schema,
            null,
            2
          ).replace(/</g, "\\u003c")}\n  </script>`
      )
      .join("\n");
    modified = modified.replace("</head>", `${jsonLdMarkup}\n</head>`);
  }

  return {
    html: modified,
    isNoIndex: Boolean(seo.isNoIndex),
    canonicalUrl: seo.canonicalUrl,
    title: seo.title,
  };
}

function safeWriteFile(targetPath: string, content: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(path.resolve(DIST_DIR) + path.sep) && resolved !== path.join(DIST_DIR, "index.html")) {
    throw new Error(`Refusing to write outside dist directory: ${resolved}`);
  }
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  fs.writeFileSync(resolved, content, "utf-8");
}

function main() {
  const templatePath = path.join(DIST_DIR, "index.html");
  if (!fs.existsSync(templatePath)) {
    throw new Error("dist/index.html not found. Run `vite build` before generating static routes.");
  }

  const templateHtml = fs.readFileSync(templatePath, "utf-8");
  const allArticles = readJsonFile<any[]>(path.join(DATA_DIR, "news_articles.json"), []);
  const publishedArticles = allArticles.filter(
    (a) => a && (!a.status || a.status === "published")
  );
  const liveRatesMap = readJsonFile<Record<string, any>>(
    path.join(DATA_DIR, "global_rates_ledger.json"),
    {}
  );

  // Gather every unique route to pre-render
  const routeSet = new Set<string>();
  const addRoute = (p: string) => {
    const normalized = normalizeRoutePath(p);
    // Skip invalid or traversal-like paths
    if (!normalized || normalized.includes("..") || normalized.includes("\\")) return;
    if (normalized === "/index.html") {
      routeSet.add("/");
      return;
    }
    routeSet.add(normalized);
  };

  // 1. All sitemap URLs
  for (const p of extractSitemapPaths("page-sitemap.xml")) addRoute(p);
  for (const p of extractSitemapPaths("country-sitemap.xml")) addRoute(p);
  for (const p of extractSitemapPaths("news-sitemap.xml")) addRoute(p);

  // 2. All supported countries from geoRouter
  for (const country of Object.values(SUPPORTED_COUNTRY_GEO_MAP)) {
    addRoute(country.path);
  }

  // 3. All published news articles
  for (const article of publishedArticles) {
    const slug =
      article.seo?.slug ||
      article.slug ||
      slugifyTitle(article.title || "") ||
      article.id;
    if (slug && typeof slug === "string") {
      addRoute(`/news/${encodeURIComponent(slug.trim()).replace(/%2F/gi, "/")}`);
    }
  }

  // 4. Core public routes & common aliases
  const staticRoutes = [
    "/",
    "/gold-prices",
    "/countries",
    "/calculator",
    "/gold-calculator",
    "/gold-price-history",
    "/news",
    "/gold-news",
    "/about",
    "/contact-us",
    "/contact",
    "/privacy",
    "/terms-and-conditions",
    "/terms",
    "/uk-gold-price",
    "/bangladesh",
    "/india",
    "/us",
    // Admin SPA routes (served as HTTP 200 with noindex, nofollow)
    "/login",
    "/dashboard",
    "/analytics",
    "/mobile",
    "/automation",
    "/price-manager",
    "/manual-price",
  ];
  for (const r of staticRoutes) addRoute(r);

  let generatedCount = 0;
  let skippedMissingNews = 0;

  for (const routePath of Array.from(routeSet).sort()) {
    const rendered = renderStaticRouteHtml(
      templateHtml,
      routePath,
      publishedArticles,
      liveRatesMap
    );

    // Don't generate static 200 files for missing news articles (let them 404 properly)
    const isAdminRoute = [
      "/login",
      "/dashboard",
      "/analytics",
      "/mobile",
      "/automation",
      "/price-manager",
      "/manual-price",
    ].includes(routePath);

    if (rendered.isNoIndex && !isAdminRoute) {
      skippedMissingNews += 1;
      continue;
    }

    if (routePath === "/") {
      safeWriteFile(path.join(DIST_DIR, "index.html"), rendered.html);
      generatedCount += 1;
      continue;
    }

    const relPath = routePath.replace(/^\/+/, "");
    const dirIndexPath = path.join(DIST_DIR, relPath, "index.html");
    const directHtmlPath = path.join(DIST_DIR, `${relPath}.html`);

    // On GitHub Pages, if a directory `<route>/` exists, GitHub Pages checks it
    // FIRST and sends a 301 redirect from `/<route>` -> `/<route>/` (ignoring `<route>.html`).
    // To avoid 301 "Page with redirect" errors in Google Search Console:
    //  - Trailing-slash canonicals (e.g. /about/, /gold-price-history/) -> ONLY `<route>/index.html`
    //  - Non-trailing-slash canonicals (all countries, /news/<slug>, /calculator, etc.) -> ONLY `<route>.html`
    //  - Parent folder `/news` (since `dist/news/<slug>.html` creates `dist/news/`) -> keep index.html so `/news/` never 404s
    const canonicalEndsWithSlash = rendered.canonicalUrl === `${SITE_ORIGIN}${routePath}/`;
    if (canonicalEndsWithSlash) {
      safeWriteFile(dirIndexPath, rendered.html);
    } else if (routePath === "/news") {
      safeWriteFile(dirIndexPath, rendered.html);
      safeWriteFile(directHtmlPath, rendered.html);
    } else {
      safeWriteFile(directHtmlPath, rendered.html);
    }
    generatedCount += 1;
  }

  console.log(
    `[static-routes] Generated ${generatedCount} static SEO routes in dist/ (skipped ${skippedMissingNews} noindex/missing).`
  );
}

main();
