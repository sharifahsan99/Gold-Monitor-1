import { NewsArticleItem } from "./newsStore";
import { adminFetch, getAdminToken, isFirebaseAdminAuthenticated } from "./adminAuth";
import { fetchAllNewsForAdminFromFirestore, syncAllArticlesToFirestore } from "./firestoreSync";

export type PostStatus = "published" | "draft" | "scheduled" | "trash";
export type UserRole = "super_admin" | "editor" | "author" | "contributor";

export interface SEOData {
  seoTitle: string;
  metaDescription: string;
  slug: string;
  canonicalUrl?: string;
  focusKeyword?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: "summary" | "summary_large_image";
  indexContent: boolean;
}

export interface PostRevision {
  id: string;
  savedAt: string;
  savedBy: string;
  title: string;
  content: string;
  excerpt: string;
  status: PostStatus;
}

export interface CMSArticle extends NewsArticleItem {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  targetCountries: string[]; // e.g., ["BD", "US", "IN", "GLOBAL"]
  author: string;
  authorRole: UserRole;
  date: string;
  scheduledFor?: string;
  status: PostStatus;
  readTime: string;
  imageUrl: string;
  imageAlt?: string;
  imageCaption?: string;
  imageTitle?: string;
  imageDescription?: string;
  views: number;
  badge?: string;
  seo: SEOData;
  revisions: PostRevision[];
  updatedAt: string;
}

export interface MediaItem {
  id: string;
  url: string;
  webpUrl?: string;
  fileName: string;
  fileSize: string;
  mimeType: string;
  uploadedAt: string;
  title: string;
  altText: string;
  caption: string;
  description: string;
  dimensions?: string;
  isWebpConverted: boolean;
}

const ARTICLES_STORAGE_KEY = "goldmonitor_cms_articles_v4";
const MEDIA_STORAGE_KEY = "goldmonitor_cms_media_v3";
const LEGACY_KEYS_TO_PURGE = [
  "goldmonitor_cms_articles_v3",
  "goldmonitor_cms_media_v2",
  "goldmonitor_news_articles",
];
const LISTENERS: Array<() => void> = [];

// In-memory runtime cache for fast synchronous rendering
let cachedArticles: CMSArticle[] | null = null;
let cachedMediaLibrary: MediaItem[] | null = null;

// IndexedDB Persistent Engine (Bypasses 5MB localStorage limit)
const DB_NAME = "GoldMonitorCMS_DB_v2";
const DB_VERSION = 1;

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("cms_store")) {
          db.createObjectStore("cms_store");
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("cms_store", "readonly");
      const store = tx.objectStore("cms_store");
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, value: any): Promise<boolean> {
  const db = await openIdb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("cms_store", "readwrite");
      const store = tx.objectStore("cms_store");
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction("cms_store", "readwrite");
      const store = tx.objectStore("cms_store");
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function purgeCmsStorageCache(): void {
  cachedArticles = null;
  cachedMediaLibrary = null;
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(ARTICLES_STORAGE_KEY);
    localStorage.removeItem(MEDIA_STORAGE_KEY);
    LEGACY_KEYS_TO_PURGE.forEach((legacyKey) => {
      localStorage.removeItem(legacyKey);
      idbDelete(legacyKey).catch(() => {});
    });
  } catch {
    // ignore storage access issues
  }
  idbDelete(ARTICLES_STORAGE_KEY).catch(() => {});
  idbDelete(MEDIA_STORAGE_KEY).catch(() => {});
  notifyCmsListeners();
}

// Background sync from IndexedDB to memory cache & purge bloated legacy keys
if (typeof window !== "undefined") {
  setTimeout(async () => {
    try {
      // Clear bloated legacy localStorage & IndexedDB entries from pre-upgrade versions
      try {
        LEGACY_KEYS_TO_PURGE.forEach((legacyKey) => {
          localStorage.removeItem(legacyKey);
          idbDelete(legacyKey).catch(() => {});
        });
        if (localStorage.getItem("goldmonitor_cache_purge_ver") !== "2026-12-v5-backup-restore") {
          return;
        }
      } catch {
        // ignore storage access issues
      }

      const [idbArticles, idbMedia] = await Promise.all([
        idbGet<CMSArticle[]>(ARTICLES_STORAGE_KEY),
        idbGet<MediaItem[]>(MEDIA_STORAGE_KEY),
      ]);

      let updated = false;
      if (idbArticles && Array.isArray(idbArticles)) {
        cachedArticles = idbArticles;
        updated = true;
      }
      if (idbMedia && Array.isArray(idbMedia) && idbMedia.length > 0) {
        cachedMediaLibrary = idbMedia;
        updated = true;
      }

      if (updated) {
        notifyCmsListeners();
      }
    } catch (e) {
      console.warn("IndexedDB sync warning:", e);
    }
  }, 50);
}

