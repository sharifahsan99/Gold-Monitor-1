import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from "./firebase";

const SITE_STATE_COLLECTION = "siteState";
const LIVE_RATES_DOC = "liveRates";
const COUNTRY_HISTORY_DOC = "countryHistory";
const NEWS_COLLECTION = "news";

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SLUG_REGEX = /^[a-z0-9-]+$/;

const adminCheckCache = new Map<string, boolean>();
const lastSyncedArticleFingerprints = new Map<string, string>();

function sanitizeId(raw: string, fallbackPrefix = "art"): string {
  const cleaned = String(raw || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 128);
  if (cleaned && ID_REGEX.test(cleaned)) return cleaned;
  return `${fallbackPrefix}-${Date.now()}`;
}

function sanitizeSlug(raw: string, fallbackId: string): string {
  const cleaned = String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 180);
  if (cleaned && SLUG_REGEX.test(cleaned)) return cleaned;
  return sanitizeId(fallbackId, "news").toLowerCase().replace(/_/g, "-");
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val.slice(0, maxLen);
}

function stripUndefinedDeep<T>(input: T): T {
  if (input === null || input === undefined) return input;
  if (typeof input === "number") {
    return (Number.isFinite(input) ? input : 0) as unknown as T;
  }
  if (typeof input !== "object") return input;
  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = stripUndefinedDeep(v);
    }
  }
  return out as T;
}

export function clearAdminCheckCache(): void {
  adminCheckCache.clear();
}

export async function verifyFirebaseUserIsAdmin(user = auth.currentUser): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  const email = (user.email || "").toLowerCase().trim();
  if (email === PRIMARY_ADMIN_EMAIL) return true;

  const cached = adminCheckCache.get(user.uid);
  if (cached !== undefined) return cached;

  try {
    const snap = await getDoc(doc(db, "admins", user.uid));
    const isAdmin = snap.exists() && snap.data()?.role === "admin";
    adminCheckCache.set(user.uid, isAdmin);
    return isAdmin;
  } catch {
    adminCheckCache.set(user.uid, false);
    return false;
  }
}

export async function saveLiveRatesToFirestore(
  ratesMap: Record<string, any>,
  countryHistoryMap?: Record<string, Record<string, number>>
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const isAdmin = await verifyFirebaseUserIsAdmin(user);
  if (!isAdmin) return false;

  const sanitizedRates: Record<string, any> = {};
  const entries = Object.entries(ratesMap || {}).slice(0, 80);
  for (const [code, data] of entries) {
    if (!code || typeof data !== "object" || data === null) continue;
    sanitizedRates[code.toUpperCase().slice(0, 10)] = stripUndefinedDeep(data);
  }

  const ratesPath = `${SITE_STATE_COLLECTION}/${LIVE_RATES_DOC}`;
  try {
    await setDoc(doc(db, SITE_STATE_COLLECTION, LIVE_RATES_DOC), {
      rates: sanitizedRates,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, ratesPath);
  }

  if (countryHistoryMap && typeof countryHistoryMap === "object") {
    const sanitizedHistory: Record<string, Record<string, number>> = {};
    const histEntries = Object.entries(countryHistoryMap).slice(0, 80);
    for (const [code, dateMap] of histEntries) {
      if (!code || typeof dateMap !== "object" || dateMap === null) continue;
      // Keep last 120 daily points per country to keep document compact
      const sortedDates = Object.keys(dateMap).sort().slice(-120);
      const compactDates: Record<string, number> = {};
      for (const d of sortedDates) {
        const val = Number(dateMap[d]);
        if (Number.isFinite(val) && val > 0) {
          compactDates[d] = Number(val.toFixed(2));
        }
      }
      if (Object.keys(compactDates).length > 0) {
        sanitizedHistory[code.toUpperCase().slice(0, 10)] = compactDates;
      }
    }

    const histPath = `${SITE_STATE_COLLECTION}/${COUNTRY_HISTORY_DOC}`;
    try {
      await setDoc(doc(db, SITE_STATE_COLLECTION, COUNTRY_HISTORY_DOC), {
        history: sanitizedHistory,
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, histPath);
    }
  }

  return true;
}

export function subscribeLiveRatesFromFirestore(
  onRates: (rates: Record<string, any>) => void,
  onHistory?: (history: Record<string, Record<string, number>>) => void
): () => void {
  const ratesPath = `${SITE_STATE_COLLECTION}/${LIVE_RATES_DOC}`;
  const unsubRates = onSnapshot(
    doc(db, SITE_STATE_COLLECTION, LIVE_RATES_DOC),
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data && data.rates && typeof data.rates === "object") {
        onRates(data.rates as Record<string, any>);
      }
    },
    (error) => {
      console.warn("Live rates snapshot warning:", error.message || ratesPath);
    }
  );

  let unsubHistory: (() => void) | null = null;
  if (onHistory) {
    const histPath = `${SITE_STATE_COLLECTION}/${COUNTRY_HISTORY_DOC}`;
    unsubHistory = onSnapshot(
      doc(db, SITE_STATE_COLLECTION, COUNTRY_HISTORY_DOC),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data && data.history && typeof data.history === "object") {
          onHistory(data.history as Record<string, Record<string, number>>);
        }
      },
      (error) => {
        console.warn("Country history snapshot warning:", error.message || histPath);
      }
    );
  }

  return () => {
    unsubRates();
    if (unsubHistory) unsubHistory();
  };
}

