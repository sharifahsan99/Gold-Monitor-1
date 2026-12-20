import DOMPurify from "dompurify";
import { adminFetch, getAdminToken, isFirebaseAdminAuthenticated } from "./adminAuth";
import { deleteNewsArticleFromFirestore, subscribePublishedNewsFromFirestore } from "./firestoreSync";
import { applyExternalPublishedNews, getStoredArticles, saveStoredArticles, subscribeCmsUpdates, CMSArticle, slugifyTitle } from "./cmsStore";

export interface NewsArticleItem {
  id: string;
  title: string;
  excerpt: string;
  content?: string;
  category: string;
  region?: string;
  targetCountry?: string;
  targetCountries?: string[];
  author: string;
  date: string;
  readTime: string;
  imageUrl: string;
  slug?: string;
  imageTitle?: string;
  imageCaption?: string;
  imageAlt?: string;
  imageDescription?: string;
  views?: string | number;
  badge?: string;
  status?: string;
}

const STORAGE_KEY = "goldmonitor_news_articles";
const LISTENERS: Array<(articles: NewsArticleItem[]) => void> = [];

// Auto-subscribe newsStore to cmsStore changes so published articles update instantly across app
if (typeof window !== "undefined") {
  subscribeCmsUpdates(() => {
    notifyNewsListeners(getLocalNewsArticles());
  });
}

export function getLocalNewsArticles(): NewsArticleItem[] {
  const cmsArticles = getStoredArticles();
  // STRICT SECURITY & PRIVACY RULE: Only published articles are shown on the live public website
  const published = cmsArticles.filter((a) => a && a.status === "published");
  
  return published.map((a) => ({
    id: a.id,
    title: a.title,
    excerpt: a.excerpt,
    content: a.content,
    category: a.category,
    region: a.targetCountries && a.targetCountries.length > 0 ? a.targetCountries[0] : "GLOBAL",
    targetCountry: a.targetCountries && a.targetCountries.length > 0 ? a.targetCountries[0] : "GLOBAL",
    targetCountries: a.targetCountries && a.targetCountries.length > 0 ? a.targetCountries : ["GLOBAL"],
    author: a.author,
    date: a.date,
    readTime: a.readTime,
    imageUrl: a.imageUrl,
    imageAlt: a.imageAlt,
    imageCaption: a.imageCaption,
    views: a.views,
    badge: a.badge,
    status: a.status,
    slug: a.seo?.slug || a.slug || slugifyTitle(a.title) || a.id
  }));
}

export function getNewsArticlesForCountry(countryCode: string, countryName?: string): NewsArticleItem[] {
  const all = getLocalNewsArticles();
  const code = (countryCode || "").toUpperCase();
  const name = (countryName || "").toUpperCase();
  return all.filter((item) => {
    const targetCodes = (item.targetCountries || (item.targetCountry ? [item.targetCountry] : [])).map((c) => (c || "").toUpperCase());
    const region = (item.region || "").toUpperCase();
    return (
      targetCodes.includes(code) ||
      (name && targetCodes.includes(name)) ||
      region === code ||
      (name && region === name)
    );
  });
}

export function saveLocalNewsArticles(articles: NewsArticleItem[]) {
  notifyNewsListeners(articles);
}

export function notifyNewsListeners(articles: NewsArticleItem[]) {
  LISTENERS.forEach((cb) => cb(articles));
}

export function subscribeNewsUpdates(cb: (articles: NewsArticleItem[]) => void): () => void {
  LISTENERS.push(cb);
  return () => {
    const idx = LISTENERS.indexOf(cb);
    if (idx !== -1) LISTENERS.splice(idx, 1);
  };
}

export function startLiveNewsRealtimeSync(): () => void {
  if (typeof window === "undefined") return () => {};
  return subscribePublishedNewsFromFirestore((articles) => {
    applyExternalPublishedNews(articles as CMSArticle[]);
    notifyNewsListeners(getLocalNewsArticles());
  });
}

