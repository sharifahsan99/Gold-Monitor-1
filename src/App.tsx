import React, { useState, useEffect } from "react";
import { initGlobal24HourAutoSyncScheduler, fetchGlobalCountryRatesFromApi, startLiveRatesRealtimeSync } from "./lib/goldPriceSync";
import { fetchNewsArticlesFromApi, getLocalNewsArticles, startLiveNewsRealtimeSync, subscribeNewsUpdates, NewsArticleItem } from "./lib/newsStore";
import { slugifyTitle } from "./lib/cmsStore";
import { isAdminAuthenticated, subscribeAdminAuth } from "./lib/adminAuth";
import {
  SUPPORTED_COUNTRY_GEO_MAP,
  CountryGeoConfig,
  isRootOrGeneralPricePath,
  resolveSearchQueryToCountry,
  getManualCountryOverride,
  setManualCountryOverride,
} from "./lib/geoRouter";
import SEOHead from "./components/SEOHead";
import AdminLogin from "./components/AdminLogin";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import MobileDashboard from "./components/MobileDashboard";
import AutomationManager from "./components/AutomationManager";
import DashboardOverview from "./components/DashboardOverview";
import GoldCalculator from "./components/GoldCalculator";
import MarketNews from "./components/MarketNews";
import GoldPriceManager from "./components/GoldPriceManager";
import PricesByCountry from "./components/PricesByCountry";
import BangladeshGoldPrice from "./components/BangladeshGoldPrice";
import IndiaGoldPrice from "./components/IndiaGoldPrice";
import GoldPricesPage from "./components/GoldPricesPage";
import CountryGoldPricePage from "./components/CountryGoldPricePage";
import USGoldPricePage from "./components/USGoldPricePage";
import NotFoundPage from "./components/NotFoundPage";
import AboutUs from "./components/AboutUs";
import ContactUs from "./components/ContactUs";
import PrivacyPolicy from "./components/PrivacyPolicy";
import TermsAndConditions from "./components/TermsAndConditions";
import GoldPriceHistoryPage from "./components/GoldPriceHistoryPage";

type ScreenId = string;

const SCREEN_TO_COUNTRY: Record<string, { code: string; name: string }> = Object.values(
  SUPPORTED_COUNTRY_GEO_MAP
).reduce((acc, c) => {
  acc[c.screenId] = { code: c.code, name: c.name };
  return acc;
}, {} as Record<string, { code: string; name: string }>);