const INITIAL_MEDIA_LIBRARY: MediaItem[] = [
  {
    id: "media-live-4",
    url: "/assets/news/gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-p-88e34d8e.webp",
    webpUrl: "/assets/news/gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-p-88e34d8e.webp",
    fileName: "gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-p-88e34d8e.webp",
    fileSize: "74 KB",
    mimeType: "image/webp",
    uploadedAt: "Dec 12, 2026",
    title: "Gold Stays Around $3,700",
    altText: "Gold Stays Around $3,700",
    caption: "Gold holds above $3,700 support amid firm US dollar",
    description: "Featured WebP cover graphic for Gold Stays Around $3,700 market analysis.",
    dimensions: "1200 x 675",
    isWebpConverted: true
  },
  {
    id: "media-live-1",
    url: "/assets/news/gold-price-forecast-xau-usd-nears-4200.webp",
    webpUrl: "/assets/news/gold-price-forecast-xau-usd-nears-4200.webp",
    fileName: "gold-price-forecast-xau-usd-nears-4200.webp",
    fileSize: "62 KB",
    mimeType: "image/webp",
    uploadedAt: "Oct 11, 2026",
    title: "Gold price forecast usa",
    altText: "Gold price forecast usa",
    caption: "Gold (XAU/USD) rebounds toward $4,200 as US Treasury yields dip",
    description: "Featured WebP cover graphic for US and Global Gold price forecast analysis.",
    dimensions: "1200 x 675",
    isWebpConverted: true
  },
  {
    id: "media-live-2",
    url: "/assets/news/bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori.webp",
    webpUrl: "/assets/news/bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori.webp",
    fileName: "bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori.webp",
    fileSize: "84 KB",
    mimeType: "image/webp",
    uploadedAt: "Aug 12, 2026",
    title: "raises gold price in bangladesh",
    altText: "raises gold price in bangladesh",
    caption: "BAJUS 22K gold price hike in Bangladesh",
    description: "Featured WebP cover image for Bangladesh BAJUS gold and silver revision news.",
    dimensions: "1200 x 675",
    isWebpConverted: true
  },
  {
    id: "media-live-3",
    url: "/assets/news/bangladesh-gold-price-analysis-table.webp",
    webpUrl: "/assets/news/bangladesh-gold-price-analysis-table.webp",
    fileName: "bangladesh-gold-price-analysis-table.webp",
    fileSize: "21 KB",
    mimeType: "image/webp",
    uploadedAt: "Aug 12, 2026",
    title: "GOLD PRICE IN BANGLADESH",
    altText: "GOLD PRICE IN BANGLADESH gold price analysis",
    caption: "BAJUS updated gold prices per bhori breakdown",
    description: "Inline analysis graphic for BAJUS 22K, 21K, 18K and traditional gold pricing.",
    dimensions: "800 x 450",
    isWebpConverted: true
  }
];