export async function fetchNewsArticlesFromApi(): Promise<NewsArticleItem[]> {
  const localArticles = getLocalNewsArticles();
  try {
    const res = await fetch("/api/news");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const publishedServer: NewsArticleItem[] = data
          .filter((item) => item && (!item.status || item.status === "published"))
          .map((item) => ({
            ...item,
            region: item.region || (item.targetCountries && item.targetCountries[0]) || "GLOBAL",
            targetCountry: item.targetCountry || (item.targetCountries && item.targetCountries[0]) || "GLOBAL",
            targetCountries: item.targetCountries && item.targetCountries.length > 0 ? item.targetCountries : ["GLOBAL"],
            slug: item.seo?.slug || item.slug || slugifyTitle(item.title) || item.id,
            status: "published",
          }));

        // Server disk ledger is authoritative for published articles; append any unsynced local published articles
        const seenIds = new Set(publishedServer.map((a) => a.id));
        const seenSlugs = new Set(publishedServer.map((a) => (a.slug || "").toLowerCase()).filter(Boolean));
        const merged = [...publishedServer];

        for (const localItem of localArticles) {
          const localSlug = (localItem.slug || "").toLowerCase();
          if (!seenIds.has(localItem.id) && (!localSlug || !seenSlugs.has(localSlug))) {
            merged.push(localItem);
          }
        }
        return merged;
      }
    }
  } catch (err) {
    console.warn("API news fetch offline, fallback to local:", err);
  }
  return localArticles;
}

export async function createNewsArticle(article: Partial<NewsArticleItem>): Promise<NewsArticleItem> {
  const newId = `art-${Date.now()}`;
  const title = article.title || "Untitled News";
  const rawSlugCandidate = article.slug && article.slug.trim() && article.slug.trim() !== "post-name" ? article.slug : title;
  const slug = slugifyTitle(rawSlugCandidate) || newId;
  const targetCountries = article.targetCountries || [article.targetCountry || article.region || "GLOBAL"];
  const formattedDate = article.date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const nowIso = new Date().toISOString();

  const cmsItem: CMSArticle = {
    id: newId,
    title,
    excerpt: article.excerpt || title,
    content: article.content || article.excerpt || title,
    category: article.category || "Market Analysis",
    targetCountries,
    author: article.author || "Shariful Islam",
    authorRole: "super_admin",
    date: formattedDate,
    status: "published",
    readTime: article.readTime || "3 min read",
    imageUrl: article.imageUrl || "https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=1200",
    imageAlt: article.imageAlt || title,
    imageCaption: article.imageCaption || "",
    imageTitle: article.imageTitle || "",
    imageDescription: article.imageDescription || "",
    views: 1,
    badge: article.badge,
    seo: {
      seoTitle: title,
      metaDescription: article.excerpt || title,
      slug,
      canonicalUrl: `https://goldmonitor.org/news/${slug}`,
      indexContent: true
    },
    revisions: [],
    updatedAt: nowIso
  };

  const current = getStoredArticles();
  await saveStoredArticles([cmsItem, ...current]);

  const saved = getStoredArticles().find((a) => a.id === cmsItem.id) || cmsItem;
  return {
    id: saved.id,
    title: saved.title,
    excerpt: saved.excerpt,
    content: saved.content,
    category: saved.category,
    region: targetCountries[0] || "GLOBAL",
    targetCountry: targetCountries[0] || "GLOBAL",
    targetCountries,
    author: saved.author,
    date: saved.date,
    readTime: saved.readTime,
    imageUrl: saved.imageUrl,
    imageAlt: saved.imageAlt,
    imageCaption: saved.imageCaption,
    views: saved.views,
    badge: saved.badge,
    slug: saved.seo?.slug || slug,
    status: "published"
  };
}

export async function updateNewsArticle(id: string, updates: Partial<NewsArticleItem>): Promise<void> {
  const current = getStoredArticles();
  const existingIdx = current.findIndex((a) => a.id === id || a.seo?.slug === id);

  if (existingIdx !== -1) {
    const existing = current[existingIdx];
    const updatedTitle = updates.title || existing.title;
    const updatedSlug = slugifyTitle(updates.slug || existing.seo?.slug || updatedTitle) || existing.id;

    const updated: CMSArticle = {
      ...existing,
      title: updatedTitle,
      excerpt: updates.excerpt || existing.excerpt,
      content: updates.content || existing.content,
      category: updates.category || existing.category,
      targetCountries: updates.targetCountries || (updates.targetCountry ? [updates.targetCountry] : existing.targetCountries),
      author: updates.author || existing.author,
      imageUrl: updates.imageUrl || existing.imageUrl,
      imageAlt: updates.imageAlt !== undefined ? updates.imageAlt : existing.imageAlt,
      imageCaption: updates.imageCaption !== undefined ? updates.imageCaption : existing.imageCaption,
      imageTitle: updates.imageTitle !== undefined ? updates.imageTitle : existing.imageTitle,
      imageDescription: updates.imageDescription !== undefined ? updates.imageDescription : existing.imageDescription,
      status: existing.status === "trash" ? "trash" : "published",
      updatedAt: new Date().toISOString(),
      seo: {
        ...existing.seo,
        seoTitle: updatedTitle,
        metaDescription: updates.excerpt || existing.seo?.metaDescription || existing.excerpt,
        slug: updatedSlug,
        canonicalUrl: `https://goldmonitor.org/news/${updatedSlug}`,
        indexContent: existing.seo?.indexContent !== false,
      }
    };

    current[existingIdx] = updated;
    await saveStoredArticles([...current]);
  }
}