function resolveScreenFromLocation(pathnameInput: string, fullUrlInput: string): ScreenId {
  const pathname = (pathnameInput || "/").toLowerCase();
  const cleanPathname = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname || "/";
  const path = (fullUrlInput || "/").toLowerCase();

  if (cleanPathname === "/gold-calculator") return "calculator";
  if (cleanPathname === "/uk-gold-price") return "uk";
  if (cleanPathname === "/gold-news") return "news";
  if (cleanPathname === "/" || cleanPathname === "" || cleanPathname === "/gold-prices") return "prices";
  if (cleanPathname === "/news" || cleanPathname.startsWith("/news/")) return "news";
  if (cleanPathname === "/calculator" || cleanPathname.includes("calculator")) return "calculator";
  if (cleanPathname === "/gold-price-history" || cleanPathname === "/history" || cleanPathname.includes("gold-price-history")) return "history";
  if (cleanPathname === "/countries" || cleanPathname.startsWith("/countries/")) return "countries";
  if (cleanPathname === "/about") return "about";
  if (cleanPathname === "/contact" || cleanPathname === "/contact-us") return "contact";
  if (cleanPathname === "/privacy") return "privacy";
  if (cleanPathname === "/terms-and-conditions" || cleanPathname === "/terms-of-service" || cleanPathname === "/terms") return "terms_and_conditions";
  if (path.includes("manual-price") || path.includes("price-editor") || path.includes("manual_price")) return "manual_price";
  if (path.includes("price-manager") || path.includes("price_manager")) return "price_manager";
  if (cleanPathname === "/login") return "login";
  if (cleanPathname === "/dashboard") return "dashboard";
  if (cleanPathname === "/analytics") return "analytics";
  if (cleanPathname === "/mobile") return "mobile";
  if (cleanPathname === "/automation") return "automation";
  if (cleanPathname === "/404" || cleanPathname === "/not-found") return "not_found";

  const countries = Object.values(SUPPORTED_COUNTRY_GEO_MAP);

  // 1. Exact path / exact alias match across all 59 countries (prevents cyprUS->US and UKraine->UK collisions)
  const exactCountry = countries.find((c) => {
    const cPath = c.path.toLowerCase().replace(/\/+$/, "");
    const cScreenSlug = c.screenId.toLowerCase().replace(/_/g, "-");
    const cNameSlug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const cCode = c.code.toLowerCase();
    return (
      cleanPathname === cPath ||
      cleanPathname === `/${cScreenSlug}` ||
      cleanPathname === `/${cScreenSlug}-gold-price` ||
      cleanPathname === `/${cNameSlug}-gold-price` ||
      cleanPathname === `/gold-price-${cNameSlug}` ||
      cleanPathname === `/gold-price-in-${cNameSlug}` ||
      cleanPathname === `/${cCode}-gold-price` ||
      cleanPathname === `/gold-price-${cCode}`
    );
  });
  if (exactCountry) return exactCountry.screenId;

  // 2. Boundary-safe token fallback (longest first)
  const sortedByLength = [...countries].sort((a, b) => b.name.length - a.name.length);
  const boundaryCountry = sortedByLength.find((c) => {
    const cPathSlug = c.path.toLowerCase().replace(/^\//, "").replace(/\/+$/, "");
    const cNameSlug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const escapedSlug = cPathSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const escapedName = cNameSlug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return (
      new RegExp(`(^|[/-])${escapedSlug}([/-]|$)`).test(cleanPathname) ||
      new RegExp(`(^|[/-])${escapedName}([/-]|$)`).test(cleanPathname)
    );
  });
  if (boundaryCountry) return boundaryCountry.screenId;

  return "not_found";
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>(() => {
    if (typeof window === "undefined") return "prices";
    return resolveScreenFromLocation(
      window.location.pathname,
      window.location.pathname + window.location.search + window.location.hash
    );
  });
  const [currentPathname, setCurrentPathname] = useState<string>(() =>
    typeof window !== "undefined" ? window.location.pathname : "/"
  );
  const [newsArticles, setNewsArticles] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());
  const [hasLoadedServerNews, setHasLoadedServerNews] = useState<boolean>(false);
  const [geoCountryConfig, setGeoCountryConfig] = useState<CountryGeoConfig | null>(null);

  // Hydrate live rates and news from central server on mount for multi-device sync
  useEffect(() => {
    let isMounted = true;
    const currentPath = window.location.pathname;

    // Fetch authoritative server rates & published news for mobile & desktop sync
    fetchGlobalCountryRatesFromApi().catch((e) => console.warn("Initial rates fetch error:", e));
    fetchNewsArticlesFromApi()
      .then((list) => {
        if (isMounted) setNewsArticles(list);
      })
      .catch((e) => console.warn("Initial news fetch error:", e))
      .finally(() => {
        if (isMounted) setHasLoadedServerNews(true);
      });

    const unsubNews = subscribeNewsUpdates((updated) => {
      if (isMounted) setNewsArticles(updated);
    });
    const unsubLiveRates = startLiveRatesRealtimeSync();
    const unsubLiveNews = startLiveNewsRealtimeSync();

    // Handle search query target (e.g. ?q=usa+gold+price or ?country=US)
    const searchTargetCode = resolveSearchQueryToCountry(window.location.search);
    if (searchTargetCode && SUPPORTED_COUNTRY_GEO_MAP[searchTargetCode]) {
      const target = SUPPORTED_COUNTRY_GEO_MAP[searchTargetCode];
      setCurrentScreen(target.screenId as ScreenId);
      setGeoCountryConfig(target);
      if (window.location.pathname !== target.path) {
        window.history.replaceState({}, "", target.path);
        setCurrentPathname(target.path);
      }
      return () => {
        isMounted = false;
        unsubNews();
      };
    }

    // Check if user previously chose a manual country preference
    const manualOverride = getManualCountryOverride();
    if (manualOverride && SUPPORTED_COUNTRY_GEO_MAP[manualOverride]) {
      const target = SUPPORTED_COUNTRY_GEO_MAP[manualOverride];
      setGeoCountryConfig(target);
    }

    return () => {
      isMounted = false;
      unsubNews();
      unsubLiveRates();
      unsubLiveNews();
    };
  }, []);

  // Initialize dark mode from localStorage or system preferences on mount
  useEffect(() => {
    const cleanupScheduler = initGlobal24HourAutoSyncScheduler();

    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "dark" || (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }

    return () => {
      cleanupScheduler();
    };
  }, []);

  const [isAdminAuthed, setIsAdminAuthed] = useState<boolean>(() => isAdminAuthenticated());

  useEffect(() => {
    return subscribeAdminAuth((authed) => {
      setIsAdminAuthed(authed);
    });
  }, []);

  // Sync state with URL pathname to behave like a real router without hashes
  useEffect(() => {
    const handleLocationChange = () => {
      // Check for ?p= query parameter from static 404 fallback (strictly internal relative paths only)
      const searchParams = new URLSearchParams(window.location.search);
      const redirectPath = searchParams.get("p");
      if (redirectPath) {
        try {
          const decoded = decodeURIComponent(redirectPath);
          if (decoded.startsWith("/") && !decoded.startsWith("//")) {
            window.history.replaceState({}, "", decoded);
          }
        } catch {
          // ignore invalid redirect parameter
        }
      }

      const rawPath = window.location.pathname + window.location.search + window.location.hash;
      const pathname = window.location.pathname.toLowerCase();

      if (pathname === "/gold-calculator" || pathname === "/gold-calculator/") {
        window.history.replaceState({}, "", "/calculator");
        setCurrentPathname("/calculator");
        setCurrentScreen("calculator");
      } else if (pathname === "/uk-gold-price" || pathname === "/uk-gold-price/") {
        window.history.replaceState({}, "", "/united-kingdom-gold-price");
        setCurrentPathname("/united-kingdom-gold-price");
        setCurrentScreen("uk");
      } else if (pathname === "/gold-news" || pathname === "/gold-news/") {
        window.history.replaceState({}, "", "/news");
        setCurrentPathname("/news");
        setCurrentScreen("news");
      } else {
        setCurrentPathname(window.location.pathname);
        setCurrentScreen(resolveScreenFromLocation(window.location.pathname, rawPath));
      }

      // If a hash was present in URL, strip it out cleanly
      if (window.location.hash) {
        window.history.replaceState({}, "", window.location.pathname);
      }
    };

    handleLocationChange();
    window.addEventListener("popstate", handleLocationChange);
    window.addEventListener("gm-location-change", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
      window.removeEventListener("gm-location-change", handleLocationChange);
    };
  }, []);

  // Sync active admin URL redirect rules for client-side navigation fallback
  useEffect(() => {
    let activeRules: Array<{ sourcePath: string; targetUrl: string; statusCode: number; matchTrailingSlash: boolean }> = [];

    const applyMatchingRedirect = (rules: typeof activeRules) => {
      if (!rules || rules.length === 0) return;
      const rawPath = window.location.pathname.toLowerCase();
      const noTrailing = rawPath.length > 1 ? rawPath.replace(/\/+$/, "") : rawPath;
      const matched = rules.find((r) => (r.matchTrailingSlash ? noTrailing === r.sourcePath : rawPath === r.sourcePath));
      if (!matched) return;
      if (matched.statusCode === 410) {
        setCurrentScreen("not_found");
        return;
      }
      if (matched.targetUrl && matched.targetUrl.startsWith("/") && !matched.targetUrl.startsWith("//")) {
        window.history.replaceState({}, "", matched.targetUrl);
        setCurrentPathname(matched.targetUrl);
        setCurrentScreen(resolveScreenFromLocation(matched.targetUrl, matched.targetUrl));
      } else if (matched.targetUrl && /^https?:\/\//i.test(matched.targetUrl)) {
        window.location.replace(matched.targetUrl);
      }
    };

    const loadRedirects = () => {
      fetch("/api/redirects/active")
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.rules)) {
            activeRules = data.rules;
            applyMatchingRedirect(activeRules);
          }
        })
        .catch(() => {});
    };

    loadRedirects();
    const onRulesUpdated = () => loadRedirects();
    const onLocationCheck = () => applyMatchingRedirect(activeRules);
    window.addEventListener("gm-redirects-updated", onRulesUpdated);
    window.addEventListener("popstate", onLocationCheck);
    window.addEventListener("gm-location-change", onLocationCheck);
    return () => {
      window.removeEventListener("gm-redirects-updated", onRulesUpdated);
      window.removeEventListener("popstate", onLocationCheck);
      window.removeEventListener("gm-location-change", onLocationCheck);
    };
  }, []);

  const getPathForScreen = (screenId: ScreenId): string => {
    switch (screenId) {
      case "prices":
        return "/";
      case "countries":
        return "/countries";
      case "calculator":
        return "/calculator";
      case "history":
        return "/gold-price-history/";
      case "news":
        return typeof window !== "undefined" && window.location.pathname.startsWith("/news/") && window.location.pathname.length > 6
          ? window.location.pathname
          : "/news";
      case "about":
        return "/about/";
      case "contact":
        return "/contact-us";
      case "privacy":
        return "/privacy";
      case "terms_and_conditions":
      case "terms":
        return "/terms-and-conditions";
      case "login":
        return "/login";
      case "dashboard":
        return "/dashboard";
      case "analytics":
        return "/analytics";
      case "mobile":
        return "/mobile";
      case "automation":
        return "/automation";
      case "price_manager":
        return "/price-manager";
      case "manual_price":
        return "/manual-price";
      case "not_found":
      case "404":
        return "/404";
      default: {
        const countryMatch = Object.values(SUPPORTED_COUNTRY_GEO_MAP).find((c) => c.screenId === screenId);
        if (countryMatch) return countryMatch.path;
        return "/";
      }
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentScreen]);

  const handleScreenChange = (screenId: ScreenId, customPath?: string) => {
    setCurrentScreen(screenId);
    window.scrollTo(0, 0);
    if (customPath) {
      if (window.location.pathname !== customPath) {
        window.history.pushState({}, "", customPath);
      }
      setCurrentPathname(customPath);
    } else {
      const activePath = window.location.pathname;
      // If navigating to news and already on an article slug (e.g. /news/slug), don't overwrite it with /news
      if (screenId === "news" && activePath.startsWith("/news/") && activePath.length > 6) {
        setCurrentPathname(activePath);
      } else {
        const targetPath = getPathForScreen(screenId);
        if (window.location.pathname !== targetPath) {
          window.history.pushState({}, "", targetPath);
        }
        setCurrentPathname(targetPath);
      }
    }
    // Record user deliberate choice so auto-redirect doesn't override manual selection
    if (SCREEN_TO_COUNTRY[screenId]) {
      setManualCountryOverride(SCREEN_TO_COUNTRY[screenId].code);
    }
  };

  // Callback to handle logins/navs
  const handleLoginSuccess = () => {
    setIsAdminAuthed(true);
    const adminScreens = new Set(["dashboard", "analytics", "mobile", "automation", "price_manager", "manual_price"]);
    if (adminScreens.has(currentScreen)) {
      return;
    }
    handleScreenChange("dashboard");
  };

  const renderScreen = () => {
    const protectedAdminScreens = new Set([
      "dashboard",
      "analytics",
      "mobile",
      "automation",
      "price_manager",
      "manual_price",
    ]);

    if (protectedAdminScreens.has(currentScreen) && !isAdminAuthed && !isAdminAuthenticated()) {
      return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
    }

    switch (currentScreen) {
      case "prices":
        return <GoldPricesPage onNavigateToScreen={handleScreenChange} />;
      case "countries":
        return <PricesByCountry onNavigateToScreen={handleScreenChange} />;
      case "calculator":
        return <GoldCalculator onNavigateToScreen={handleScreenChange} />;
      case "history":
        return <GoldPriceHistoryPage onNavigateToScreen={handleScreenChange} />;
      case "news":
        return <MarketNews onNavigateToScreen={handleScreenChange} />;
      case "about":
        return <AboutUs onNavigateToScreen={handleScreenChange} />;
      case "contact":
        return <ContactUs onNavigateToScreen={handleScreenChange} />;
      case "privacy":
        return <PrivacyPolicy onNavigateToScreen={handleScreenChange} />;
      case "terms_and_conditions":
      case "terms":
        return <TermsAndConditions onNavigateToScreen={handleScreenChange} />;
      case "login":
        return <AdminLogin onLoginSuccess={handleLoginSuccess} />;
      case "dashboard":
        return <DashboardOverview onNavigateToScreen={handleScreenChange} />;
      case "analytics":
        return <AnalyticsDashboard onNavigateToScreen={handleScreenChange} />;
      case "mobile":
        return <MobileDashboard onNavigateToScreen={handleScreenChange} />;
      case "automation":
        return <AutomationManager onNavigateToScreen={handleScreenChange} />;
      case "price_manager":
        return <GoldPriceManager onNavigateToScreen={handleScreenChange} />;
      case "manual_price":
        return <DashboardOverview onNavigateToScreen={handleScreenChange} initialTab="price_editor" />;
      case "bangladesh":
        return <CountryGoldPricePage countryCode="BD" onNavigateToScreen={handleScreenChange} />;
      case "india":
        return <CountryGoldPricePage countryCode="IN" onNavigateToScreen={handleScreenChange} />;
      case "usa":
      case "us":
        return <USGoldPricePage onNavigateToScreen={handleScreenChange} />;
      case "not_found":
      case "404":
        return <NotFoundPage onNavigateToScreen={handleScreenChange} />;
      default: {
        const countryConfig = Object.values(SUPPORTED_COUNTRY_GEO_MAP).find((c) => c.screenId === currentScreen);
        if (countryConfig) {
          if (countryConfig.code === "US" || countryConfig.screenId === "usa") {
            return <USGoldPricePage onNavigateToScreen={handleScreenChange} />;
          }
          return <CountryGoldPricePage countryCode={countryConfig.code} onNavigateToScreen={handleScreenChange} />;
        }
        return <NotFoundPage onNavigateToScreen={handleScreenChange} />;
      }
    }
  };

  const activeCountryMeta = SCREEN_TO_COUNTRY[currentScreen];

  // Derive active news article SEO metadata when viewing /news/<slug>
  const newsSeoProps = React.useMemo(() => {
    if (currentScreen !== "news") return {};
    const cleanPath = (currentPathname || "").replace(/\/+$/, "");
    if (!cleanPath.startsWith("/news/") || cleanPath.length <= 6) {
      return { customPath: "/news" };
    }
    const slug = decodeURIComponent(cleanPath.replace(/^\/news\//, "")).trim();
    const targetLower = slug.toLowerCase();
    const targetNorm = slugifyTitle(slug);
    const matched = newsArticles.find(
      (a) =>
        a.slug === slug ||
        a.id === slug ||
        a.id.toLowerCase() === targetLower ||
        (a.slug && a.slug.toLowerCase() === targetLower) ||
        (a.slug && slugifyTitle(a.slug) === targetNorm) ||
        slugifyTitle(a.title) === targetLower ||
        slugifyTitle(a.title) === targetNorm
    );
    if (matched) {
      const canonicalSlug = matched.slug || slug;
      return {
        articleTitle: matched.title,
        articleDate: matched.date,
        articleSlug: canonicalSlug,
        articleDescription: matched.excerpt,
        articleImage: matched.imageUrl,
        articleAuthor: matched.author,
        customPath: `/news/${canonicalSlug}`,
        isArticleMissing: false,
      };
    }
    return {
      articleSlug: slug,
      customPath: `/news/${slug}`,
      isArticleMissing: hasLoadedServerNews,
    };
  }, [currentScreen, currentPathname, newsArticles, hasLoadedServerNews]);

  return (
    <div className="relative min-h-screen">
      {/* Enterprise SEO Head & Meta Management with Multi-Country Geo Targets */}
      <SEOHead
        screenId={currentScreen}
        countryCode={activeCountryMeta?.code}
        countryName={activeCountryMeta?.name}
        articleTitle={newsSeoProps.articleTitle}
        articleDate={newsSeoProps.articleDate}
        articleSlug={newsSeoProps.articleSlug}
        articleDescription={newsSeoProps.articleDescription}
        articleImage={newsSeoProps.articleImage}
        articleAuthor={newsSeoProps.articleAuthor}
        customPath={newsSeoProps.customPath}
        isArticleMissing={newsSeoProps.isArticleMissing}
      />

      {/* Dynamic Screen View */}
      <div className="w-full min-h-screen">{renderScreen()}</div>
    </div>
  );
}