const INITIAL_ARTICLES: CMSArticle[] = [
  {
    id: "art-1797057996707",
    title: "Gold Stays Around $3,700 as a Firm US Dollar Curbs Advantage Prospective",
    excerpt: "Gold is finding it tough to recover its upward drive, as a stronger United States dollar and recurring inflation worries maintain pressing the rare-earth elemen",
    content: `<div><span style="font-size: 15.2px;">Gold is finding it tough to recover its upward drive, as a stronger United States dollar and recurring inflation worries maintain pressing the rare-earth elements market. However, bullion has held over the critical $3,700-per-ounce assistance level, giving some intend to financiers expecting signs of a feasible rebound.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Gold was just recently trading at roughly $3,720.40 per ounce and is heading towards an once a week decline of virtually 2%. The steel's ability to remain above $3,700 is especially significant provided the strength of the US Buck Index, which stays above 105 and near to a 21-month high.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;">Gold Shows Durability Despite Rising Market Pressure</span></div><div>Ole Hansen, Head of Product Approach at Saxo Financial institution, believes gold's capability to bring in acquiring passion whenever prices fall below $3,700 shows underlying market toughness.</div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Nonetheless, he warned that financiers must not think the marketplace has actually reached a validated bottom. According to Hansen, gold would certainly need to develop a sustained recuperation over the $3,870--$ 3,880 resistance area before a stronger favorable overview ends up being convincing.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">He also warned that economic markets may stay vulnerable to further turbulence as the last complete trading week of 2026 draws near.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;">&nbsp;A Durable US Dollar Remains To Be Gold's Largest Challenge</span></div><div>Market experts commonly consider the direction of the US buck one of the most crucial elements influencing gold's next step.</div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Fawad Razaqzada, a market expert at FOREX.com, said gold could locate it tough to introduce another major rally unless the dollar's recent enhancing plainly turns around.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Aazar Shirwani, Metals Broker at Britannia Global Markets, likewise highlighted the value of gold preserving its current assistance despite expectations of tighter monetary policy.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">He kept in mind that cost stability around $3,700 does not always imply all offering stress has vanished. Financiers are still checking geopolitical advancements, government debt issues and the wider demand for portfolio diversification.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Shirwani says that the next significant relocate gold could be formed by shifts in US actual interest rates, the dollar's strength, and market expectations regarding Federal Get plan.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;">Technical Indicators Suggest Possible Purchasing Opportunities</span></div><div>Roukaya Ibrahim, Chief Commodities Planner at BCA Study, believes gold's recent upward activity was partly sustained by technological trading energy and seasonal market conditions.</div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">She mentioned that numerous technological indicators recommend the steel had gotten in oversold region, producing opportunities for temporary investors to seek a possible rebound.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Reduced rates have likewise motivated some investors to consider getting gold at a discount rate.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Nevertheless, Ibrahim believes a sustainable market base will certainly be tough to establish up until the United States dollar reaches a peak and starts relocating lower.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Her longer-term overview continues to be careful. BCA Study expects gold can battle to achieve a meaningful recuperation until the 2nd half of 2027, when the Federal Book's present financial tightening cycle is predicted to approach its conclusion.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;">Global Central Banks Might Add A Lot More Pressure</span></div><div>The Federal Book's rate of interest expectation stays a significant problem for gold investors. Its most recent economic forecasts suggest the opportunity of 2 extra price boosts in the coming year.</div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">However, financial plan growths outside the United States could likewise affect precious metals rates.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">The Financial institution of Japan, Bank of England and European Reserve bank are scheduled to announce their latest policy choices next week. All three reserve banks are anticipated to enhance rates of interest by 25 basis points.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Raised rates of interest tend to place better pressure on properties that generate no income, such as gold, because capitalists might see interest-bearing choices as even more attractive.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;">US Economic Data in Emphasis Next Week</span></div><div>Past central bank interactions, market participants will maintain a close eye on honest U.S. financial information for signals concerning rising cost of living, customer investing, and the Federal Reserve's upcoming policy moves.</div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Lukman Otunuga, Elder Supervisor and Market Expert at FXTM, stated future retail sales and commercial production figures could play a vital duty fit expectations for further interest rate increases.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">He likewise advised that gold's temporary technical outlook stays bearish.</span></div><div><span style="font-size: 0.95rem;">According to Otunuga, the metal is presently dealing with considerable resistance below $3,850. A definitive action below $3,700 can subject further downside targets around $3,650 and $3,500.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">On the other hand, if purchasers handle to press costs above $3,850, gold could try to reach its 50-day Simple Moving Average near $3,910.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Important Economic Events to Monitor in the Coming Week</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;"><b>Midweek&nbsp;</b></span></div><div><span style="font-size: 15.2px;">- U.S. retail sales record.</span></div><div><span style="font-size: 15.2px;">- S&amp;P Global initial PMI</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;"><b>Thursday </b>.</span></div><div><span style="font-size: 15.2px;">- Bank of England Rates Of Interest Decision.</span></div><div><span style="font-size: 15.2px;">- European Central Bank Rates Of Interest Choice.</span></div><div><span style="font-size: 15.2px;">- Financial Institution of Japan Rate Of Interest Decision.</span></div><div><span style="font-size: 15.2px;">- US Real Estate Starts.</span></div><div><span style="font-size: 15.2px;">- Philadelphia Fed Production Survey.</span></div><div><span style="font-size: 15.2px;">- US Weekly Jobless Claims.</span></div><div><span style="font-size: 15.2px;">- US Pending Home Sales</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;"><b>Friday&nbsp;</b></span></div><div><span style="font-size: 15.2px;">- Updated University of Michigan consumer sentiment index</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;">Gold Market Outlook</span></div><div>Gold's capability to hold the $3,700 mark suggests that customers are still present in the market. Still, a robust united state dollar, expectations of increasing rate of interest worldwide, and unpredictability over Federal Book policy continue to weigh on the prospects for a recuperation.</div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">For now, financiers will be watching 2 vital price levels: $3,700 as instant support and $3,850 as a key resistance location.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">A sustained step above resistance could enhance market belief, while a break down below support might trigger an additional round of selling.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">The direction of the US dollar, choices by central banks, and forthcoming economic information will likely establish the next significant change in gold prices.</span></div><div><a href="https://goldmonitor.org/news/gold-price-forecast-xau-usd-nears-4200" title="Gold Rebounds Toward $4,20" target="_blank" rel="noopener noreferrer" class="text-amber-400 underline font-semibold hover:text-amber-300 transition-colors">Read More: Gold Rebounds Toward $4,200 as Falling US Yields Weigh on the Dollar</a></div>`,
    category: "Market Analysis",
    region: "GLOBAL",
    targetCountry: "GLOBAL",
    targetCountries: ["GLOBAL", "US"],
    author: "Shariful Islam",
    authorRole: "super_admin",
    date: "Dec 12, 2026",
    status: "published",
    readTime: "5 min read",
    imageUrl: "/assets/news/gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-p-88e34d8e.webp",
    imageAlt: "Gold Stays Around $3,700",
    imageCaption: "",
    views: 1,
    slug: "gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-prospective",
    seo: {
      seoTitle: "Gold Stays Around $3,700 as a Firm United States Dollar Curbs Advantage Prospective",
      metaDescription: "Gold price holds near $3,700 as a strong US dollar and hawkish Fed policy pressure the market. Explore gold price outlook, key support levels and market forecasts.",
      slug: "gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-prospective",
      canonicalUrl: "https://goldmonitor.org/news/gold-stays-around-3700-as-a-firm-us-dollar-curbs-advantage-prospective",
      focusKeyword: "gold price,gold price usa,",
      indexContent: true
    },
    revisions: [],
    updatedAt: "2026-12-12T07:44:14.135Z"
  },
  {
    id: "art-1791685522504",
    title: "Gold Rebounds Toward $4,200 as Falling US Yields Weigh on the Dollar",
    excerpt: "Gold (XAU/USD) continued to rise on Friday, returning to the $4,200 mark as demand for precious metals increased due to a weaker US dollar and lower Treasury yi",
    content: `<div><span style="font-size: 15.2px;">Gold (XAU/USD) continued to rise on Friday, returning to the $4,200 mark as demand for precious metals increased due to a weaker US dollar and lower Treasury yields.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">The metal bounced to an intraday high just above $4,200 in European trading after falling to a two-month low of $4,066 on Wednesday. Since then it has eased back a bit and is trading around $4,183.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><span style="font-size: 28px; line-height: 1.4;">Gold increases on lower yields</span></span></div><div>The move follows US Treasury yields which dipped on Thursday following strong demand for a 30-year bond auction. The outcome removed worries about climbing U.S. government debt, flattened the yield curve and gave a little boost to risk appetite. That took the edge off the Dollar’s safe-haven appeal, which helped gold, an asset that pays no yield.</div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><span style="line-height: 1.4;"><span style="line-height: 1.4;"><span style="font-size: 28px; line-height: 1.4;">Dollar losses capped by oil prices, Fed comments</span></span></span></span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Yet the Dollar’s fall might not go too far. Brent crude remained above $100 a barrel, keeping inflationary pressures high and the case for tighter monetary policy intact. Alberto Musalem, President of the St. Louis Fed, added to this view on Friday, saying more policy tightening will be needed to bring inflation back to the 2% target. Such hawkish comments tend to provide a cushion for the Dollar and could cap gold’s upside.</span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><span style="font-size: 28px; line-height: 1.4;">XAU/USD Technical Analysis: Bulls Test Critical Ceiling</span></span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">XAU/USD is trading around $4,187 on the charts, above the downtrend line drawn from the August highs it has now broken above. That gives the buyer a short-term advantage. But the $4,200 area has been a ceiling since late October and is still being tested.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Positive tone backed by momentum indicators. The 4-hour Relative Strength Index (RSI) is hovering near 60, with the Moving Average Convergence Divergence (MACD) pushing deeper into the positive zone.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Resistance Levels $4,190 to $4,240: an important resistance zone, formerly a support zone $4,300: September 25 high, in play if gold can clear and hold above $4,240</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Support levels $4,170: broken trend-line level $4,070: two-month low $4,000: psychological level</span></div><div><span style="font-size: 15.2px;">The bottom line</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">Gold has stabilized as yields have fallen but a rally could be capped by hawkish Fed rhetoric and higher oil prices. Meanwhile, a break below $4,170 would bring the recent low back into focus, while a decisive close above $4,240 would be the sign for more gains.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div>Source:<a href="https://www.mitrade.com/au/insights/commodity/gold/gold-price-forecast-4200-october-9-2026" target="_blank" rel="noopener noreferrer" class="text-amber-400 underline font-semibold hover:text-amber-300 transition-colors" style="font-size: 0.95rem;">Click Here</a></div>`,
    category: "Market Analysis",
    region: "GLOBAL",
    targetCountry: "GLOBAL",
    targetCountries: ["GLOBAL", "US"],
    author: "Shariful Islam",
    authorRole: "super_admin",
    date: "Oct 11, 2026",
    status: "published",
    readTime: "2 min read",
    imageUrl: "/assets/news/gold-price-forecast-xau-usd-nears-4200.webp",
    imageAlt: "Gold price forecast usa",
    imageCaption: "",
    views: 1,
    slug: "gold-price-forecast-xau-usd-nears-4200",
    seo: {
      seoTitle: "Gold Rebounds Toward $4,200 as Falling US Yields Weigh on the Dollar | GoldMonitor",
      metaDescription: "Gold (XAU/USD) continued to rise on Friday, returning to the $4,200 mark as demand for precious metals increased due to a weaker US dollar and lower Treasury yi",
      slug: "gold-price-forecast-xau-usd-nears-4200",
      canonicalUrl: "https://goldmonitor.org/news/gold-price-forecast-xau-usd-nears-4200",
      focusKeyword: "gold price forecast xau usd nears 4200",
      indexContent: true
    },
    revisions: [],
    updatedAt: "2026-10-11T00:00:00.000Z"
  },
  {
    id: "art-1786114606088",
    title: "Bangladesh Raises Gold Prices Again: 22K Gold Jumps to Tk 9,856 per bhori",
    excerpt: "The Bangladesh Jewellers Association (BAJUS) is set to hike prices of gold jewellery once again, and the hike will be effective from 10:00 am tomorrow (Thursday",
    content: `<div><span style="font-size: 15.2px;">The Bangladesh Jewellers Association (BAJUS) is set to hike prices of gold jewellery once again, and the hike will be effective from 10:00 am tomorrow (Thursday). The hike in price has been decided by the Pricing and Price Monitoring Standing Committee of the BAJUS, and it has been approved with a signature from committee chairman Dr Dewan Aminul Islam Shaheen.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">With the new pricing, the price of 22-carat gold jewellery has been increased by Tk 9,856 per bhori (11.664 grams). The new price inclusive of VAT is Tk 232,930 per bhori.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="font-size: 15.2px;">It may be mentioned that BAJUS had hiked prices of 22-carat gold by Tk 2,216 per bhori on July 31. With the new change in price, the total hike since the last two price adjustments is Tk 12,072 per bhori.</span></div><div><span style="font-size: 15.2px;"><br></span></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><span style="font-size: 18px; line-height: 1.4;">Updated Prices of Gold Jewellery</span></span></div><div>As per BAJUS, the latest prices are:</div><div><ul><li><span style="font-size: 15.2px;">22-carat gold: Tk 232,930 per bhori (Tk 9,856 rise)</span></li><li><span style="font-size: 15.2px;">21-carat gold: Tk 222,491 per bhori (Tk 9,448 rise)</span></li><li><span style="font-size: 15.2px;">18-carat gold: Tk 191,056 per bhori (Tk 8,106 rise)</span></li><li><span style="font-size: 15.2px;">Traditional-method gold: Tk 156,064 per bhori (Tk 6,590 rise)</span><img src="/assets/news/bangladesh-gold-price-analysis-table.webp" alt="GOLD PRICE IN BANGLADESH gold price analysis" title="GOLD PRICE IN BANGLADESH" class="rounded-2xl border border-slate-700 shadow-xl mx-auto max-w-full h-auto"></li></ul><div><br></div></div><div>Prior to the Thursday revision, gold jewelries were available in the prices which were introduced on July 31, staying valid until 9:59 am Thursday. At that moment, the 22-carat gold was available for Tk 223,074 per bhori, 21-carat for Tk 213,043, 18-carat for Tk 182,950, and traditional method gold for Tk 149,474 per bhori, inclusive of VAT.</div><div><br></div><div><span style="color: oklch(0.879 0.169 91.605); font-weight: 800;"><span style="font-size: 18px; line-height: 1.4;">Prices for Silver Jewellery Were Revised</span></span></div><div>Along with the revision in gold prices, BAJUS has revised the prices for silver jewellery as well. The revised silver prices are as follows (inclusive of VAT):</div><div><ul><li><span style="font-size: 15.2px;">22-carat silver: Tk 4,899 per bhori (revision of Tk 292)</span></li><li><span style="font-size: 15.2px;">21-carat silver: Tk 4,666 per bhori (revision of Tk 292)</span></li><li><span style="font-size: 15.2px;">18-carat silver: Tk 4,024 per bhori (revision of Tk 233)</span></li><li><span style="font-size: 15.2px;">Traditional method silver: Tk 3,033 per bhori (revision of Tk 175)</span></li></ul><div>Source:<a href="https://www.bajus.org/" title="bajus official website" target="_blank" rel="noopener noreferrer" class="text-amber-400 underline font-semibold hover:text-amber-300 transition-colors" style="font-size: 0.95rem;">Bajus</a></div></div>`,
    category: "Market Analysis",
    region: "GLOBAL",
    targetCountry: "GLOBAL",
    targetCountries: ["GLOBAL", "BD"],
    author: "Marcus Aurelius",
    authorRole: "super_admin",
    date: "Aug 12, 2026",
    status: "published",
    readTime: "2 min read",
    imageUrl: "/assets/news/bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori.webp",
    imageAlt: "raises gold price in bangladesh",
    imageCaption: "",
    views: 1,
    slug: "bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori",
    seo: {
      seoTitle: "Bangladesh Raises Gold Prices Again: 22K Gold Jumps to Tk 9,856 per bhori | GoldMonitor",
      metaDescription: "The Bangladesh Jewellers Association (BAJUS) is set to hike prices of gold jewellery once again, and the hike will be effective from 10:00 am tomorrow (Thursday",
      slug: "bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori",
      canonicalUrl: "https://goldmonitor.org/news/bangladesh-raises-gold-prices-again-22k-gold-jumps-to-tk-9856-per-bhori",
      focusKeyword: "bangladesh raises gold prices again 22k gold jumps to tk 9856 per bhori",
      indexContent: true
    },
    revisions: [],
    updatedAt: "2026-08-12T00:00:00.000Z"
  }
];