export async function deleteNewsArticle(id: string): Promise<void> {
  const current = getStoredArticles();
  const filtered = current.filter((a) => a.id !== id && a.seo?.slug !== id);
  await saveStoredArticles(filtered);

  if (isFirebaseAdminAuthenticated()) {
    try {
      await deleteNewsArticleFromFirestore(id);
    } catch (err) {
      console.warn("Failed to delete article on Firestore:", err);
    }
  }

  if (getAdminToken()) {
    try {
      await adminFetch(`/api/news/${id}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.warn("Failed to delete article on server:", err);
    }
  }
}

let purifyHookConfigured = false;
function ensurePurifyHook(): void {
  if (purifyHookConfigured || typeof window === "undefined") return;
  purifyHookConfigured = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node.tagName === "A") {
      const href = (node.getAttribute("href") || "").trim();
      const isSafe =
        (href.startsWith("/") && !href.startsWith("//")) ||
        /^https?:\/\//i.test(href) ||
        href.startsWith("#");
      if (!isSafe) {
        node.setAttribute("href", "#");
      }
      if (node.getAttribute("target") === "_blank") {
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (node.tagName === "IMG") {
      const src = (node.getAttribute("src") || "").trim();
      const isSafeImg =
        (src.startsWith("/") && !src.startsWith("//")) ||
        /^https?:\/\//i.test(src) ||
        /^data:image\/(webp|png|jpeg|jpg|gif);base64,/i.test(src);
      if (!isSafeImg) {
        node.removeAttribute("src");
      }
    }
  });
}

export function cleanArticleHtml(html: string): string {
  if (!html) return "";
  const preCleaned = html
    .replace(/style\s*=\s*["'][^"']*["']/gi, (match) => {
      let cleaned = match
        .replace(/background-color\s*:\s*[^;"]+;?/gi, "")
        .replace(/background\s*:\s*[^;"]+;?/gi, "")
        .replace(/color\s*:\s*[^;"]+;?/gi, "")
        .replace(/margin\s*:\s*[^;"]+;?/gi, "")
        .replace(/margin-(top|bottom)\s*:\s*[^;"]+;?/gi, "")
        .replace(/line-height\s*:\s*[^;"]+;?/gi, "");
      if (/style\s*=\s*["']\s*["']/i.test(cleaned)) {
        return "";
      }
      return cleaned;
    })
    .replace(/<mark[^>]*>/gi, "<span>")
    .replace(/<\/mark>/gi, "</span>")
    .replace(/<font[^>]*>/gi, "<span>")
    .replace(/<\/font>/gi, "</span>")
    .replace(/<p[^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, "")
    .replace(/(<br\s*\/?>\s*){2,}/gi, "<br/>")
    .replace(/<h[1-6][^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/h[1-6]>/gi, "")
    .replace(/<div[^>]*>(\s|&nbsp;|<br\s*\/?>)*<\/div>/gi, "");

  if (typeof window === "undefined") {
    return preCleaned;
  }

  ensurePurifyHook();
  return DOMPurify.sanitize(preCleaned, {
    ALLOWED_TAGS: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "br", "hr", "div", "span",
      "strong", "b", "em", "i", "u", "s", "sub", "sup",
      "blockquote", "pre", "code",
      "ul", "ol", "li",
      "a", "img", "figure", "figcaption",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    ],
    ALLOWED_ATTR: [
      "href", "title", "target", "rel", "class", "style",
      "src", "alt", "width", "height", "colspan", "rowspan", "scope",
    ],
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "svg", "form"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "onfocus"],
  });
}

