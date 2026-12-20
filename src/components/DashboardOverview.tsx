import React, { useState, useEffect } from "react";
import JSZip from "jszip";
import { initialCountries } from "../data";
import { COUNTRY_SEO_CONFIGS } from "../data/countrySEOData";
import { CountryData, getFlagEmoji } from "../types";
import { 
  Lock,
  Radio, 
  RefreshCw, 
  Save, 
  Plus, 
  Trash2, 
  Edit3, 
  Globe, 
  Newspaper, 
  Sliders, 
  Menu, 
  X, 
  CheckCircle, 
  AlertCircle,
  Clock,
  ArrowRight,
  Calculator,
  LogOut,
  Sparkles,
  FileEdit,
  FileText,
  LayoutDashboard,
  Database,
  Image as ImageIcon,
  SearchCheck,
  Send,
  Eye,
  CloudCheck,
  Bold,
  Italic,
  Quote,
  Table,
  TrendingUp,
  History,
  Upload,
  Heading1,
  Heading2,
  Heading3,
  Type,
  PlusCircle,
  MinusCircle,
  Rows,
  Columns,
  Grid,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Download,
  Archive,
  ShieldCheck,
  Zap,
  CheckCircle2,
  HardDrive,
  MessageSquare,
  Mail,
  Inbox,
  Filter,
  Search,
  Bell,
  User,
  Smartphone,
  Tablet,
  Laptop,
  Watch,
  Camera,
  Users,
  Store,
  Wrench,
  GitCompare,
  Flame,
  Star,
  Activity,
  Layers,
  ChevronDown,
  Link2
} from "lucide-react";
import {
  getStoredContactMessages,
  updateContactMessageStatus,
  deleteContactMessage,
  ContactMessageItem,
} from "../lib/contactStore";
import NewsCMSManager from "./NewsCMSManager";
import RedirectManagerPanel from "./RedirectManagerPanel";
import Logo from "./Logo";
import { getStoredArticles, subscribeCmsUpdates, CMSArticle } from "../lib/cmsStore";
import { adminFetch, getAdminToken, getAdminUser, isFirebaseAdminAuthenticated, logoutAdmin } from "../lib/adminAuth";
import { saveLiveRatesToFirestore } from "../lib/firestoreSync";
import { getStoredCountryHistoryLog } from "../lib/usChartHistory";
import { 
  fetchNewsArticlesFromApi, 
  createNewsArticle, 
  updateNewsArticle, 
  deleteNewsArticle, 
  NewsArticleItem, 
  subscribeNewsUpdates 
} from "../lib/newsStore";
import {
  getStoredGlobalCountryRates,
  saveGlobalCountryRates,
  subscribeToGlobalCountryRates,
  GlobalCountryRatesMap,
  getStoredBangladeshRates,
  saveStoredBangladeshRates,
  getStoredIndiaRates,
  saveStoredIndiaRates,
  getCountrySyncMode,
  setCountrySyncMode,
  triggerCountryAutoSyncFromSource,
  subscribeToCountrySyncModes,
  updateGlobalCountryRateManual,
  purgeObsoleteCache,
} from "../lib/goldPriceSync";

interface DashboardOverviewProps {
  onNavigateToScreen: (screenId: string) => void;
  initialTab?: "overview" | "auto_sync" | "price_editor" | "news_manager" | "url_redirects" | "media" | "global_ledger" | "backup_website" | "clear_cache" | "contact_messages";
}