export function getStoredArticles(): CMSArticle[] {
  if (cachedArticles !== null) {
    return cachedArticles;
  }
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(ARTICLES_STORAGE_KEY) : null;
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const sanitized = parsed.map((a: CMSArticle) => ({
          ...a,
          status: a.status || "published",
        }));
        cachedArticles = sanitized;
        return sanitized;
      }
    }
  } catch (err) {
    console.warn("Failed to load CMS articles from localStorage:", err);
  }
  cachedArticles = INITIAL_ARTICLES;
  return INITIAL_ARTICLES;
}

function persistLocalOnly(sanitized: CMSArticle[]): void {
  cachedArticles = sanitized;
  idbSet(ARTICLES_STORAGE_KEY, sanitized).catch((err) => {
    console.warn("IndexedDB articles save error:", err);
  });
  try {
    localStorage.setItem(ARTICLES_STORAGE_KEY, JSON.stringify(sanitized));
  } catch (err) {
    console.warn("LocalStorage quota reached for articles. Data preserved in IndexedDB & memory.");
  }
}

export function saveStoredArticles(articles: CMSArticle[]): Promise<boolean> {
  // Ensure every article has a valid status, slug, and indexContent enabled for published posts
  const sanitized = articles.map((a) => {
    const cleanSlug = slugifyTitle(a.seo?.slug || a.slug || a.title || "") || a.id;
    const status = a.status || "published";
    return {
      ...a,
      status,
      slug: cleanSlug,
      seo: {
        seoTitle: a.seo?.seoTitle || a.title,
        metaDescription: a.seo?.metaDescription || a.excerpt,
        slug: cleanSlug,
        canonicalUrl: `https://goldmonitor.org/news/${cleanSlug}`,
        focusKeyword: a.seo?.focusKeyword,
        ogTitle: a.seo?.ogTitle,
        ogDescription: a.seo?.ogDescription,
        ogImage: a.seo?.ogImage,
        twitterCard: a.seo?.twitterCard,
        indexContent: a.seo?.indexContent !== false,
      },
    };
  });
  persistLocalOnly(sanitized);
  notifyCmsListeners();

  // Sync to Firestore when signed in via Firebase admin (persists live globally across Netlify & all hosts)
  let firestorePromise: Promise<boolean> = Promise.resolve(true);
  if (typeof window !== "undefined" && isFirebaseAdminAuthenticated()) {
    firestorePromise = syncAllArticlesToFirestore(sanitized).catch((err) => {
      console.warn("Firestore news sync warning:", err);
      return false;
    });
  }

  // Immediately sync articles to server when signed in via server session
  if (typeof window !== "undefined" && window.fetch && getAdminToken()) {
    return Promise.all([
      firestorePromise,
      adminFetch("/api/news/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles: sanitized }),
      })
        .then(async (res) => {
          if (!res.ok) {
            console.warn("Server news sync failed with HTTP status:", res.status);
            return false;
          }
          try {
            const data = await res.json();
            if (data?.success && Array.isArray(data.articles)) {
              persistLocalOnly(data.articles);
              notifyCmsListeners();
            }
          } catch {
            // ignore JSON parse errors
          }
          return true;
        })
        .catch((err) => {
          console.warn("Sitemap sync background request warning:", err);
          return false;
        }),
    ]).then(([fbOk, srvOk]) => fbOk || srvOk);
  }

  return firestorePromise;
}