function buildValidatedNewsPayload(raw: any, authorUid: string, existingCreatedAt?: any) {
  const safeId = sanitizeId(raw?.id || `art-${Date.now()}`);
  const title = clampString(raw?.title || "Gold Market News", 300).trim() || "Gold Market News";
  const excerpt = clampString(raw?.excerpt || title, 1000).trim();
  const content = clampString(raw?.content || excerpt, 200000);
  const category = clampString(raw?.category || "Market Analysis", 100).trim() || "Market Analysis";
  const author = clampString(raw?.author || "GoldMonitor Editorial", 120).trim() || "GoldMonitor Editorial";
  const date = clampString(
    raw?.date || new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    60
  );
  const rawStatus = String(raw?.status || "published").toLowerCase();
  const status =
    rawStatus === "draft" || rawStatus === "scheduled" || rawStatus === "trash"
      ? rawStatus
      : "published";
  const slug = sanitizeSlug(raw?.seo?.slug || raw?.slug || title, safeId);

  const rawImageUrl = typeof raw?.imageUrl === "string" ? raw.imageUrl.trim() : "";
  // Guard against giant base64 blobs exceeding Firestore's 2000-char imageUrl rule limit
  const imageUrl =
    rawImageUrl.length <= 2000 &&
    !rawImageUrl.toLowerCase().startsWith("javascript:") &&
    (!rawImageUrl.toLowerCase().startsWith("data:") || rawImageUrl.length <= 2000)
      ? rawImageUrl
      : "";

  const targetCountriesRaw = Array.isArray(raw?.targetCountries)
    ? raw.targetCountries
    : raw?.targetCountry
    ? [raw.targetCountry]
    : raw?.region
    ? [raw.region]
    : ["GLOBAL"];
  const targetCountries = targetCountriesRaw
    .filter((c: unknown) => typeof c === "string" && c.trim().length > 0)
    .map((c: string) => c.trim().toUpperCase().slice(0, 20))
    .slice(0, 30);

  const seoMap: Record<string, string | boolean> = {
    seoTitle: clampString(raw?.seo?.seoTitle || title, 200),
    metaDescription: clampString(raw?.seo?.metaDescription || excerpt, 400),
    slug,
    canonicalUrl: `https://goldmonitor.org/news/${slug}`,
    indexContent: raw?.seo?.indexContent !== false,
  };
  if (typeof raw?.seo?.focusKeyword === "string" && raw.seo.focusKeyword.trim()) {
    seoMap.focusKeyword = clampString(raw.seo.focusKeyword, 120);
  }

  const viewsNum = Number(raw?.views);
  const payload: Record<string, unknown> = {
    id: safeId,
    title,
    excerpt,
    content,
    category,
    author,
    authorUid,
    date,
    status,
    slug,
    imageUrl,
    targetCountries,
    seo: seoMap,
    views: Number.isFinite(viewsNum) && viewsNum >= 0 ? Math.floor(viewsNum) : 0,
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof raw?.authorRole === "string" && raw.authorRole.trim()) {
    payload.authorRole = clampString(raw.authorRole, 60);
  }
  if (typeof raw?.readTime === "string" && raw.readTime.trim()) {
    payload.readTime = clampString(raw.readTime, 50);
  }
  if (typeof raw?.imageAlt === "string") {
    payload.imageAlt = clampString(raw.imageAlt, 300);
  }
  if (typeof raw?.imageCaption === "string") {
    payload.imageCaption = clampString(raw.imageCaption, 500);
  }
  if (typeof raw?.imageTitle === "string") {
    payload.imageTitle = clampString(raw.imageTitle, 300);
  }
  if (typeof raw?.imageDescription === "string") {
    payload.imageDescription = clampString(raw.imageDescription, 1000);
  }
  if (typeof raw?.badge === "string" && raw.badge.trim()) {
    payload.badge = clampString(raw.badge, 60);
  }

  return { safeId, payload };
}

function getArticleFingerprint(article: any): string {
  return JSON.stringify([
    article?.title || "",
    article?.excerpt || "",
    article?.content || "",
    article?.category || "",
    article?.author || "",
    article?.date || "",
    article?.status || "",
    article?.seo?.slug || article?.slug || "",
    article?.imageUrl || "",
    article?.imageAlt || "",
    article?.imageCaption || "",
    article?.badge || "",
    article?.targetCountries || [],
  ]);
}