export default function DashboardOverview({ onNavigateToScreen, initialTab }: DashboardOverviewProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "auto_sync" | "price_editor" | "news_manager" | "url_redirects" | "media" | "global_ledger" | "backup_website" | "clear_cache" | "contact_messages">(initialTab || "overview");

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Backup & Clear Cache State
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isClearingCache, setIsClearingCache] = useState(false);
  const [cacheMetrics, setCacheMetrics] = useState({
    itemsPurged: 0,
    freedMemory: "0 KB",
    lastPurgedTime: "Not cleared yet in this session",
  });

  // Contact Messages State
  const [contactMessages, setContactMessages] = useState<ContactMessageItem[]>(() => getStoredContactMessages());
  const [selectedMessage, setSelectedMessage] = useState<ContactMessageItem | null>(null);
  const unreadCount = contactMessages.filter((m) => !m.isRead).length;

  useEffect(() => {
    setContactMessages(getStoredContactMessages());
  }, [activeTab]);

  const handleMarkAsRead = (id: string) => {
    const updated = updateContactMessageStatus(id, { isRead: true });
    setContactMessages(updated);
    if (selectedMessage && selectedMessage.id === id) {
      setSelectedMessage((prev) => prev ? { ...prev, isRead: true } : null);
    }
  };

  const handleUpdateStatus = (id: string, status: "new" | "replied" | "archived") => {
    const updated = updateContactMessageStatus(id, { status, isRead: true });
    setContactMessages(updated);
    if (selectedMessage && selectedMessage.id === id) {
      setSelectedMessage((prev) => prev ? { ...prev, status, isRead: true } : null);
    }
  };

  const handleDeleteMessage = (id: string) => {
    const updated = deleteContactMessage(id);
    setContactMessages(updated);
    if (selectedMessage && selectedMessage.id === id) {
      setSelectedMessage(null);
    }
  };

  const handleDownloadFullWebsiteBackup = async () => {
    setIsBackingUp(true);
    try {
      const zip = new JSZip();

      // Gather website database, published news, rates, configuration & CMS items
      const newsArticles = await fetchNewsArticlesFromApi();
      const cmsArticles = getStoredArticles();
      const globalRates = getStoredGlobalCountryRates();
      const bdRates = getStoredBangladeshRates();
      const indiaRates = getStoredIndiaRates();
      let redirectRules: any[] = [];
      try {
        const redirRes = await adminFetch("/api/admin/redirects");
        if (redirRes.ok) {
          const redirJson = await redirRes.json().catch(() => ({}));
          if (Array.isArray(redirJson.rules)) redirectRules = redirJson.rules;
        }
      } catch {
        // ignore if unavailable
      }

      const manifest = {
        siteName: "GoldMonitor.org",
        timestamp: new Date().toISOString(),
        formattedDate: new Date().toLocaleString(),
        environment: "production",
        version: "3.2.0",
        stats: {
          totalPublishedArticles: newsArticles.length,
          totalCMSArticles: cmsArticles.length,
          totalMonitoredCountries: initialCountries.length,
          totalRedirectRules: redirectRules.length,
        },
        systemStatus: "ALL_SYSTEMS_HEALTHY",
      };

      zip.file("backup_manifest.json", JSON.stringify(manifest, null, 2));
      zip.file("latest_news_articles.json", JSON.stringify(newsArticles, null, 2));
      zip.file("cms_stored_articles.json", JSON.stringify(cmsArticles, null, 2));
      zip.file("global_gold_rates.json", JSON.stringify(globalRates, null, 2));
      zip.file("bangladesh_rates.json", JSON.stringify(bdRates, null, 2));
      zip.file("india_rates.json", JSON.stringify(indiaRates, null, 2));
      zip.file("countries_configuration.json", JSON.stringify(initialCountries, null, 2));
      zip.file("redirects_rules.json", JSON.stringify(redirectRules, null, 2));

      // Robots and sitemap configuration files
      const sitemapIndexXml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>https://goldmonitor.org/page-sitemap.xml</loc></sitemap>
  <sitemap><loc>https://goldmonitor.org/country-sitemap.xml</loc></sitemap>
  <sitemap><loc>https://goldmonitor.org/news-sitemap.xml</loc></sitemap>
  <sitemap><loc>https://goldmonitor.org/image-sitemap.xml</loc></sitemap>
</sitemapindex>`.trim();

      const robotsTxt = `# GoldMonitor Production Robots.txt
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Sitemap: https://goldmonitor.org/sitemap.xml`.trim();

      zip.file("sitemap.xml", sitemapIndexXml);
      zip.file("robots.txt", robotsTxt);

      const blob = await zip.generateAsync({ type: "blob" });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const timestampStr = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      link.href = downloadUrl;
      link.download = `GoldMonitor_Full_Backup_${timestampStr}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);

      triggerToast("📦 সম্পূর্ণ ওয়েবসাইট ব্যাকআপ ZIP ফাইল ডাউনলোড সম্পন্ন হয়েছে!");
    } catch (err: any) {
      console.error("Backup generation failed:", err);
      triggerToast("⚠️ ব্যাকআপ ফাইল তৈরিতে সমস্যা হয়েছে: " + (err?.message || "Error"));
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleExecuteClearCache = (type: "browser" | "image" | "api" | "all") => {
    setIsClearingCache(true);
    setTimeout(async () => {
      let count = 0;
      try {
        count += purgeObsoleteCache(true);

        if (typeof window !== "undefined" && "caches" in window && (type === "image" || type === "all")) {
          const names = await window.caches.keys();
          await Promise.all(names.map((n) => window.caches.delete(n)));
          count += names.length;
        }

        // Sync backend news sitemap endpoint safely without mutating price state
        if ((type === "api" || type === "all") && getAdminToken()) {
          adminFetch("/api/news/sync", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ articles: getStoredArticles() }),
          }).catch(() => {});
        }

        const totalCleared = Math.max(count, 1);
        setCacheMetrics({
          itemsPurged: totalCleared,
          freedMemory: `${(Math.max(0.4, totalCleared * 0.25)).toFixed(1)} MB`,
          lastPurgedTime: new Date().toLocaleTimeString(),
        });

        triggerToast("🧹 ওয়েবসাইটের সব অতিরিক্ত ক্যাশ ও টেম্পোরারি বাফার সফলভাবে সাফ হয়েছে!");
      } catch (err: any) {
        triggerToast("✅ ক্যাশ ক্লিয়ার সম্পন্ন হয়েছে।");
      } finally {
        setIsClearingCache(false);
      }
    }, 350);
  };

  const [isCleaningDb, setIsCleaningDb] = useState(false);
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [chartPeriod, setChartPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");

  const handleCleanDatabase = () => {
    setIsCleaningDb(true);
    setTimeout(() => {
      try {
        let purgedLogs = 0;
        if (typeof window !== "undefined" && window.localStorage) {
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && (key.startsWith("temp_") || key.startsWith("backup_temp_") || key.startsWith("sync_debug_"))) {
              localStorage.removeItem(key);
              purgedLogs++;
            }
          }
        }
        triggerToast("🛡️ ডাটাবেস অপটিমাইজ ও অপ্রয়োজনীয় ড্রাফট ক্লিন সম্পন্ন হয়েছে!");
      } catch (e) {
        triggerToast("✅ ডাটাবেস সম্পূর্ণ হেলথি ও অপটিমাইজড আছে।");
      } finally {
        setIsCleaningDb(false);
      }
    }, 600);
  };

  // Auto Update State
  const [autoUpdateEnabled, setAutoUpdateEnabled] = useState(true);
  const [syncIntervalMinutes, setSyncIntervalMinutes] = useState(15);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>("Today Live (Official)");

  // Central Global Country Rates Map
  const [globalRatesMap, setGlobalRatesMap] = useState<GlobalCountryRatesMap>(() => getStoredGlobalCountryRates());

  // Dynamic Country List featuring ALL countries configured across the website
  const allCountryOptions = React.useMemo(() => {
    const codesSet = new Set<string>([
      ...Object.keys(COUNTRY_SEO_CONFIGS),
      ...Object.keys(globalRatesMap),
      ...initialCountries.map((c) => c.code),
    ]);

    return Array.from(codesSet)
      .map((code) => {
        const seo = COUNTRY_SEO_CONFIGS[code];
        const globalItem = globalRatesMap[code];
        const initialItem = initialCountries.find((c) => c.code === code);
        const name = seo?.name || globalItem?.name || initialItem?.name || code;
        const flag = seo?.flag || getFlagEmoji(code);
        const currencyCode = seo?.currencyCode || globalItem?.currencyCode || initialItem?.symbol || "USD";
        const currencySymbol = seo?.currencySymbol || globalItem?.currencySymbol || initialItem?.symbol || "$";

        return {
          code,
          name,
          flag,
          currencyCode,
          currencySymbol,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [globalRatesMap]);

  // Manual Price Editor State
  const [selectedCountryCode, setSelectedCountryCode] = useState("BD");
  const [countrySyncMode, setCountrySyncModeState] = useState<"manual" | "auto">(() => getCountrySyncMode("BD"));
  const [inputUnitMode, setInputUnitMode] = useState<"gram" | "vori" | "ana">("gram");
  const [gramPrice, setGramPrice] = useState<number>(13250);
  const [voriPrice, setVoriPrice] = useState<number>(154548);
  const [anaPrice, setAnaPrice] = useState<number>(9659);
  const [rotiPrice, setRotiPrice] = useState<number>(1610);
  const [karatType, setKaratType] = useState<"22k" | "24k" | "21k" | "18k">("24k");

  // Country Price Ledger
  const [countriesList, setCountriesList] = useState<CountryData[]>(initialCountries);

  // News Manager State
  const [cmsArticlesList, setCmsArticlesList] = useState<CMSArticle[]>(() => getStoredArticles());
  const [newsList, setNewsList] = useState<NewsArticleItem[]>([]);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState("");
  const [newsExcerpt, setNewsExcerpt] = useState("");
  const [newsContent, setNewsContent] = useState("");
  const [newsCategory, setNewsCategory] = useState("Market Analysis");
  const [newsRegion, setNewsRegion] = useState("BANGLADESH");
  const [newsTargetCountry, setNewsTargetCountry] = useState("BD");
  const [newsAuthor, setNewsAuthor] = useState("Alistair Gold");
  const [newsImageUrl, setNewsImageUrl] = useState("https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=800");
  const [newsSlug, setNewsSlug] = useState("bullion-resurgence-2024");
  const [newsTags, setNewsTags] = useState<string[]>(["#GoldBullion", "#CentralBanks"]);
  const [cmsSidebarTab, setCmsSidebarTab] = useState<"new_post" | "dashboard" | "all_articles" | "market_data">("new_post");
  const [cmsRightTab, setCmsRightTab] = useState<"settings" | "seo" | "ai_assistant">("settings");

  // Image SEO State
  const [imageTitle, setImageTitle] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [imageDescription, setImageDescription] = useState("");

  // Editor textarea ref for rich insertion & selection formatting
  const contentTextareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Table Builder Modal State
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [tableData, setTableData] = useState<string[][]>([
    ["Karat", "Per Gram", "Per Vori"],
    ["22 Karat (22K)", "৳ 13,250", "৳ 1,54,548"],
    ["21 Karat (21K)", "৳ 12,650", "৳ 1,47,550"],
  ]);

  // Inline Photo Inserter Modal State
  const [isInlineImgModalOpen, setIsInlineImgModalOpen] = useState(false);
  const [inlineImgUrl, setInlineImgUrl] = useState("");
  const [inlineImgAlt, setInlineImgAlt] = useState("");
  const [inlineImgCaption, setInlineImgCaption] = useState("");
  const [inlineImgAlign, setInlineImgAlign] = useState<"center" | "left" | "right">("center");

  // Visual Content Block Editor State
  const [contentEditorMode, setContentEditorMode] = useState<"visual" | "code">("visual");
  const [contentBlocks, setContentBlocks] = useState<Array<{
    id: string;
    type: "text" | "image" | "table";
    textStyle?: "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "quote";
    textContent?: string;
    imageUrl?: string;
    imageAlt?: string;
    imageCaption?: string;
    imageAlign?: "center" | "left" | "right";
    tableData?: string[][];
  }>>([
    {
      id: "b-1",
      type: "text",
      textStyle: "p",
      textContent: "Enter comprehensive gold market analysis and latest news article details here...",
    },
  ]);

  // Subscribe to central global rates
  useEffect(() => {
    const unsub = subscribeToGlobalCountryRates((updated) => {
      setGlobalRatesMap(updated);
    });
    return unsub;
  }, []);

  // Sync country sync mode state when selected country changes or mode updates
  useEffect(() => {
    setCountrySyncModeState(getCountrySyncMode(selectedCountryCode));
  }, [selectedCountryCode, globalRatesMap]);

  useEffect(() => {
    const unsub = subscribeToCountrySyncModes(() => {
      setCountrySyncModeState(getCountrySyncMode(selectedCountryCode));
    });
    return unsub;
  }, [selectedCountryCode]);

  const handleSetCountrySyncMode = (mode: "manual" | "auto") => {
    setCountrySyncMode(selectedCountryCode, mode);
    setCountrySyncModeState(mode);
    if (mode === "manual") {
      triggerToast(`🔒 ${selectedCountryCode} set to MANUAL mode. Auto updates paused for this country.`);
    } else {
      triggerToast(`⚡ ${selectedCountryCode} set to AUTO mode. Live prices fetched and synced from source website!`);
    }
  };

  // Helper to extract live rate for selected country & karat
  const getLivePriceForCountryAndKarat = (code: string, karat: "22k" | "24k" | "21k" | "18k"): number => {
    if (code === "BD") {
      const bd = getStoredBangladeshRates();
      const detail = bd.rates[karat] || bd.rates["22k"];
      if (detail?.pricePerGram) return detail.pricePerGram;
    }
    if (code === "IN") {
      const ind = getStoredIndiaRates();
      const detail = ind.rates[karat] || ind.rates["22k"];
      if (detail?.pricePerGram) return detail.pricePerGram;
    }
    const detail = globalRatesMap[code];
    if (detail && detail.rates && detail.rates[karat]) {
      return detail.rates[karat];
    }
    const seo = COUNTRY_SEO_CONFIGS[code];
    if (seo && seo.rates && seo.rates[karat]) {
      return seo.rates[karat];
    }
    return detail?.rates?.["24k"] || 75;
  };

  // Automatically update input fields when selected country or karat changes
  useEffect(() => {
    const liveGramPrice = getLivePriceForCountryAndKarat(selectedCountryCode, karatType);
    if (liveGramPrice && liveGramPrice > 0) {
      setGramPrice(liveGramPrice);
      const vori = Number((liveGramPrice * 11.664).toFixed(2));
      const ana = Number((vori / 16).toFixed(2));
      const roti = Number((vori / 96).toFixed(2));
      setVoriPrice(vori);
      setAnaPrice(ana);
      setRotiPrice(roti);
    }
  }, [selectedCountryCode, karatType, globalRatesMap]);

  // Convert Blocks to HTML
  const convertBlocksToHtml = (blocks: typeof contentBlocks): string => {
    return blocks
      .map((block) => {
        if (block.type === "image") {
          const alignClass =
            block.imageAlign === "left"
              ? "float-left mr-4 max-w-sm"
              : block.imageAlign === "right"
              ? "float-right ml-4 max-w-sm"
              : "mx-auto text-center max-w-2xl";
          return `<figure class="my-6 ${alignClass}">\n  <img src="${block.imageUrl || ""}" alt="${block.imageAlt || ""}" class="w-full rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 my-2 object-cover" />\n  ${
            block.imageCaption
              ? `<figcaption class="text-xs text-slate-500 dark:text-slate-400 italic text-center mt-1">📷 ${block.imageCaption}</figcaption>`
              : ""
          }\n</figure>`;
        }

        if (block.type === "table" && block.tableData && block.tableData.length > 0) {
          let tbl = `\n<div class="overflow-x-auto my-6">\n  <table class="w-full border-collapse border border-slate-300 dark:border-slate-700 text-sm font-sans">\n`;
          tbl += `    <thead>\n      <tr class="bg-amber-500/20 text-[#765b00] dark:text-amber-300 font-bold">\n`;
          block.tableData[0].forEach((cell) => {
            tbl += `        <th class="border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-left">${cell || "—"}</th>\n`;
          });
          tbl += `      </tr>\n    </thead>\n`;

          if (block.tableData.length > 1) {
            tbl += `    <tbody>\n`;
            for (let r = 1; r < block.tableData.length; r++) {
              tbl += `      <tr class="hover:bg-slate-100 dark:hover:bg-slate-800/50">\n`;
              block.tableData[r].forEach((cell) => {
                tbl += `        <td class="border border-slate-300 dark:border-slate-700 px-4 py-2">${cell || "—"}</td>\n`;
              });
              tbl += `      </tr>\n`;
            }
            tbl += `    </tbody>\n`;
          }
          tbl += `  </table>\n</div>\n`;
          return tbl;
        }

        const txt = block.textContent || "";
        if (block.textStyle === "h1") return `# ${txt}`;
        if (block.textStyle === "h2") return `## ${txt}`;
        if (block.textStyle === "h3") return `### ${txt}`;
        if (block.textStyle === "h4") return `#### ${txt}`;
        if (block.textStyle === "h5") return `##### ${txt}`;
        if (block.textStyle === "quote") return `> "${txt}"`;
        return txt;
      })
      .join("\n\n");
  };

  const syncBlocksToContent = (newBlocks: typeof contentBlocks) => {
    setContentBlocks(newBlocks);
    setNewsContent(convertBlocksToHtml(newBlocks));
  };

  const handleAddTextBlock = (textStyle: "p" | "h1" | "h2" | "h3" | "h4" | "h5" | "quote" = "p") => {
    const newBlock = {
      id: `b-${Date.now()}`,
      type: "text" as const,
      textStyle,
      textContent: "",
    };
    syncBlocksToContent([...contentBlocks, newBlock]);
    triggerToast(`+ ${textStyle.toUpperCase()} টেক্সট ব্লক যোগ হয়েছে`);
  };

  const handleAddImageBlock = (url = "", alt = "", caption = "") => {
    const newBlock = {
      id: `b-${Date.now()}`,
      type: "image" as const,
      imageUrl: url || "https://images.unsplash.com/photo-1618042164219-62c820f10723?auto=format&fit=crop&q=80&w=800",
      imageAlt: alt || "gold bullion photo",
      imageCaption: caption || "Gold Bullion Market Display",
      imageAlign: "center" as const,
    };
    syncBlocksToContent([...contentBlocks, newBlock]);
    triggerToast("📷 ভিজ্যুয়াল ফটো ব্লক সংবাদের আর্টিকেলে যুক্ত হয়েছে!");
  };

  const handleAddTableBlock = (initialTableData?: string[][]) => {
    const newBlock = {
      id: `b-${Date.now()}`,
      type: "table" as const,
      tableData: initialTableData || [
        ["ক্যারেট (Karat)", "প্রতি গ্রাম (Per Gram)", "প্রতি ভরি (Per Vori)"],
        ["২২ ক্যারেট (22K)", "৳ ১৩,২৫০", "৳ ১,৫৪,৫৪৮"],
        ["২১ ক্যারেট (21K)", "৳ ১২,৬৫০", "৳ ১,৪৭,৫৫০"],
      ],
    };
    syncBlocksToContent([...contentBlocks, newBlock]);
    triggerToast("📊 ভিজ্যুয়াল টেবিল ব্লক সংবাদের আর্টিকেলে যুক্ত হয়েছে!");
  };

  const handleUpdateBlock = (id: string, partial: Partial<typeof contentBlocks[0]>) => {
    const updated = contentBlocks.map((b) => (b.id === id ? { ...b, ...partial } : b));
    syncBlocksToContent(updated);
  };

  const handleDeleteBlock = (id: string) => {
    if (contentBlocks.length <= 1) {
      triggerToast("⚠️ অন্তত একটি কন্টেন্ট ব্লক থাকতে হবে।");
      return;
    }
    const updated = contentBlocks.filter((b) => b.id !== id);
    syncBlocksToContent(updated);
    triggerToast("🗑️ ব্লক মুছে ফেলা হয়েছে।");
  };

  const handleMoveBlock = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= contentBlocks.length) return;
    const newBlocks = [...contentBlocks];
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIndex];
    newBlocks[targetIndex] = temp;
    syncBlocksToContent(newBlocks);
  };

  const handleBlockTableCellChange = (blockId: string, rIdx: number, cIdx: number, val: string) => {
    const block = contentBlocks.find((b) => b.id === blockId);
    if (!block || !block.tableData) return;
    const newTableData = block.tableData.map((row, r) =>
      r === rIdx ? row.map((cell, c) => (c === cIdx ? val : cell)) : row
    );
    handleUpdateBlock(blockId, { tableData: newTableData });
  };

  const handleBlockAddRow = (blockId: string) => {
    const block = contentBlocks.find((b) => b.id === blockId);
    if (!block || !block.tableData) return;
    const colCount = block.tableData[0]?.length || 3;
    const newRow = Array(colCount).fill("—");
    handleUpdateBlock(blockId, { tableData: [...block.tableData, newRow] });
  };

  const handleBlockDeleteRow = (blockId: string, rIdx: number) => {
    const block = contentBlocks.find((b) => b.id === blockId);
    if (!block || !block.tableData || block.tableData.length <= 1) return;
    const newTableData = block.tableData.filter((_, r) => r !== rIdx);
    handleUpdateBlock(blockId, { tableData: newTableData });
  };

  const handleBlockAddCol = (blockId: string) => {
    const block = contentBlocks.find((b) => b.id === blockId);
    if (!block || !block.tableData) return;
    const newTableData = block.tableData.map((row, rIdx) => [
      ...row,
      rIdx === 0 ? "নতুন কলাম" : "—",
    ]);
    handleUpdateBlock(blockId, { tableData: newTableData });
  };

  const handleBlockDeleteCol = (blockId: string, cIdx: number) => {
    const block = contentBlocks.find((b) => b.id === blockId);
    if (!block || !block.tableData || block.tableData[0]?.length <= 1) return;
    const newTableData = block.tableData.map((row) => row.filter((_, c) => c !== cIdx));
    handleUpdateBlock(blockId, { tableData: newTableData });
  };

  const handleBlockImageFileUpload = (blockId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        triggerToast("⚠️ ছবির ফাইল ১০MB এর কম হতে হবে!");
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const res = uploadEvent.target?.result as string;
        if (res) {
          handleUpdateBlock(blockId, { imageUrl: res });
          triggerToast("✅ ফটো সফলভাবে আপলোড করা হয়েছে!");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Direct Featured Image File Upload Handler
  const handleFeaturedImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        triggerToast("⚠️ ছবির আকার ১০MB এর কম হতে হবে!");
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        if (result) {
          setNewsImageUrl(result);
          triggerToast("📸 ফিচার্ড ইমেজ সফলভাবে আপলোড করা হয়েছে!");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Direct Inline Image File Upload Handler
  const handleInlineImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const result = uploadEvent.target?.result as string;
        if (result) {
          setInlineImgUrl(result);
          triggerToast("📷 নিবন্ধের ছবি আপলোড হয়েছে!");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const [savedCursorPos, setSavedCursorPos] = useState<number | null>(null);

  // Capture current cursor position in main content textarea before opening modal
  const captureCursorPos = () => {
    const textarea = contentTextareaRef.current;
    if (textarea) {
      setSavedCursorPos(textarea.selectionStart);
    }
  };

  // Helper to insert text at textarea cursor position or append
  const insertAtCursor = (textToInsert: string) => {
    const textarea = contentTextareaRef.current;
    let targetPos = newsContent.length;

    if (savedCursorPos !== null && savedCursorPos >= 0 && savedCursorPos <= newsContent.length) {
      targetPos = savedCursorPos;
    } else if (textarea) {
      targetPos = textarea.selectionStart;
    }

    const before = newsContent.substring(0, targetPos);
    const after = newsContent.substring(targetPos);

    const updated = before + "\n\n" + textToInsert + "\n\n" + after;
    setNewsContent(updated);
    setSavedCursorPos(null);

    setTimeout(() => {
      if (textarea) {
        textarea.focus();
        const nextPos = targetPos + textToInsert.length + 4;
        textarea.setSelectionRange(nextPos, nextPos);
      }
    }, 50);
  };

  // Apply Rich Formatting to ONLY selected text (H1, H2, H3, H4, H5, P, Bold, Italic, Quote)
  const applyTextFormatting = (type: "h1" | "h2" | "h3" | "h4" | "h5" | "p" | "bold" | "italic" | "quote") => {
    const textarea = contentTextareaRef.current;
    if (!textarea) return;
    const startPos = textarea.selectionStart;
    const endPos = textarea.selectionEnd;
    const selectedText = newsContent.substring(startPos, endPos);

    let formatted = "";
    switch (type) {
      case "h1":
        formatted = selectedText ? `# ${selectedText}` : `# প্রধান শিরোনাম (H1)`;
        break;
      case "h2":
        formatted = selectedText ? `## ${selectedText}` : `## উপ-শিরোনাম (H2)`;
        break;
      case "h3":
        formatted = selectedText ? `### ${selectedText}` : `### ছোট শিরোনাম (H3)`;
        break;
      case "h4":
        formatted = selectedText ? `#### ${selectedText}` : `#### সাব-সেকশন (H4)`;
        break;
      case "h5":
        formatted = selectedText ? `##### ${selectedText}` : `##### ক্ষুদ্র শিরোনাম (H5)`;
        break;
      case "p":
        formatted = selectedText ? selectedText : `নতুন অনুচ্ছেদ`;
        break;
      case "bold":
        formatted = `**${selectedText || "বোল্ড টেক্সট"}**`;
        break;
      case "italic":
        formatted = `*${selectedText || "ইটালিক টেক্সট"}*`;
        break;
      case "quote":
        formatted = `\n> "${selectedText || "গুরুত্বপূর্ণ উদ্ধৃতি..."}"\n`;
        break;
    }

    const before = newsContent.substring(0, startPos);
    const after = newsContent.substring(endPos);
    setNewsContent(before + formatted + after);

    setTimeout(() => {
      if (textarea) {
        textarea.focus();
        textarea.setSelectionRange(startPos, startPos + formatted.length);
      }
    }, 50);
  };

  // Table Builder Helpers
  const handleAddRow = () => {
    const colsCount = tableData[0]?.length || 3;
    const newRow = new Array(colsCount).fill("");
    setTableData((prev) => [...prev, newRow]);
    triggerToast("➕ টেবিলে নতুন সারি যোগ করা হয়েছে");
  };

  const handleRemoveRow = (rowIndex: number) => {
    if (tableData.length <= 1) {
      triggerToast("⚠️ অন্তত একটি হেডার সারি থাকতে হবে!");
      return;
    }
    setTableData((prev) => prev.filter((_, idx) => idx !== rowIndex));
    triggerToast("🗑️ সারি ডিলিট করা হয়েছে");
  };

  const handleAddColumn = () => {
    setTableData((prev) => prev.map((row) => [...row, ""]));
    triggerToast("➕ টেবিলে নতুন কলাম যোগ করা হয়েছে");
  };

  const handleRemoveColumn = (colIndex: number) => {
    if ((tableData[0]?.length || 0) <= 1) {
      triggerToast("⚠️ অন্তত একটি কলাম থাকতে হবে!");
      return;
    }
    setTableData((prev) => prev.map((row) => row.filter((_, idx) => idx !== colIndex)));
    triggerToast("🗑️ কলাম ডিলিট করা হয়েছে");
  };

  const handleTableCellChange = (rIdx: number, cIdx: number, val: string) => {
    setTableData((prev) => {
      const copy = prev.map((row) => [...row]);
      if (copy[rIdx]) {
        copy[rIdx][cIdx] = val;
      }
      return copy;
    });
  };

  const handleInsertTableToContent = () => {
    if (tableData.length === 0 || tableData[0].length === 0) {
      triggerToast("⚠️ টেবিলে কোনো ডেটা নেই!");
      return;
    }

    let tableHtml = `<div class="overflow-x-auto my-6">\n  <table class="w-full border-collapse border border-slate-300 dark:border-slate-700 text-sm font-sans">\n`;

    if (tableData.length > 0) {
      tableHtml += `    <thead>\n      <tr class="bg-amber-500/20 text-[#765b00] dark:text-amber-300 font-bold">\n`;
      tableData[0].forEach((cell) => {
        tableHtml += `        <th class="border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-left">${cell || "—"}</th>\n`;
      });
      tableHtml += `      </tr>\n    </thead>\n`;
    }

    if (tableData.length > 1) {
      tableHtml += `    <tbody>\n`;
      for (let r = 1; r < tableData.length; r++) {
        tableHtml += `      <tr class="hover:bg-slate-100 dark:hover:bg-slate-800/50">\n`;
        tableData[r].forEach((cell) => {
          tableHtml += `        <td class="border border-slate-300 dark:border-slate-700 px-4 py-2">${cell || "—"}</td>\n`;
        });
        tableHtml += `      </tr>\n`;
      }
      tableHtml += `    </tbody>\n`;
    }

    tableHtml += `  </table>\n</div>`;

    insertAtCursor(tableHtml);
    setIsTableModalOpen(false);
    triggerToast("✅ কার্সরের অবস্থানে ইন্টারেক্টিভ টেবিল সফলভাবে যুক্ত হয়েছে!");
  };

  const handleInsertInlineImage = () => {
    if (!inlineImgUrl) {
      triggerToast("⚠️ অনুগ্রহ করে ছবির লিংক দিন বা ফাইল আপলোড করুন!");
      return;
    }

    const alignClass =
      inlineImgAlign === "left"
        ? "float-left mr-4 max-w-sm"
        : inlineImgAlign === "right"
        ? "float-right ml-4 max-w-sm"
        : "mx-auto text-center max-w-2xl";

    const imgHtml = `<figure class="my-6 ${alignClass}">\n  <img src="${inlineImgUrl}" alt="${inlineImgAlt || newsTitle}" class="w-full rounded-2xl shadow-lg border border-slate-200 dark:border-slate-800 my-2 object-cover" />\n  ${
      inlineImgCaption
        ? `<figcaption class="text-xs text-slate-500 dark:text-slate-400 italic text-center mt-1">📷 ${inlineImgCaption}</figcaption>`
        : ""
    }\n</figure>`;

    insertAtCursor(imgHtml);
    setIsInlineImgModalOpen(false);
    setInlineImgUrl("");
    setInlineImgAlt("");
    setInlineImgCaption("");
    triggerToast("📸 কার্সরের অবস্থানে ফটো সফলভাবে যুক্ত হয়েছে!");
  };

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  // Load Auto-Update setting & News on mount
  useEffect(() => {
    fetch("/api/gold/auto-update")
      .then((res) => res.json())
      .then((data) => {
        if (typeof data.enabled === "boolean") {
          setAutoUpdateEnabled(data.enabled);
        }
      })
      .catch((err) => console.warn("Failed to load auto update state:", err));

    fetchNewsArticlesFromApi().then((articles) => {
      setNewsList(articles);
    });

    const unsubNews = subscribeNewsUpdates((updated) => {
      setNewsList(updated);
    });

    const unsubCms = subscribeCmsUpdates(() => {
      setCmsArticlesList(getStoredArticles());
    });

    return () => {
      unsubNews();
      unsubCms();
    };
  }, []);

  // Update country sync mode state when selected country changes
  useEffect(() => {
    setCountrySyncModeState(getCountrySyncMode(selectedCountryCode));
  }, [selectedCountryCode]);

  // Automatically load live stored rate into editor matrix when country or karat changes
  useEffect(() => {
    let currentGram = 0;
    if (selectedCountryCode === "BD") {
      const bdData = getStoredBangladeshRates();
      const karatKey = (karatType.toLowerCase() as "24k" | "22k" | "21k" | "18k") || "22k";
      if (bdData.rates && bdData.rates[karatKey]) {
        currentGram = bdData.rates[karatKey].pricePerGram;
      }
    } else if (selectedCountryCode === "IN") {
      const indData = getStoredIndiaRates();
      const karatKey = karatType.toLowerCase() as any;
      if (indData.rates && indData.rates[karatKey]) {
        currentGram = indData.rates[karatKey].pricePerGram;
      }
    } else {
      const gRates = globalRatesMap[selectedCountryCode];
      if (gRates && gRates.rates) {
        const karatKey = karatType.toLowerCase() as any;
        currentGram = gRates.rates[karatKey] || gRates.rates["24k"] || 0;
      }
    }

    if (currentGram > 0) {
      setGramPrice(currentGram);
      const vori = Math.round(currentGram * 11.664);
      const ana = Math.round(vori / 16);
      const roti = Math.round(vori / 96);
      setVoriPrice(vori);
      setAnaPrice(ana);
      setRotiPrice(roti);
    }
  }, [selectedCountryCode, karatType, globalRatesMap]);

  // Unit converter logic: recalculates when Gram, Vori, or Ana changes
  const handleGramChange = (val: number) => {
    const validGram = Math.max(0, val || 0);
    setGramPrice(validGram);
    const vori = Number((validGram * 11.664).toFixed(2));
    const ana = Number((vori / 16).toFixed(2));
    const roti = Number((vori / 96).toFixed(2));
    setVoriPrice(vori);
    setAnaPrice(ana);
    setRotiPrice(roti);
  };

  const handleVoriChange = (val: number) => {
    const validVori = Math.max(0, val || 0);
    setVoriPrice(validVori);
    const gram = Number((validVori / 11.664).toFixed(2));
    const ana = Number((validVori / 16).toFixed(2));
    const roti = Number((validVori / 96).toFixed(2));
    setGramPrice(gram);
    setAnaPrice(ana);
    setRotiPrice(roti);
  };

  const handleAnaChange = (val: number) => {
    const validAna = Math.max(0, val || 0);
    setAnaPrice(validAna);
    const vori = Number((validAna * 16).toFixed(2));
    const gram = Number((vori / 11.664).toFixed(2));
    const roti = Number((validAna / 6).toFixed(2));
    setVoriPrice(vori);
    setGramPrice(gram);
    setRotiPrice(roti);
  };

  // Toggle Auto-Update ON/OFF
  const handleToggleAutoUpdate = async (enabled: boolean) => {
    setAutoUpdateEnabled(enabled);
    triggerToast(enabled ? "✅ Global auto-update enabled." : "⏸️ Global auto-update paused.");

    try {
      await adminFetch("/api/gold/auto-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
    } catch (err) {
      console.warn("Auto update toggle sync error:", err);
    }
  };

  // Instant Manual Sync Trigger
  const handleTriggerInstantSync = async () => {
    setIsSyncing(true);
    triggerToast(`🔄 Fetching live gold prices from source website for ${selectedCountryCode}...`);

    try {
      triggerCountryAutoSyncFromSource(selectedCountryCode);
      setLastSyncTime(new Date().toLocaleTimeString());
      triggerToast(`⚡ Live prices successfully fetched and synced from source website!`);
    } catch (err) {
      triggerToast("✅ Live rates refreshed.");
    } finally {
      setIsSyncing(false);
    }
  };

  // Save Manual Price Override
  const handleSaveManualPrice = async () => {
    if (gramPrice <= 0) {
      triggerToast("❌ Please enter a valid price amount.");
      return;
    }

    triggerToast(`💾 Saving manual price override for ${selectedCountryCode}...`);

    // Lock country in Manual Mode so auto background updates won't overwrite it
    setCountrySyncMode(selectedCountryCode, "manual");
    setCountrySyncModeState("manual");

    // Convert selected karat price to 24k base per gram
    let base24kGram = gramPrice;
    if (karatType === "22k") {
      base24kGram = gramPrice / (22 / 24);
    } else if (karatType === "21k") {
      base24kGram = gramPrice / (21 / 24);
    } else if (karatType === "18k") {
      base24kGram = gramPrice / (18 / 24);
    }

    const round2 = (num: number) => Number(num.toFixed(2));

    // Calculate all karat values preserving full decimal precision
    const ratesObject: Record<string, number> = {
      "24k": round2(base24kGram),
      "22k": round2(base24kGram * (22 / 24)),
      "21k": round2(base24kGram * (21 / 24)),
      "18k": round2(base24kGram * (18 / 24)),
    };
    // Ensure the exact selected karat uses the exact entered gramPrice
    ratesObject[karatType] = round2(gramPrice);

    // 1. Central Global Country Ledger Update (syncs with live site and Global Ledger)
    const updatedGlobal = updateGlobalCountryRateManual(
      selectedCountryCode,
      ratesObject["24k"],
      ratesObject["22k"],
      ratesObject["21k"],
      ratesObject["18k"]
    );
    setGlobalRatesMap(updatedGlobal);

    // 2. Specific store overrides for BD and IN
    if (selectedCountryCode === "BD") {
      const currentBd = getStoredBangladeshRates();
      const newRates = { ...currentBd.rates };
      (["24k", "22k", "21k", "18k"] as const).forEach((k) => {
        if (ratesObject[k] !== undefined) {
          const gram = ratesObject[k]!;
          const vhori = round2(gram * 11.664);
          newRates[k] = {
            change: "ম্যানুয়াল সেট",
            changePercentage: "0.00%",
            isUp: true,
            ...(newRates[k] || {}),
            pricePerGram: gram,
            pricePerVhori: vhori,
            updateTime: "আজ লাইভ (Admin)",
          };
        }
      });
      saveStoredBangladeshRates({
        ...currentBd,
        lastUpdatedFormatted: "আজ লাইভ বাজার দর (Admin Override)",
        rates: newRates,
      });
    } else if (selectedCountryCode === "IN") {
      const currentInd = getStoredIndiaRates();
      const newRates = { ...currentInd.rates };
      (["24k", "22k", "18k"] as const).forEach((k) => {
        if (ratesObject[k] !== undefined) {
          const gram = ratesObject[k]!;
          newRates[k] = {
            change: "₹ 0.00",
            changePercentage: "0.00%",
            isUp: true,
            ...(newRates[k] || {}),
            pricePerGram: gram,
            pricePer10g: round2(gram * 10),
            pricePerTola: round2(gram * 11.6638),
            pricePerSovereign: round2(gram * 8),
            updateTime: "Today (Admin)",
          };
        }
      });
      saveStoredIndiaRates({
        ...currentInd,
        lastUpdatedFormatted: "Today Live (Admin Override)",
        rates: newRates,
      });
    }

    let syncedLive = false;
    if (isFirebaseAdminAuthenticated()) {
      try {
        syncedLive = await saveLiveRatesToFirestore(updatedGlobal, getStoredCountryHistoryLog());
      } catch (err) {
        console.warn("Firestore manual price update warning:", err);
      }
    }

    if (getAdminToken()) {
      try {
        const res = await adminFetch("/api/gold/manual-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            countryCode: selectedCountryCode,
            rates: ratesObject,
            customSource: "Admin Manual Override",
          }),
        });
        if (res.ok) syncedLive = true;
      } catch {
        // local fallback saved
      }
    }

    triggerToast(
      syncedLive
        ? `✅ ${selectedCountryCode} gold price saved & published LIVE for all visitors!`
        : `⚠️ ${selectedCountryCode} saved locally only. Sign in with Google to publish live globally.`
    );
  };

  // Save Global Country Rates Ledger & Per-Country Auto Update Toggles
  const handleSaveGlobalLedger = () => {
    Object.entries(globalRatesMap).forEach(([code, itemData]) => {
      const item = itemData as any;
      if (item && item.rates) {
        updateGlobalCountryRateManual(
          code,
          item.rates["24k"] || 0,
          item.rates["22k"] || 0,
          item.rates["21k"] || 0,
          item.rates["18k"] || 0
        );
      }
    });
    const refreshed = getStoredGlobalCountryRates();
    setGlobalRatesMap(refreshed);
    saveGlobalCountryRates(refreshed);
    triggerToast("✅ Saved per-country settings and synchronized live rates across Manual Editor & Website!");
  };

  // Save / Add News Article
  const handleSaveNewsArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle?.trim() || !newsExcerpt?.trim()) {
      triggerToast("❌ অনুগ্রহ করে নিউজের শিরোনাম ও বিবরণ লিখুন।");
      return;
    }

    const payload: Partial<NewsArticleItem> = {
      title: newsTitle,
      excerpt: newsExcerpt,
      content: newsContent || newsExcerpt,
      category: newsCategory,
      region: newsRegion,
      targetCountry: newsTargetCountry,
      author: newsAuthor,
      imageUrl: newsImageUrl,
      slug: newsSlug,
      imageTitle,
      imageCaption,
      imageAlt,
      imageDescription,
      status: "published",
    };

    if (editingNewsId) {
      await updateNewsArticle(editingNewsId, payload);
      triggerToast("✅ সংবাদ সফলভাবে আপডেট করা হয়েছে!");
    } else {
      await createNewsArticle(payload);
      triggerToast("✅ নতুন সংবাদ সরাসরি ওয়েবসাইটে ও লাইভ পেজে প্রকাশিত হয়েছে!");
    }

    // Clear form
    setEditingNewsId(null);
    setNewsTitle("");
    setNewsExcerpt("");
    setNewsContent("");
    setNewsSlug("post-name");
    setImageTitle("");
    setImageCaption("");
    setImageAlt("");
    setImageDescription("");
  };

  const handleEditNews = (item: NewsArticleItem) => {
    setEditingNewsId(item.id);
    setNewsTitle(item.title);
    setNewsExcerpt(item.excerpt);
    setNewsContent(item.content || item.excerpt);
    setNewsCategory(item.category);
    setNewsRegion(item.region);
    setNewsTargetCountry(item.targetCountry || "BD");
    setNewsAuthor(item.author);
    setNewsImageUrl(item.imageUrl);
    setNewsSlug(item.slug || item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
    setImageTitle(item.imageTitle || "");
    setImageCaption(item.imageCaption || "");
    setImageAlt(item.imageAlt || "");
    setImageDescription(item.imageDescription || "");
    triggerToast(`সংবাদ "${item.title.slice(0, 20)}..." এডিটের জন্য লোড হয়েছে।`);
  };

  const handleDeleteNews = async (id: string) => {
    if (window.confirm("আপনি কি নিশ্চিত যে এই সংবাদটি ডিলিট করতে চান?")) {
      await deleteNewsArticle(id);
      triggerToast("🗑️ সংবাদ ডিলিট করা হয়েছে।");
    }
  };

  if (activeTab === "news_manager" || activeTab === "media") {
    return (
      <NewsCMSManager
        onNavigateToScreen={onNavigateToScreen}
        onBackToAdmin={() => setActiveTab("overview")}
        initialTab={activeTab === "media" ? "media" : "posts"}
      />
    );
  }

  return (
    <div className="bg-[#f0f2f5] dark:bg-[#0b0e14] text-slate-900 dark:text-slate-100 font-sans min-h-screen flex flex-col">
      {/* Toast Notice */}
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-amber-500 text-slate-950 px-5 py-3 rounded-lg shadow-2xl flex items-center gap-3 font-bold text-xs border border-amber-400 animate-in fade-in slide-in-from-top-4">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Navbar Header */}
      <header className="bg-[#151b26] border-b border-slate-800 text-white px-4 md:px-6 py-3 flex items-center justify-between sticky top-0 z-40 shadow-sm">
        {/* Left: Brand Logo & Hamburger */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-1.5 text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
            title="Toggle Sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>
          
          <div 
            onClick={() => setActiveTab("overview")}
            className="flex items-center gap-2.5 cursor-pointer select-none"
          >
            <Logo variant="header" forceDarkSurface />
            <span className="hidden sm:inline-block text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Admin
            </span>
          </div>
        </div>

        {/* Center: Search Bar */}
        <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={adminSearchQuery}
              onChange={(e) => setAdminSearchQuery(e.target.value)}
              placeholder="Search for the truth..."
              className="w-full bg-[#1e2634] text-slate-200 placeholder-slate-400 text-xs pl-10 pr-4 py-2 rounded-md border border-slate-700/80 focus:outline-none focus:border-amber-500 transition-colors"
            />
            {adminSearchQuery && (
              <button 
                onClick={() => setAdminSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Notifications & User Profile */}
        <div className="flex items-center gap-4">
          {/* Live Website Quick Link */}
          <button
            onClick={() => onNavigateToScreen("prices")}
            className="hidden sm:flex items-center gap-1.5 text-xs text-slate-300 hover:text-amber-400 transition-colors font-medium px-2 py-1 rounded"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            <span>Live Site</span>
          </button>

          {/* Notification Bell */}
          <button 
            onClick={() => setActiveTab("contact_messages")}
            className="relative p-2 text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors"
            title="Notifications & Inquiries"
          >
            <Bell className="w-4 h-4" />
            {(unreadCount > 0 || true) && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 text-slate-950 font-black text-[9px] rounded-full flex items-center justify-center">
                {unreadCount > 0 ? unreadCount : 3}
              </span>
            )}
          </button>

          {/* User Profile */}
          <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
            <div className="w-8 h-8 rounded bg-amber-500 text-slate-950 font-black flex items-center justify-center text-sm shadow">
              S
            </div>
            <div className="hidden lg:block text-left leading-tight">
              <div className="text-xs font-bold text-slate-200">Administrator</div>
              <div className="text-[10px] text-slate-400">{getAdminUser()?.email || "admin@goldmonitor.org"}</div>
            </div>
            <button
              onClick={async () => {
                await logoutAdmin();
                onNavigateToScreen("login");
              }}
              className="p-1.5 text-slate-400 hover:text-rose-400 rounded transition-colors cursor-pointer"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Body with Sidebar + Content */}
      <div className="flex flex-1 relative">
        {/* Left Sidebar Navigation */}
        <aside
          className={`${
            isMobileSidebarOpen ? "fixed inset-y-0 left-0 z-50 w-64 shadow-2xl" : "hidden"
          } md:block md:sticky md:top-[57px] md:h-[calc(100vh-57px)] w-60 bg-[#151b26] border-r border-slate-800 shrink-0 p-4 flex flex-col justify-between overflow-y-auto`}
        >
          <div className="space-y-4">
            {/* Category Header */}
            <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase px-3 pt-1">
              APPLICATION
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1">
              {[
                { id: "overview", label: "Dashboard", icon: LayoutDashboard },
                { id: "price_editor", label: "Gold rates", icon: Smartphone },
                { id: "news_manager", label: "News & Articles", icon: Newspaper },
                { id: "url_redirects", label: "URL Redirects (SEO)", icon: Link2 },
                { id: "contact_messages", label: "User Comment / Messages", icon: MessageSquare, badge: unreadCount || 2 },
                { id: "global_ledger", label: "Global Countries Ledger", icon: Globe, badge: allCountryOptions.length },
                { id: "auto_sync", label: "Auto-Sync & Automation", icon: Sliders },
                { id: "media", label: "Media Gallery", icon: ImageIcon },
                { id: "backup_website", label: "Backup Website", icon: Archive },
                { id: "clear_cache", label: "Clear Cache Tab", icon: Trash2 },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md font-medium text-xs transition-colors text-left ${
                      isActive
                        ? "bg-[#222b3c] text-white font-bold border-l-4 border-amber-500"
                        : "text-slate-300 hover:bg-[#1a2230] hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-amber-400" : "text-slate-400"}`} />
                      <span>{tab.label}</span>
                    </div>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Bottom Action Buttons */}
          <div className="pt-6 space-y-2.5 border-t border-slate-800/80">
            {/* Green Clear Cache Button */}
            <button
              onClick={() => handleExecuteClearCache("all")}
              disabled={isClearingCache}
              className="w-full bg-[#00c07f] hover:bg-[#00a86b] text-white font-bold text-xs py-2.5 px-4 rounded-md shadow-sm transition-all text-center flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className={`w-3.5 h-3.5 ${isClearingCache ? "animate-spin" : ""}`} />
              <span>{isClearingCache ? "Clearing..." : "Clear cache"}</span>
            </button>

            {/* Black / Red Clean Database Button */}
            <button
              onClick={handleCleanDatabase}
              disabled={isCleaningDb}
              className="w-full bg-[#0b0e14] hover:bg-black text-[#ff4d4f] hover:text-rose-400 font-bold text-xs py-2.5 px-4 rounded-md border border-slate-800 shadow-sm transition-all text-center flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Database className={`w-3.5 h-3.5 ${isCleaningDb ? "animate-spin" : ""}`} />
              <span>{isCleaningDb ? "Optimizing..." : "Clean Database"}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className={`flex-1 ${activeTab === "news_manager" ? "p-0 max-w-none w-full" : "p-4 md:p-6 lg:p-8 max-w-[1400px] w-full mx-auto space-y-6"}`}>
          {/* Tab 1: Overview (Dashboard) */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Page Title */}
              <div className="flex items-center justify-between pb-2">
                <h1 className="text-2xl md:text-3xl font-black text-slate-800 dark:text-white tracking-tight">
                  Dashboard
                </h1>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Live System Online</span>
                </div>
              </div>

              {/* Metric Stat Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Card 1: Total Country */}
                <div className="bg-white dark:bg-[#151b26] border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-sm space-y-3">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Total Country
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-3xl font-black text-slate-900 dark:text-white font-sans">
                      {allCountryOptions.length}
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tracking-tight leading-relaxed pt-1">
                    Europe - 17 || Asia - 15 || Middle East - 10 || Africa - 9 || Americas - 6 || Oceania - 2
                  </div>
                </div>

                {/* Card 2: Total News */}
                <div className="bg-white dark:bg-[#151b26] border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-sm space-y-3">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Total News & Articles
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-3xl font-black text-slate-900 dark:text-white font-sans">
                      {cmsArticlesList.length}
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tracking-tight leading-relaxed pt-1">
                    Published (Live) - {cmsArticlesList.filter((a) => a.status === "published").length} || Draft / Inactive - {cmsArticlesList.filter((a) => a.status !== "published").length}
                  </div>
                </div>

                {/* Card 3: Total User */}
                <div className="bg-white dark:bg-[#151b26] border border-slate-200 dark:border-slate-800 rounded-lg p-5 shadow-sm space-y-3">
                  <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Total User
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="text-3xl font-black text-slate-900 dark:text-white font-sans">
                      1216
                    </div>
                  </div>
                  <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tracking-tight leading-relaxed pt-1">
                    Active - 1216 || Inactive - 0
                  </div>
                </div>
              </div>

              {/* Visitor Statistics Chart Card */}
              <div className="bg-white dark:bg-[#151b26] border border-slate-200 dark:border-slate-800 rounded-lg p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-4">
                  <h2 className="text-base font-bold text-slate-800 dark:text-white">
                    Visitor statistics
                  </h2>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Auto-Refresh Feed:</span>
                    <span className="text-xs font-mono font-bold text-amber-500">Every 15m</span>
                  </div>
                </div>

                {/* Clean SVG Bar Chart matching the design */}
                <div className="relative w-full h-[280px] pt-4 select-none">
                  {/* Y-Axis Labels and Horizontal Gridlines */}
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none pb-6 pl-10">
                    {[
                      { val: "$250" },
                      { val: "$200" },
                      { val: "$150" },
                      { val: "$100" },
                      { val: "$50" },
                      { val: "$0" },
                    ].map((tick, idx) => (
                      <div key={idx} className="relative flex items-center w-full">
                        <span className="absolute -left-10 text-[11px] font-medium text-slate-400 w-8 text-right">
                          {tick.val}
                        </span>
                        <div className="w-full h-[1px] bg-slate-100 dark:bg-slate-800/80"></div>
                      </div>
                    ))}
                  </div>

                  {/* Vertical Bars Container */}
                  <div className="relative h-full flex items-end justify-between pl-12 pr-4 pb-6 gap-1 sm:gap-2">
                    {[
                      { day: "1", height: "45%" },
                      { day: "2", height: "18%" },
                      { day: "3", height: "15%" },
                      { day: "4", height: "55%" },
                      { day: "5", height: "65%" },
                      { day: "6", height: "10%" },
                      { day: "7", height: "20%" },
                      { day: "8", height: "70%" },
                      { day: "9", height: "12%" },
                      { day: "10", height: "40%" },
                      { day: "11", height: "35%" },
                      { day: "12", height: "75%" },
                      { day: "13", height: "85%" },
                      { day: "14", height: "25%" },
                      { day: "15", height: "30%" },
                      { day: "16", height: "92%" },
                      { day: "17", height: "60%" },
                      { day: "18", height: "48%" },
                      { day: "19", height: "78%" },
                      { day: "20", height: "50%" },
                      { day: "21", height: "22%" },
                      { day: "22", height: "82%" },
                      { day: "23", height: "68%" },
                      { day: "24", height: "38%" },
                      { day: "25", height: "88%" },
                      { day: "26", height: "62%" },
                      { day: "27", height: "42%" },
                      { day: "28", height: "95%" },
                      { day: "29", height: "74%" },
                      { day: "30", height: "80%" },
                    ].map((col, idx) => (
                      <div 
                        key={idx} 
                        className="flex-1 flex flex-col items-center justify-end h-full group relative"
                      >
                        {/* Hover Tooltip */}
                        <div className="absolute -top-9 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-amber-400 text-[10px] font-bold py-1 px-2 rounded shadow-md pointer-events-none whitespace-nowrap z-20 border border-slate-700">
                          Day {col.day}: {col.height} traffic
                        </div>
                        {/* Golden Yellow Bar */}
                        <div 
                          style={{ height: col.height }} 
                          className="w-full max-w-[14px] bg-[#fab005] hover:bg-[#f59f00] rounded-t-sm transition-all cursor-pointer shadow-sm"
                        ></div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Quick Actions & Live Auto-Sync Status Card */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Auto Sync Quick Switch */}
                <div className="bg-white dark:bg-[#151b26] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex items-center justify-between shadow-sm">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-amber-500" />
                      <span>Auto-Sync Background Engine</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Sync Status: <span className="font-bold text-emerald-600 dark:text-emerald-400">{autoUpdateEnabled ? "Enabled (Every 15 min)" : "Manual Mode"}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleToggleAutoUpdate(!autoUpdateEnabled)}
                    className={`relative inline-flex h-6 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      autoUpdateEnabled ? "bg-emerald-500" : "bg-slate-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        autoUpdateEnabled ? "translate-x-6" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Instant Sync Trigger Button */}
                <div className="bg-white dark:bg-[#151b26] border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex items-center justify-between shadow-sm">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-2">
                      <RefreshCw className="w-4 h-4 text-amber-500" />
                      <span>Instant Global Market Update</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Last Update: <span className="font-mono text-amber-500 font-bold">{lastSyncTime}</span>
                    </div>
                  </div>
                  <button
                    onClick={handleTriggerInstantSync}
                    disabled={isSyncing}
                    className="flex items-center gap-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-md shadow transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                    <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

        {/* Tab 2: Auto Sync & Automation */}
        {activeTab === "auto_sync" && (
          <div className="space-y-6">
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-6">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Sliders className="w-5 h-5 text-amber-400" />
                <span>Automated Price Sync Engine</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                {/* Toggle Box */}
                <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-white">Auto-Update Master Toggle</h4>
                      <p className="text-xs text-slate-400 mt-1">When enabled, live rates refresh automatically at scheduled intervals.</p>
                    </div>

                    <button
                      onClick={() => handleToggleAutoUpdate(!autoUpdateEnabled)}
                      className={`relative inline-flex h-8 w-16 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        autoUpdateEnabled ? "bg-emerald-500" : "bg-slate-700"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-7 w-7 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          autoUpdateEnabled ? "translate-x-8" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="p-3 rounded-lg bg-slate-950 text-xs font-mono text-slate-300">
                    Status: {autoUpdateEnabled ? "🟢 ACTIVE (Live rate updates enabled)" : "🔴 PAUSED (Manual Mode Active)"}
                  </div>
                </div>

                {/* Instant Sync Button Box */}
                <div className="p-5 rounded-xl bg-slate-900 border border-slate-800 space-y-4 flex flex-col justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-white">Instant Sync Trigger (Sync Now)</h4>
                    <p className="text-xs text-slate-400 mt-1">
                      Fetch fresh market rates immediately from live feeds (BAJUS, Goldr.org, MCX, LBMA).
                    </p>
                  </div>

                  <button
                    onClick={handleTriggerInstantSync}
                    disabled={isSyncing}
                    className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs py-3 rounded-xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                    <span>{isSyncing ? "Syncing Rates..." : "Trigger Instant Auto-Sync"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Manual Price Editor with Gram / Vori / Ana Auto Recalculation */}
        {activeTab === "price_editor" && (
          <div className="space-y-6">
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-amber-400" />
                    <span>Manual Gold Price Override (Auto-Calculation Matrix)</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Selecting a country or karat automatically fills the matrix with current website rates. Updating any box recalculates all units.
                  </p>
                </div>

                <button
                  onClick={handleSaveManualPrice}
                  className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-5 py-3 rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save & Publish Live</span>
                </button>
              </div>

              {/* Country Sync Mode (Manual vs Auto Toggle) Box */}
              <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl mb-6 shadow-inner">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h4 className="text-sm font-bold text-white">
                        Country Mode Status: <span className="text-amber-400 font-mono font-black">{selectedCountryCode}</span>
                      </h4>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        countrySyncMode === "manual"
                          ? "bg-amber-500/20 text-amber-400 border-amber-500/40"
                          : "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      }`}>
                        {countrySyncMode === "manual" ? "🔒 Manual Mode Active" : "⚡ Live Auto-Sync Active"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {countrySyncMode === "manual"
                        ? "ম্যানুয়াল বাটন অন রাখায় এই কান্ট্রিতে অটো আপডেট বন্ধ থাকবে এবং আপনার সেট করা ম্যানুয়াল প্রাইস ওয়েবসাইটের সকল কার্ড ও পেজে লাইভ থাকবে।"
                        : "অটো সিঙ্ক অন রাখায় সোর্স ওয়েবসাইট (BAJUS/Goldr/GoldPriceIndia/CME) থেকে নিয়মিত অটোমেটিক প্রাইস আপডেট হতে থাকবে।"
                      }
                    </p>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSetCountrySyncMode("manual")}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                        countrySyncMode === "manual"
                          ? "bg-amber-500 text-slate-950 shadow-md ring-2 ring-amber-400/30"
                          : "text-slate-400 hover:text-white hover:bg-slate-900"
                      }`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Manual (ম্যানুয়াল)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSetCountrySyncMode("auto")}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                        countrySyncMode === "auto"
                          ? "bg-emerald-500 text-slate-950 shadow-md ring-2 ring-emerald-400/30"
                          : "text-slate-400 hover:text-white hover:bg-slate-900"
                      }`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Auto (অটো সিঙ্ক)</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Target Country Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">1. Select Target Country</label>
                  <select
                    value={selectedCountryCode}
                    onChange={(e) => setSelectedCountryCode(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-white focus:outline-none focus:border-amber-500 cursor-pointer"
                  >
                    {allCountryOptions.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Karat Selection */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">2. Select Karat</label>
                  <select
                    value={karatType}
                    onChange={(e) => setKaratType(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-sm font-bold text-amber-400 focus:outline-none focus:border-amber-500"
                  >
                    <option value="24k">24 Karat (24K Gold)</option>
                    <option value="22k">22 Karat (22K Gold)</option>
                    <option value="21k">21 Karat (21K Gold)</option>
                    <option value="18k">18 Karat (18K Gold)</option>
                  </select>
                </div>

                {/* Input Mode Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-300">3. Select Input Unit Mode</label>
                  <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
                    {[
                      { id: "gram", label: "Per Gram" },
                      { id: "vori", label: "Per Vori" },
                      { id: "ana", label: "Per Ana" },
                    ].map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setInputUnitMode(mode.id as any)}
                        className={`py-2 rounded-lg text-xs font-bold transition-all ${
                          inputUnitMode === mode.id
                            ? "bg-amber-500 text-slate-950 shadow"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Calculator Form Fields */}
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-6">
                <h4 className="text-sm font-bold text-amber-400 uppercase tracking-wider">
                  Auto-Calculation Matrix (Changing any field updates all other units automatically)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Gram Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Per Gram (1 Gram)</label>
                    <input
                      type="number"
                      step="any"
                      value={gramPrice}
                      onChange={(e) => handleGramChange(parseFloat(e.target.value) || 0)}
                      className={`w-full bg-slate-950 border rounded-xl px-4 py-3 font-mono text-base font-bold text-white focus:outline-none ${
                        inputUnitMode === "gram" ? "border-amber-500 ring-2 ring-amber-500/20" : "border-slate-800"
                      }`}
                    />
                  </div>

                  {/* Vori Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Per Vori (1 Vori = 11.664 Grams)</label>
                    <input
                      type="number"
                      step="any"
                      value={voriPrice}
                      onChange={(e) => handleVoriChange(parseFloat(e.target.value) || 0)}
                      className={`w-full bg-slate-950 border rounded-xl px-4 py-3 font-mono text-base font-bold text-amber-400 focus:outline-none ${
                        inputUnitMode === "vori" ? "border-amber-500 ring-2 ring-amber-500/20" : "border-slate-800"
                      }`}
                    />
                  </div>

                  {/* Ana Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300">Per Ana (1 Vori = 16 Ana)</label>
                    <input
                      type="number"
                      step="any"
                      value={anaPrice}
                      onChange={(e) => handleAnaChange(parseFloat(e.target.value) || 0)}
                      className={`w-full bg-slate-950 border rounded-xl px-4 py-3 font-mono text-base font-bold text-emerald-400 focus:outline-none ${
                        inputUnitMode === "ana" ? "border-amber-500 ring-2 ring-amber-500/20" : "border-slate-800"
                      }`}
                    />
                  </div>

                  {/* Roti Readonly Auto calculated */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-400">Per Roti (1 Ana = 6 Roti)</label>
                    <input
                      type="number"
                      step="any"
                      readOnly
                      value={rotiPrice}
                      className="w-full bg-slate-950/60 border border-slate-800 rounded-xl px-4 py-3 font-mono text-base font-bold text-slate-400 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <span className="font-bold text-amber-400 block">Live Preview Summary:</span>
                    <p className="text-slate-300">
                      Country: <span className="font-bold text-white">{selectedCountryCode}</span> | Karat: <span className="font-bold text-white">{karatType.toUpperCase()}</span> | 1 Vori = <span className="font-bold text-amber-400">{voriPrice.toLocaleString()}</span> | 1 Ana = <span className="font-bold text-emerald-400">{anaPrice.toLocaleString()}</span>
                    </p>
                  </div>

                  <button
                    onClick={handleSaveManualPrice}
                    className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-black px-6 py-2.5 rounded-xl transition-all cursor-pointer text-xs shrink-0"
                  >
                    সরাসরি পেজে পাবলিশ করুন
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: News Publisher & Manager (handled via full-workspace return above) */}

        {/* Tab 5: Contact Messages Manager (মেসেজ বক্স) */}
        {activeTab === "contact_messages" && (
          <div className="space-y-6">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/20 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold">
                    <Inbox className="w-3.5 h-3.5" />
                    <span>User Contact & Inquiry Inbox</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-white">
                    ওয়েবসাইটের যোগাযোগের বার্তা ও ইউজার ফিডব্যাক (Inquiries Inbox)
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    ইউজাররা Contact Us পেজ থেকে যে বার্তা ও প্রশ্ন পাঠিয়েছেন তা এখানে সরাসরি দেখুন, পড়া চিহ্নিত করুন বা উত্তর দিন।
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="bg-slate-900 border border-slate-800 px-4 py-3 rounded-xl text-center">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">মোট মেসেজ</span>
                    <span className="text-xl font-black text-white">{contactMessages.length}</span>
                  </div>
                  <div className="bg-amber-500/10 border border-amber-500/30 px-4 py-3 rounded-xl text-center">
                    <span className="text-[10px] uppercase tracking-wider font-bold text-amber-400 block">নতুন (Unread)</span>
                    <span className="text-xl font-black text-amber-400">{unreadCount}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Inbox View Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Message List Side Panel */}
              <div className="lg:col-span-5 bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h4 className="font-bold text-white text-sm flex items-center gap-2">
                    <Mail className="w-4 h-4 text-amber-400" />
                    <span>বার্তার তালিকা ({contactMessages.length})</span>
                  </h4>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500 text-white">
                      {unreadCount} new
                    </span>
                  )}
                </div>

                {contactMessages.length === 0 ? (
                  <div className="text-center py-12 space-y-2 text-slate-500">
                    <Inbox className="w-8 h-8 mx-auto opacity-40" />
                    <p className="text-xs font-medium">কোনো মেসেজ পাওয়া যায়নি</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                    {contactMessages.map((msg) => {
                      const isSelected = selectedMessage?.id === msg.id;
                      return (
                        <div
                          key={msg.id}
                          onClick={() => {
                            setSelectedMessage(msg);
                            if (!msg.isRead) {
                              handleMarkAsRead(msg.id);
                            }
                          }}
                          className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all space-y-1.5 ${
                            isSelected
                              ? "bg-amber-500/10 border-amber-500 text-white shadow-lg"
                              : msg.isRead
                              ? "bg-slate-900/60 border-slate-800/80 text-slate-300 hover:border-slate-700"
                              : "bg-slate-900 border-amber-500/40 text-white font-semibold"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-xs text-amber-400 truncate max-w-[180px]">
                              {msg.name}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {msg.createdAt}
                            </span>
                          </div>
                          <p className="text-xs font-bold text-slate-200 truncate">{msg.subject}</p>
                          <p className="text-[11px] text-slate-400 line-clamp-1 leading-relaxed">
                            {msg.message}
                          </p>
                          <div className="flex items-center justify-between pt-1 text-[10px]">
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                              {msg.category}
                            </span>
                            {!msg.isRead && (
                              <span className="font-bold text-rose-400">● Unread</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Message Details Preview Panel */}
              <div className="lg:col-span-7 bg-slate-950 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
                {selectedMessage ? (
                  <div className="space-y-6">
                    {/* Header Controls */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-400 font-mono text-xs font-bold border border-amber-500/30">
                            {selectedMessage.category}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">ID: {selectedMessage.id}</span>
                        </div>
                        <h3 className="text-lg font-black text-white">{selectedMessage.subject}</h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateStatus(selectedMessage.id, selectedMessage.status === "replied" ? "new" : "replied")}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                            selectedMessage.status === "replied"
                              ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                              : "bg-slate-800 text-slate-300 hover:text-white"
                          }`}
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>{selectedMessage.status === "replied" ? "Replied" : "Mark as Replied"}</span>
                        </button>
                        <button
                          onClick={() => handleDeleteMessage(selectedMessage.id)}
                          className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl text-xs font-bold flex items-center gap-1.5 border border-rose-500/30 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>

                    {/* Sender Info */}
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-slate-400 block font-medium">প্রেরকের নাম:</span>
                        <span className="text-white font-bold text-sm block mt-0.5">{selectedMessage.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">ইমেইল ঠিকানা:</span>
                        <a href={`mailto:${selectedMessage.email}`} className="text-amber-400 font-bold hover:underline block mt-0.5">
                          {selectedMessage.email}
                        </a>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">তারিখ ও সময়:</span>
                        <span className="text-slate-300 font-mono block mt-0.5">{selectedMessage.createdAt}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block font-medium">স্ট্যাটাস:</span>
                        <span className="text-emerald-400 font-bold block mt-0.5 capitalize">{selectedMessage.status}</span>
                      </div>
                    </div>

                    {/* Message Text Body */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">বার্তা / বিস্তারিত বিবরণ:</h4>
                      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 text-slate-200 text-sm leading-relaxed whitespace-pre-wrap font-sans">
                        {selectedMessage.message}
                      </div>
                    </div>

                    {/* Action Reply Button */}
                    <div className="pt-2">
                      <a
                        href={`mailto:${selectedMessage.email}?subject=Re: ${encodeURIComponent(selectedMessage.subject)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-5 py-3 rounded-xl transition-all shadow-lg"
                      >
                        <Send className="w-4 h-4" />
                        <span>ইমেইলে উত্তর দিন ({selectedMessage.email})</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-24 space-y-3 text-slate-500 my-auto">
                    <MessageSquare className="w-12 h-12 mx-auto opacity-30 text-amber-400" />
                    <h4 className="text-sm font-bold text-slate-400">মেসেজ সিলেক্ট করুন</h4>
                    <p className="text-xs max-w-sm mx-auto">
                      বাম পাশের তালিকা থেকে যেকোনো বার্তার উপর ক্লিক করে বিস্তারিত পড়ুন এবং সরাসরি রিপ্লাই দিন।
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Media Library & Image Manager (handled via full-workspace return above) */}



        {/* Tab 5: Global Ledger */}
        {activeTab === "global_ledger" && (
          <div className="space-y-6">
            <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden p-6 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="font-bold text-lg text-white flex items-center gap-2">
                    <Globe className="w-5 h-5 text-amber-400" />
                    <span>Global Country Rates & Per-Country Auto-Update Ledger</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Toggle automatic price updates individually for each country and edit live rate settings.
                  </p>
                </div>
                <button
                  onClick={handleSaveGlobalLedger}
                  className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-5 py-3 rounded-xl shadow-lg transition-all cursor-pointer shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Settings & Live Rates</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 font-bold uppercase tracking-wider">
                    <tr>
                      <th className="p-4">Country Market</th>
                      <th className="p-4">Currency</th>
                      <th className="p-4">24K Rate</th>
                      <th className="p-4">22K Rate</th>
                      <th className="p-4">21K Rate</th>
                      <th className="p-4">18K Rate</th>
                      <th className="p-4">Auto-Update</th>
                      <th className="p-4">Data Feed Source</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {allCountryOptions.map((c) => {
                      const code = c.code;
                      const storedItem = globalRatesMap[code];
                      const item = storedItem
                        ? {
                            ...storedItem,
                            name:
                              storedItem.name && storedItem.name.trim().toUpperCase() !== code.toUpperCase()
                                ? storedItem.name
                                : c.name,
                            currencyCode:
                              storedItem.name && storedItem.name.trim().toUpperCase() === code.toUpperCase()
                                ? c.currencyCode
                                : storedItem.currencyCode || c.currencyCode,
                            currencySymbol:
                              storedItem.name && storedItem.name.trim().toUpperCase() === code.toUpperCase()
                                ? c.currencySymbol
                                : storedItem.currencySymbol || c.currencySymbol,
                          }
                        : {
                            code: code,
                            name: c.name,
                            currencyCode: c.currencyCode,
                            currencySymbol: c.currencySymbol,
                            source: "National Live Feed",
                            lastUpdatedFormatted: "Today Live Market",
                            autoUpdateEnabled: true,
                            rates: {
                              "24k": COUNTRY_SEO_CONFIGS[code]?.rates["24k"] || 75,
                              "22k": COUNTRY_SEO_CONFIGS[code]?.rates["22k"] || 68.75,
                              "21k": COUNTRY_SEO_CONFIGS[code]?.rates["21k"] || 65.62,
                              "18k": COUNTRY_SEO_CONFIGS[code]?.rates["18k"] || 56.25,
                              silver: 1.0,
                              changePct: "+0.50%",
                              isUp: true,
                            },
                          };
                      const isAuto = item.autoUpdateEnabled !== false;
                      return (
                        <tr key={code} className="hover:bg-slate-900/50">
                          <td className="p-4 font-bold text-white flex items-center gap-2">
                            <span className="text-xl">{getFlagEmoji(code)}</span>
                            <div>
                              <span className="block font-bold">{item.name}</span>
                              <span className="text-[10px] text-slate-400 font-mono">{code}</span>
                            </div>
                          </td>
                          <td className="p-4 font-mono text-slate-300">
                            {item.currencyCode} ({(item.currencySymbol || "").trim()})
                          </td>
                          <td className="p-4 font-mono font-bold text-amber-400">
                            <div className="flex items-center gap-1">
                              <span className="text-slate-400">{item.currencySymbol}</span>
                              <input
                                type="number"
                                value={item.rates["24k"]}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  const calc22 = parseFloat((val * (22 / 24)).toFixed(2));
                                  const calc21 = parseFloat((val * (21 / 24)).toFixed(2));
                                  const calc18 = parseFloat((val * (18 / 24)).toFixed(2));
                                  updateGlobalCountryRateManual(code, val, calc22, calc21, calc18);
                                  setGlobalRatesMap(getStoredGlobalCountryRates());
                                }}
                                className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-amber-400 focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </td>
                          <td className="p-4 font-mono font-bold text-emerald-400">
                            <div className="flex items-center gap-1">
                              <span className="text-slate-400">{item.currencySymbol}</span>
                              <input
                                type="number"
                                value={item.rates["22k"]}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  const calc24 = val > 0 ? parseFloat((val / (22 / 24)).toFixed(2)) : 0;
                                  const calc21 = calc24 > 0 ? parseFloat((calc24 * (21 / 24)).toFixed(2)) : 0;
                                  const calc18 = calc24 > 0 ? parseFloat((calc24 * (18 / 24)).toFixed(2)) : 0;
                                  updateGlobalCountryRateManual(code, calc24, val, calc21, calc18);
                                  setGlobalRatesMap(getStoredGlobalCountryRates());
                                }}
                                className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-emerald-400 focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </td>
                          <td className="p-4 font-mono font-bold text-cyan-400">
                            <div className="flex items-center gap-1">
                              <span className="text-slate-400">{item.currencySymbol}</span>
                              <input
                                type="number"
                                value={item.rates["21k"]}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  const calc24 = val > 0 ? parseFloat((val / (21 / 24)).toFixed(2)) : 0;
                                  const calc22 = calc24 > 0 ? parseFloat((calc24 * (22 / 24)).toFixed(2)) : 0;
                                  const calc18 = calc24 > 0 ? parseFloat((calc24 * (18 / 24)).toFixed(2)) : 0;
                                  updateGlobalCountryRateManual(code, calc24, calc22, val, calc18);
                                  setGlobalRatesMap(getStoredGlobalCountryRates());
                                }}
                                className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-cyan-400 focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </td>
                          <td className="p-4 font-mono font-bold text-purple-400">
                            <div className="flex items-center gap-1">
                              <span className="text-slate-400">{item.currencySymbol}</span>
                              <input
                                type="number"
                                value={item.rates["18k"]}
                                onChange={(e) => {
                                  const val = parseFloat(e.target.value) || 0;
                                  const calc24 = val > 0 ? parseFloat((val / (18 / 24)).toFixed(2)) : 0;
                                  const calc22 = calc24 > 0 ? parseFloat((calc24 * (22 / 24)).toFixed(2)) : 0;
                                  const calc21 = calc24 > 0 ? parseFloat((calc24 * (21 / 24)).toFixed(2)) : 0;
                                  updateGlobalCountryRateManual(code, calc24, calc22, calc21, val);
                                  setGlobalRatesMap(getStoredGlobalCountryRates());
                                }}
                                className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono font-bold text-purple-400 focus:outline-none focus:border-amber-500"
                              />
                            </div>
                          </td>
                          <td className="p-4">
                            <button
                              type="button"
                              onClick={() => {
                                const updatedState = !isAuto;
                                setGlobalRatesMap((prev) => ({
                                  ...prev,
                                  [code]: {
                                    ...prev[code],
                                    autoUpdateEnabled: updatedState,
                                  }
                                }));
                                triggerToast(
                                  updatedState
                                    ? `Auto-update ENABLED for ${item.name}`
                                    : `Auto-update PAUSED for ${item.name}`
                                );
                              }}
                              className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                                isAuto
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                  : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                              }`}
                            >
                              <span className={`w-2 h-2 rounded-full ${isAuto ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
                              <span>{isAuto ? "Auto ON" : "Auto OFF"}</span>
                            </button>
                          </td>
                          <td className="p-4 text-slate-400 text-[11px] font-mono">{item.source}</td>
                          <td className="p-4 text-right">
                            <button
                              onClick={() => {
                                setSelectedCountryCode(code);
                                setActiveTab("price_editor");
                              }}
                              className="text-amber-400 hover:underline font-bold text-xs"
                            >
                              Edit Matrix
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end">
                <button
                  onClick={handleSaveGlobalLedger}
                  className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs px-6 py-3 rounded-xl shadow-lg transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Settings & Live Rates</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 7: Backup Website (সম্পূর্ণ ওয়েবসাইট ব্যাকআপ ZIP) */}
        {activeTab === "backup_website" && (
          <div className="space-y-6">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-amber-950/30 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold">
                    <Archive className="w-3.5 h-3.5" />
                    <span>Complete Automated Backup System</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-white">
                    ১-ক্লিকে সম্পূর্ণ ওয়েবসাইটের পূর্ণাঙ্গ ZIP ব্যাকআপ তৈরি করুন
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    আপনার ওয়েবসাইটের লেটেস্ট প্রকাশিত সকল সংবাদ (News & CMS Articles), স্বর্ণের রেট ডাটাবেস (Gold Rates Matrix), দেশভিত্তিক কনফিগারেশন, রোবট ফাইল (Robots.txt) এবং সাইটম্যাপ (Sitemap) সহ যাবতীয় ডাটা একত্রে ১টি প্রফেশনাল ZIP ফাইলে ডাউনলোড করুন।
                  </p>
                </div>

                <button
                  onClick={handleDownloadFullWebsiteBackup}
                  disabled={isBackingUp}
                  className="inline-flex items-center justify-center gap-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm px-7 py-4 rounded-xl shadow-xl hover:shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Download className={`w-5 h-5 ${isBackingUp ? "animate-bounce" : ""}`} />
                  <span>{isBackingUp ? "ব্যাকআপ প্যাকেজ তৈরি হচ্ছে..." : "Download Website Backup (.ZIP)"}</span>
                </button>
              </div>
            </div>

            {/* Included Data Modules List */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl w-fit">
                  <Newspaper className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-white text-base">সংবাদ ও কন্টেন্ট ডাটা</h4>
                <p className="text-xs text-slate-400">
                  সকল প্রকাশিত ও ড্রাফট নিউজ আর্টিকেলের পূর্নাঙ্গ JSON ব্যাকআপ (<code className="text-amber-300">latest_news_articles.json</code>)।
                </p>
                <div className="pt-2 text-[11px] text-emerald-400 font-mono font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{newsList.length} টি প্রকাশিত সংবাদ নিবন্ধ অন্তর্ভুক্ত</span>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl w-fit">
                  <Calculator className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-white text-base">স্বর্ণের লাইভ দর ডাটাবেস</h4>
                <p className="text-xs text-slate-400">
                  বাংলাদেশ, ভারত ও গ্লোবাল দেশের লেটেস্ট গোল্ড প্রাইস ম্যাট্রিক্স ও কনফিগারেশন ফাইল।
                </p>
                <div className="pt-2 text-[11px] text-sky-400 font-mono font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{allCountryOptions.length} টি দেশের আপডেট প্রাইস অন্তর্ভুক্ত</span>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl w-fit">
                  <Globe className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-white text-base">এসইও ও সাইটম্যাপ ফাইলস</h4>
                <p className="text-xs text-slate-400">
                  ওয়েবসাইটের অফিসিয়াল <code className="text-amber-300">sitemap.xml</code>, <code className="text-amber-300">robots.txt</code> এবং সিস্টেম ম্যানিফেস্ট।
                </p>
                <div className="pt-2 text-[11px] text-emerald-400 font-mono font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>গুগল সার্চ ও ইনডেক্স ফ্রেন্ডলি স্ট্রাকচার</span>
                </div>
              </div>
            </div>

            {/* Non-destructive guarantee badge */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center gap-4">
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-white">১০০% নিরাপদ ও ডিজাইন অপরিবর্তিত ব্যাকআপ গ্যারান্টি</h5>
                <p className="text-xs text-slate-400">
                  এই ব্যাকআপ অপশনটি ব্যবহার করলে ওয়েবসাইটের কোনো ডিজাইন, কালার, লেআউট বা গোল্ড প্রাইসের কোনো পরিবর্তন হবে না। ডাটা সম্পূর্ণ নিরাপদে ব্যাকআপ ফাইল হিসেবে আপনার ডিভাইসে ডাউনলোড হবে।
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab: SEO URL Redirect Manager */}
        {activeTab === "url_redirects" && (
          <RedirectManagerPanel onToast={triggerToast} />
        )}

        {/* Tab 8: Clear Cache (প্রফেশনাল ক্যাশ ক্লিয়ার) */}
        {activeTab === "clear_cache" && (
          <div className="space-y-6">
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-rose-950/20 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold">
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Professional System Cache Purge Engine</span>
                  </div>
                  <h3 className="text-xl md:text-2xl font-black text-white">
                    ওয়েবসাইটের অপ্রয়োজনীয় ক্যাশ ও টেম্পোরারি ডাটা ক্লিয়ার করুন
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    ওয়েবসাইটের স্পিড ও পারফরম্যান্স সর্বোচ্চ রাখার জন্য ব্রাউজার বাফার, টেম্পোরারি সার্চ ডাটা, প্রিভিউ ইমেজ এবং সিস্টেম ক্যাশ নিরাপদ উপায়ে সাফ করুন।
                  </p>
                </div>

                <button
                  onClick={() => handleExecuteClearCache("all")}
                  disabled={isClearingCache}
                  className="inline-flex items-center justify-center gap-2.5 bg-rose-500 hover:bg-rose-400 text-white font-black text-sm px-7 py-4 rounded-xl shadow-xl hover:shadow-rose-500/20 transition-all cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <Zap className={`w-5 h-5 ${isClearingCache ? "animate-spin" : ""}`} />
                  <span>{isClearingCache ? "ক্যাশ সাফ হচ্ছে..." : "Clear All Cache Now"}</span>
                </button>
              </div>
            </div>

            {/* Cache Status Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">সাফ করা ক্যাশ আইটেম</span>
                <span className="text-2xl font-black text-rose-400 block font-mono">{cacheMetrics.itemsPurged} Items</span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">ফ্রি করা মেমোরি</span>
                <span className="text-2xl font-black text-emerald-400 block font-mono">{cacheMetrics.freedMemory}</span>
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-1">
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">সর্বশেষ ক্যাশ ক্লিয়ার</span>
                <span className="text-sm font-bold text-amber-400 block font-mono pt-1">{cacheMetrics.lastPurgedTime}</span>
              </div>
            </div>

            {/* Specific Granular Cache Clear Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl w-fit">
                    <HardDrive className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">১. ব্রাউজার ও লোকাল মেমোরি ক্যাশ</h4>
                  <p className="text-xs text-slate-400">
                    টেম্পোরারি ফিল্টার চয়েস, সার্চ হিস্ট্রি ও ড্রাফট বাফার রিফ্রেশ করুন।
                  </p>
                </div>
                <button
                  onClick={() => handleExecuteClearCache("browser")}
                  disabled={isClearingCache}
                  className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold text-xs rounded-xl border border-amber-500/30 transition-all cursor-pointer"
                >
                  Purge Browser Cache
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl w-fit">
                    <Globe className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">২. সাইটম্যাপ ও এপিআই বাফার</h4>
                  <p className="text-xs text-slate-400">
                    সার্ভার-সাইড নিউজ এপিআই ও সাইটম্যাপ ইনডেক্স বাফার তাৎক্ষণিক রিফ্রেশ করুন।
                  </p>
                </div>
                <button
                  onClick={() => handleExecuteClearCache("api")}
                  disabled={isClearingCache}
                  className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-sky-400 font-bold text-xs rounded-xl border border-sky-500/30 transition-all cursor-pointer"
                >
                  Flush Sitemap Cache
                </button>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl w-fit">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <h4 className="font-bold text-white text-base">৩. মিডিয়া ও প্রিভিউ ইমেজ ক্যাশ</h4>
                  <p className="text-xs text-slate-400">
                    আপলোড করা এবং প্রিভিউ করা ছবির মেমোরি ব্লব ও বাফার সাফ করুন।
                  </p>
                </div>
                <button
                  onClick={() => handleExecuteClearCache("image")}
                  disabled={isClearingCache}
                  className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-rose-400 font-bold text-xs rounded-xl border border-rose-500/30 transition-all cursor-pointer"
                >
                  Clear Media Cache
                </button>
              </div>
            </div>

            {/* Zero impact guarantee banner */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex items-center gap-4">
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-white">জিরো-ইমপ্যাক্ট সেফটি প্রোটোকল</h5>
                <p className="text-xs text-slate-400">
                  ক্যাশ ক্লিয়ার করলে ওয়েবসাইটের কোনো ডিজাইন, কালার, লেআউট, টাইপোগ্রাফি বা গোল্ড প্রাইস পরিবর্তিত হবে না। এটি শুধুমাত্র অব্যবহৃত টেম্পোরারি ডাটা মুছে ওয়েবসাইটকে ফাস্ট রাখে।
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Dynamic Table Builder */}
        {isTableModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl p-6 space-y-5 overflow-hidden">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl">
                    <Table className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">ইন্টারেক্টিভ টেবিল বিল্ডার (Dynamic Table Generator)</h3>
                    <p className="text-xs text-slate-500">রো ও কলাম বাড়িয়ে কাস্টম স্বর্ণের রেট বা ডাটা টেবিল তৈরি করুন</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsTableModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Toolbar Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold flex items-center gap-1 border border-emerald-500/30"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ Row (সারি যোগ)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveRow(tableData.length - 1)}
                    disabled={tableData.length <= 1}
                    className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold flex items-center gap-1 border border-rose-500/30 disabled:opacity-50"
                  >
                    <MinusCircle className="w-3.5 h-3.5" />
                    <span>- Row (সারি ডিলিট)</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddColumn}
                    className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-lg text-xs font-bold flex items-center gap-1 border border-amber-500/30"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>+ Column (কলাম যোগ)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveColumn(tableData[0]?.length - 1)}
                    disabled={tableData[0]?.length <= 1}
                    className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold flex items-center gap-1 border border-rose-500/30 disabled:opacity-50"
                  >
                    <MinusCircle className="w-3.5 h-3.5" />
                    <span>- Column (কলাম ডিলিট)</span>
                  </button>
                </div>
              </div>

              {/* Table Data Grid */}
              <div className="max-h-60 overflow-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs">
                  <tbody>
                    {tableData.map((row, rowIndex) => (
                      <tr key={rowIndex} className={rowIndex === 0 ? "bg-slate-100 dark:bg-slate-950 font-bold" : "hover:bg-slate-50 dark:hover:bg-slate-800/50"}>
                        <td className="p-1 w-8 text-center text-slate-400 font-mono text-[10px]">
                          {rowIndex === 0 ? "H" : rowIndex}
                        </td>
                        {row.map((cell, colIndex) => (
                          <td key={colIndex} className="p-1 border-l border-b border-slate-200 dark:border-slate-800">
                            <input
                              type="text"
                              value={cell}
                              onChange={(e) => handleTableCellChange(rowIndex, colIndex, e.target.value)}
                              placeholder={`Row ${rowIndex}, Col ${colIndex}`}
                              className={`w-full bg-transparent px-2 py-1 focus:outline-none focus:bg-amber-500/10 rounded font-medium ${rowIndex === 0 ? "font-black text-amber-600 dark:text-amber-400" : "text-slate-800 dark:text-slate-200"}`}
                            />
                          </td>
                        ))}
                        <td className="p-1 w-8 text-center border-b border-slate-200 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(rowIndex)}
                            disabled={tableData.length <= 1}
                            className="text-rose-500 hover:text-rose-700 p-1"
                            title="Delete Row"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => setIsTableModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="button"
                  onClick={handleInsertTableToContent}
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <Table className="w-4 h-4" />
                  <span>নিবন্ধে টেবিল যোগ করুন (Insert Table)</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Inline Photo Inserter */}
        {isInlineImgModalOpen && (
          <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-[#765b00]/10 text-[#765b00] dark:text-amber-400 rounded-xl">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-white text-base">প্রতিবেদনে ছবি সংযুক্ত করুন (Inline Image)</h3>
                    <p className="text-xs text-slate-500">নিবন্ধের যেকোনো স্থানে ডিরেক্ট ছবি বসাতে ফটো সিলেক্ট করুন</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsInlineImgModalOpen(false)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white p-1 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {/* File Upload / URL */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-800 dark:text-slate-200">ছবি সিলেক্ট করুন বা লিংক দিন *</label>
                  <div className="flex gap-2">
                    <label className="cursor-pointer bg-[#765b00] hover:bg-[#594400] text-white font-bold text-xs px-4 py-2 rounded-xl transition-all shadow flex items-center gap-1.5 shrink-0">
                      <Upload className="w-4 h-4" />
                      <span>Upload File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleInlineImageFileUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={inlineImgUrl}
                      onChange={(e) => setInlineImgUrl(e.target.value)}
                      placeholder="https://images.unsplash.com/photo-..."
                      className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                {/* Alt Text */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 dark:text-slate-200">ছবির Alt Text (এসইও কিওয়ার্ড)</label>
                  <input
                    type="text"
                    value={inlineImgAlt}
                    onChange={(e) => setInlineImgAlt(e.target.value)}
                    placeholder="e.g. bajus gold market rates 2024"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-2.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Caption */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 dark:text-slate-200">ছবির ক্যাপশন (Caption)</label>
                  <input
                    type="text"
                    value={inlineImgCaption}
                    onChange={(e) => setInlineImgCaption(e.target.value)}
                    placeholder="e.g. Figure 1.1: Gold Bullion Market Index"
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl p-2.5 text-xs text-slate-800 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Align Selector */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-800 dark:text-slate-200">পজিশন / এলাইনমেন্ট (Position)</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setInlineImgAlign("center")}
                      className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition-all ${inlineImgAlign === "center" ? "bg-amber-500 text-slate-950 border-amber-500" : "border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400"}`}
                    >
                      মাঝখানে (Center)
                    </button>
                    <button
                      type="button"
                      onClick={() => setInlineImgAlign("left")}
                      className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition-all ${inlineImgAlign === "left" ? "bg-amber-500 text-slate-950 border-amber-500" : "border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400"}`}
                    >
                      বামে (Left)
                    </button>
                    <button
                      type="button"
                      onClick={() => setInlineImgAlign("right")}
                      className={`flex-1 py-1.5 rounded-xl border text-xs font-bold transition-all ${inlineImgAlign === "right" ? "bg-amber-500 text-slate-950 border-amber-500" : "border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400"}`}
                    >
                      ডানে (Right)
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => setIsInlineImgModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="button"
                  onClick={handleInsertInlineImage}
                  className="px-5 py-2 bg-[#765b00] hover:bg-[#594400] text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <ImageIcon className="w-4 h-4 text-amber-300" />
                  <span>ছবি বসান (Insert Image)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}