export function applyExternalPublishedNews(remotePublished: CMSArticle[]): void {
  if (!Array.isArray(remotePublished) || remotePublished.length === 0) return;
  const local = getStoredArticles();
  const byId = new Map<string, CMSArticle>();
  for (const l of local) {
    if (l && l.id) byId.set(l.id, l);
  }
  for (const r of remotePublished) {
    if (r && r.id) byId.set(r.id, r);
  }
  const merged = Array.from(byId.values()).sort(
    (a, b) => new Date(b.updatedAt || b.date || 0).getTime() - new Date(a.updatedAt || a.date || 0).getTime()
  );
  persistLocalOnly(merged);
  notifyCmsListeners();
}

/**
 * Safely union-merges local CMS articles with authoritative Firestore/server articles on Admin mount
 * so neither unpublished local posts nor live remote posts are overwritten.
 */
export async function syncStoredArticlesWithServer(): Promise<CMSArticle[]> {
  const local = getStoredArticles();
  if (typeof window === "undefined") return local;

  let serverList: any[] = [];
  if (isFirebaseAdminAuthenticated()) {
    try {
      serverList = await fetchAllNewsForAdminFromFirestore();
    } catch (err) {
      console.warn("Firestore admin news load warning:", err);
    }
  } else if (window.fetch && getAdminToken()) {
    try {
      const res = await adminFetch("/api/news?all=true");
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) serverList = json;
      }
    } catch (err) {
      console.warn("CMS mount server sync notice:", err);
    }
  } else {
    return local;
  }

  try {
    if (!Array.isArray(serverList)) return local;

    const byKey = new Map<string, CMSArticle>();
    for (const s of serverList) {
      if (!s || !s.id) continue;
      byKey.set(s.id, s);
    }

    let hasUnsyncedLocal = false;
    for (const l of local) {
      if (!l || !l.id) continue;
      const existing = byKey.get(l.id);
      if (!existing) {
        hasUnsyncedLocal = true;
        byKey.set(l.id, l);
      } else {
        const lTime = new Date(l.updatedAt || l.date || 0).getTime() || 0;
        const sTime = new Date(existing.updatedAt || existing.date || 0).getTime() || 0;
        if (lTime > sTime) {
          hasUnsyncedLocal = true;
          byKey.set(l.id, l);
        }
      }
    }

    const merged = Array.from(byKey.values());
    persistLocalOnly(merged);
    if (hasUnsyncedLocal) {
      await saveStoredArticles(merged);
    } else {
      notifyCmsListeners();
    }
    return cachedArticles || merged;
  } catch (err) {
    console.warn("CMS mount server sync notice:", err);
    return local;
  }
}