export async function saveNewsArticleToFirestore(rawArticle: any): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const isAdmin = await verifyFirebaseUserIsAdmin(user);
  if (!isAdmin) return false;

  const tempId = sanitizeId(rawArticle?.id || `art-${Date.now()}`);
  const docPath = `${NEWS_COLLECTION}/${tempId}`;
  try {
    const ref = doc(db, NEWS_COLLECTION, tempId);
    const snap = await getDoc(ref);
    const existingData = snap.exists() ? snap.data() : null;
    const authorUid = existingData?.authorUid || user.uid;
    const { safeId, payload } = buildValidatedNewsPayload(
      { ...rawArticle, id: tempId },
      authorUid,
      existingData?.createdAt
    );

    if (existingData) {
      // Remove immutable fields handled explicitly from existingData
      const updatePayload = {
        ...payload,
        id: existingData.id,
        authorUid: existingData.authorUid,
        createdAt: existingData.createdAt,
      };
      await setDoc(doc(db, NEWS_COLLECTION, safeId), updatePayload);
    } else {
      await setDoc(doc(db, NEWS_COLLECTION, safeId), payload);
    }
    lastSyncedArticleFingerprints.set(safeId, getArticleFingerprint(rawArticle));
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function syncAllArticlesToFirestore(articles: any[]): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const isAdmin = await verifyFirebaseUserIsAdmin(user);
  if (!isAdmin) return false;

  const list = Array.isArray(articles) ? articles : [];
  for (const art of list) {
    if (!art || !art.id) continue;
    const safeId = sanitizeId(art.id);
    const fp = getArticleFingerprint(art);
    if (lastSyncedArticleFingerprints.get(safeId) === fp) continue;
    await saveNewsArticleToFirestore({ ...art, id: safeId });
  }
  return true;
}

export async function deleteNewsArticleFromFirestore(articleId: string): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  const isAdmin = await verifyFirebaseUserIsAdmin(user);
  if (!isAdmin) return false;

  const safeId = sanitizeId(articleId);
  const docPath = `${NEWS_COLLECTION}/${safeId}`;
  try {
    await deleteDoc(doc(db, NEWS_COLLECTION, safeId));
    lastSyncedArticleFingerprints.delete(safeId);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

function mapFirestoreDocToArticle(data: any): any {
  const createdMs = data?.createdAt?.toMillis?.() ?? Date.now();
  const updatedMs = data?.updatedAt?.toMillis?.() ?? createdMs;
  const targetCountries =
    Array.isArray(data?.targetCountries) && data.targetCountries.length > 0
      ? data.targetCountries
      : ["GLOBAL"];
  return {
    ...data,
    region: targetCountries[0] || "GLOBAL",
    targetCountry: targetCountries[0] || "GLOBAL",
    targetCountries,
    updatedAt: new Date(updatedMs).toISOString(),
    revisions: [],
    seo: {
      seoTitle: data?.seo?.seoTitle || data?.title || "",
      metaDescription: data?.seo?.metaDescription || data?.excerpt || "",
      slug: data?.seo?.slug || data?.slug || data?.id,
      canonicalUrl: data?.seo?.canonicalUrl || `https://goldmonitor.org/news/${data?.slug || data?.id}`,
      focusKeyword: data?.seo?.focusKeyword,
      indexContent: data?.seo?.indexContent !== false,
    },
  };
}

export function subscribePublishedNewsFromFirestore(
  onArticles: (articles: any[]) => void
): () => void {
  const q = query(
    collection(db, NEWS_COLLECTION),
    where("status", "==", "published"),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      if (snap.empty) return;
      const items = snap.docs
        .map((d) => mapFirestoreDocToArticle({ id: d.id, ...d.data() }))
        .sort((a, b) => new Date(b.updatedAt || b.date || 0).getTime() - new Date(a.updatedAt || a.date || 0).getTime());
      onArticles(items);
    },
    (error) => {
      console.warn("Published news snapshot warning:", error.message || NEWS_COLLECTION);
    }
  );
}

export async function fetchAllNewsForAdminFromFirestore(): Promise<any[]> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return [];
  const isAdmin = await verifyFirebaseUserIsAdmin(user);
  if (!isAdmin) return [];

  try {
    const q = query(collection(db, NEWS_COLLECTION), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const mapped = mapFirestoreDocToArticle({ id: d.id, ...d.data() });
      lastSyncedArticleFingerprints.set(d.id, getArticleFingerprint(mapped));
      return mapped;
    });
    return items.sort(
      (a, b) => new Date(b.updatedAt || b.date || 0).getTime() - new Date(a.updatedAt || a.date || 0).getTime()
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, NEWS_COLLECTION);
  }
}
