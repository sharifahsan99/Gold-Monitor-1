import { initialCountries } from "../data";
import { getStoredArticles, CMSArticle } from "../lib/cmsStore";
import { SUPPORTED_COUNTRY_GEO_MAP } from "../lib/geoRouter";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";

const DOMAIN = "https://goldmonitor.org";

/**
 * Helper to escape special XML characters
 */
function escapeXml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Formats a date into ISO format (YYYY-MM-DD)
 */
function formatDateISO(dateStr?: string): string {
  if (!dateStr) return new Date().toISOString().split("T")[0];
  try {
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split("T")[0];
    }
  } catch (e) {
    // Ignore invalid dates and fallback
  }
  return new Date().toISOString().split("T")[0];
}

/**
 * Maps country data to its single canonical URL slug
 */
export function getCountryCanonicalPath(code: string, name: string): string {
  const cCode = (code || "").toUpperCase();
  if (SUPPORTED_COUNTRY_GEO_MAP[cCode]) {
    return SUPPORTED_COUNTRY_GEO_MAP[cCode].path;
  }
  if (COUNTRY_SEO_CONFIGS[cCode]) {
    return COUNTRY_SEO_CONFIGS[cCode].canonicalUrl.replace("https://goldmonitor.org", "");
  }
  const formattedName = (name || code || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
  return `/${formattedName}-gold-price`;
}

/**
 * 1. Sitemap Index (/sitemap.xml)
 */
export function generateSitemapIndex(): string {
  const today = formatDateISO();
  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap>
    <loc>${DOMAIN}/page-sitemap.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${DOMAIN}/country-sitemap.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${DOMAIN}/news-sitemap.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
  <sitemap>
    <loc>${DOMAIN}/image-sitemap.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>
</sitemapindex>`.trim();
}

/**
 * 2. Page Sitemap (/page-sitemap.xml)
 */
export function generatePageSitemap(): string {
  const today = formatDateISO();

  const pages = [
    { loc: "/", priority: "1.0", changefreq: "daily" },
    { loc: "/calculator", priority: "0.90", changefreq: "weekly" },
    { loc: "/gold-price-history/", priority: "0.90", changefreq: "daily" },
    { loc: "/news", priority: "0.90", changefreq: "daily" },
    { loc: "/countries", priority: "0.85", changefreq: "daily" },
    { loc: "/about/", priority: "0.50", changefreq: "monthly" },
    { loc: "/contact-us", priority: "0.50", changefreq: "monthly" },
    { loc: "/privacy", priority: "0.20", changefreq: "yearly" },
    { loc: "/terms-and-conditions", priority: "0.20", changefreq: "yearly" },
  ];

  const xmlUrls = pages
    .map(
      (p) => `  <url>
    <loc>${DOMAIN}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${xmlUrls}
</urlset>`.trim();
}

/**
 * 3. Country Sitemap (/country-sitemap.xml)
 */
export function generateCountrySitemap(): string {
  const today = formatDateISO();
  const seenUrls = new Set<string>();
  const xmlUrls: string[] = [];

  const allCountriesList: { code: string; name: string }[] = [];

  initialCountries.forEach((c) => allCountriesList.push({ code: c.code, name: c.name }));

  Object.values(SUPPORTED_COUNTRY_GEO_MAP).forEach((c) => {
    allCountriesList.push({ code: c.code, name: c.name });
  });

  Object.values(COUNTRY_SEO_CONFIGS).forEach((c) => {
    allCountriesList.push({ code: c.code, name: c.name });
  });

  for (const country of allCountriesList) {
    const canonicalPath = getCountryCanonicalPath(country.code, country.name);
    const fullUrl = `${DOMAIN}${canonicalPath}`;

    // Ensure strictly no duplicates
    if (seenUrls.has(fullUrl)) continue;
    seenUrls.add(fullUrl);

    xmlUrls.push(`  <url>
    <loc>${fullUrl}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.85</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
        xsi:schemaLocation="http://www.sitemaps.org/schemas/sitemap/0.9 http://www.sitemaps.org/schemas/sitemap/0.9/sitemap.xsd">
${xmlUrls.join("\n")}
</urlset>`.trim();
}

/**
 * 4. News Sitemap (/news-sitemap.xml)
 */
export function generateNewsSitemap(serverArticles?: any[]): string {
  let articles: any[] = serverArticles && serverArticles.length > 0 ? serverArticles : [];

  if (!articles || articles.length === 0) {
    try {
      articles = getStoredArticles();
    } catch {
      articles = [];
    }
  }

  // Filter published indexable articles only and sort newest first
  const published = (articles || [])
    .filter((a) => a && (!a.status || a.status === "published") && a.seo?.indexContent !== false)
    .sort((a, b) => {
      const tA = new Date(a.updatedAt || a.date || 0).getTime() || 0;
      const tB = new Date(b.updatedAt || b.date || 0).getTime() || 0;
      return tB - tA;
    });

  // Deduplicate by canonical slug
  const seenSlugs = new Set<string>();
  const xmlUrls: string[] = [];

  for (const art of published) {
    const rawSlug = art.seo?.slug || art.slug || art.title || art.id || "article";
    const slug = rawSlug
      .toString()
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const lastmod = formatDateISO(art.updatedAt || art.date || art.publishedAt);

    xmlUrls.push(`  <url>
    <loc>${DOMAIN}/news/${escapeXml(slug)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.80</priority>
  </url>`);
  }

  // Fallback to news catalog URL if no individual articles are present so <urlset> is never empty
  if (xmlUrls.length === 0) {
    xmlUrls.push(`  <url>
    <loc>${DOMAIN}/news</loc>
    <lastmod>${formatDateISO()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.90</priority>
  </url>`);
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlUrls.join("\n")}
</urlset>`.trim();
}

/**
 * 5. Image Sitemap (/image-sitemap.xml)
 */
export function generateImageSitemap(): string {
  const today = formatDateISO();

  const imagesData = [
    {
      pageUrl: `${DOMAIN}/`,
      images: [
        {
          loc: `${DOMAIN}/gold-monitor-logo.jpg`,
          title: "GoldMonitor Official Logo",
          caption: "GoldMonitor - Real-Time Global Gold Prices & Precious Metals Intelligence Platform",
        },
      ],
    },
    {
      pageUrl: `${DOMAIN}/bangladesh-gold-price`,
      images: [
        {
          loc: "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=1200",
          title: "Bangladesh 22K Gold Price Chart",
          caption: "Real-time BAJUS gold rates in Dhaka Bangladesh",
        },
      ],
    },
    {
      pageUrl: `${DOMAIN}/india-gold-price`,
      images: [
        {
          loc: "https://images.unsplash.com/photo-1589758438368-0ad531db3366?auto=format&fit=crop&q=80&w=1200",
          title: "India 22K 24K Bullion Rates",
          caption: "Indian gold market rates per 10 grams and tola",
        },
      ],
    },
    {
      pageUrl: `${DOMAIN}/calculator`,
      images: [
        {
          loc: "https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&q=80&w=1200",
          title: "Gold Weight and Value Calculator",
          caption: "Calculate gold purity value by gram, tola, vori, and ounce",
        },
      ],
    },
    {
      pageUrl: `${DOMAIN}/news/gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-prospective`,
      images: [
        {
          loc: `${DOMAIN}/assets/news/gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-p-88e34d8e.webp`,
          title: "Gold Stays Around $3,700",
          caption: "Gold Stays Around $3,700 as a Firm US Dollar Curbs Advantage Prospective",
        },
      ],
    },
    {
      pageUrl: `${DOMAIN}/news/gold-price-forecast-xau-usd-nears-4200`,
      images: [
        {
          loc: `${DOMAIN}/assets/news/gold-price-forecast-xau-usd-nears-4200.webp`,
          title: "Gold price forecast usa",
          caption: "Gold Rebounds Toward $4,200 as Falling US Yields Weigh on the Dollar",
        },
      ],
    },
    {
      pageUrl: `${DOMAIN}/news/bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori`,
      images: [
        {
          loc: `${DOMAIN}/assets/news/bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori.webp`,
          title: "raises gold price in bangladesh",
          caption: "Bangladesh Raises Gold Prices Again: 22K Gold Jumps to Tk 9,856 per bhori",
        },
      ],
    },
  ];

  const xmlUrls = imagesData
    .map((item) => {
      const imgs = item.images
        .map(
          (img) => `    <image:image>
      <image:loc>${escapeXml(img.loc)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.caption)}</image:caption>
    </image:image>`
        )
        .join("\n");

      return `  <url>
    <loc>${item.pageUrl}</loc>
    <lastmod>${today}</lastmod>
${imgs}
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${xmlUrls}
</urlset>`.trim();
}

/**
 * 6. Robots.txt
 */
export function generateRobotsTxt(): string {
  return `# GoldMonitor.org Production Robots.txt

User-agent: *
Allow: /

# Allow static assets and media for full page rendering
Allow: /assets/
Allow: /*.js$
Allow: /*.css$
Allow: /*.png$
Allow: /*.jpg$
Allow: /*.jpeg$
Allow: /*.svg$
Allow: /*.webp$
Allow: /*.ico$

# Exclude Administrative, Dynamic Query, and Temporary Routes
Disallow: /admin/
Disallow: /login
Disallow: /dashboard
Disallow: /analytics
Disallow: /automation
Disallow: /price_manager
Disallow: /price-manager
Disallow: /manual_price
Disallow: /manual-price
Disallow: /api/
Disallow: /private/
Disallow: /draft/
Disallow: /temp/
Disallow: /*?*

# XML Sitemaps
Sitemap: ${DOMAIN}/sitemap.xml
`.trim();
}