export function getStoredMediaLibrary(): MediaItem[] {
  if (cachedMediaLibrary && cachedMediaLibrary.length > 0) {
    return cachedMediaLibrary;
  }
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(MEDIA_STORAGE_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedMediaLibrary = parsed;
        return parsed;
      }
    }
  } catch (err) {
    console.warn("Failed to load media library from localStorage:", err);
  }
  cachedMediaLibrary = INITIAL_MEDIA_LIBRARY;
  return INITIAL_MEDIA_LIBRARY;
}

export function saveStoredMediaLibrary(items: MediaItem[]): void {
  cachedMediaLibrary = items;

  // 1. Asynchronously persist full data into IndexedDB (Unlimited quota)
  idbSet(MEDIA_STORAGE_KEY, items).catch((err) => {
    console.warn("IndexedDB media save error:", err);
  });

  // 2. Best-effort save to localStorage with graceful quota fallback
  try {
    localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.warn("LocalStorage quota reached for media library. Data preserved in IndexedDB & memory.");
  }

  notifyCmsListeners();
}

export function subscribeCmsUpdates(callback: () => void): () => void {
  LISTENERS.push(callback);
  return () => {
    const idx = LISTENERS.indexOf(callback);
    if (idx !== -1) LISTENERS.splice(idx, 1);
  };
}

function notifyCmsListeners() {
  LISTENERS.forEach((cb) => cb());
}

/**
 * Generate JSON-LD NewsArticle schema object for SEO rendering
 */
export function generateNewsArticleSchema(article: CMSArticle): string {
  const absoluteImage = article.imageUrl?.startsWith("/")
    ? `https://goldmonitor.org${article.imageUrl}`
    : article.imageUrl;
  const schema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": article.seo?.seoTitle || article.title,
    "image": [absoluteImage],
    "datePublished": article.date,
    "dateModified": article.updatedAt || article.date,
    "author": [{
      "@type": "Person",
      "name": article.author || "Shariful Islam",
      "jobTitle": "Professional Digital Marketer & Content Writer",
      "description": "Shariful Islam is a professional Digital Marketer and Content Writer specializing in gold market analysis, bullion pricing, and financial SEO.",
      "knowsAbout": [
        "Digital Marketing",
        "Content Writing",
        "Search Engine Optimization (SEO)",
        "Gold Market Analysis",
        "Precious Metals"
      ]
    }],
    "publisher": {
      "@type": "Organization",
      "name": "GoldMonitor Global",
      "logo": {
        "@type": "ImageObject",
        "url": "https://goldmonitor.org/assets/logo.png"
      }
    },
    "description": article.seo?.metaDescription || article.excerpt,
    "mainEntityOfPage": {
      "@type": "WebPage",
      "@id": article.seo?.canonicalUrl || `https://goldmonitor.org/news/${article.seo?.slug || article.id}`
    }
  };
  return JSON.stringify(schema, null, 2);
}

/**
 * Calculate Word count, character count, and reading time
 */
export function calculateTextMetrics(title: string, content: string) {
  const combinedText = `${title} ${content.replace(/<[^>]*>/g, " ")}`;
  const cleanText = combinedText.trim().replace(/\s+/g, " ");
  const charCount = cleanText.length;
  const words = cleanText ? cleanText.split(" ").filter(Boolean) : [];
  const wordCount = words.length;
  const minutes = Math.ceil(wordCount / 200) || 1;
  const readTime = `${minutes} min read`;

  return { wordCount, charCount, readTime, minutes };
}

/**
 * Convert title string to clean URL slug
 */
export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
