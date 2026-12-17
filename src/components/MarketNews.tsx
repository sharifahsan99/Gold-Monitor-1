import React, { useState, useEffect } from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import Breadcrumb from "./Breadcrumb";
import FullNewsArticleModal from "./FullNewsArticleModal";
import { fetchNewsArticlesFromApi, getLocalNewsArticles, subscribeNewsUpdates, NewsArticleItem, cleanArticleHtml } from "../lib/newsStore";
import { slugifyTitle } from "../lib/cmsStore";

interface MarketNewsProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function MarketNews({ onNavigateToScreen }: MarketNewsProps) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedCountry, setSelectedCountry] = useState("All");
  const [emailInput, setEmailInput] = useState("");
  const [newsList, setNewsList] = useState<NewsArticleItem[]>(() => getLocalNewsArticles());
  const [toast, setToast] = useState<string | null>(null);
  const getRequestedSlug = (): string => {
    if (typeof window === "undefined") return "";
    const pathname = window.location.pathname;
    const searchParams = new URLSearchParams(window.location.search);
    const paramArticle = searchParams.get("article") || searchParams.get("id");
    if (pathname.startsWith("/news/") && pathname.length > 6) {
      return decodeURIComponent(pathname.replace(/^\/news\//, "")).replace(/\/$/, "");
    }
    if (paramArticle) {
      return decodeURIComponent(paramArticle);
    }
    return "";
  };

  const [requestedSlug, setRequestedSlug] = useState<string>(() => getRequestedSlug());
  const [hasLoadedServerNews, setHasLoadedServerNews] = useState<boolean>(false);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticleItem | null>(() => {
    const slugFromUrl = getRequestedSlug();
    if (slugFromUrl) {
      const articles = getLocalNewsArticles();
      return (
        articles.find(
          (a) =>
            a.slug === slugFromUrl ||
            a.id === slugFromUrl ||
            a.id.toLowerCase() === slugFromUrl.toLowerCase() ||
            (a.slug && a.slug.toLowerCase() === slugFromUrl.toLowerCase()) ||
            slugifyTitle(a.title) === slugFromUrl.toLowerCase()
        ) || null
      );
    }
    return null;
  });

  const COUNTRY_OPTIONS = [
    { code: "All", name: "All Countries" },
    { code: "BD", name: "Bangladesh" },
    { code: "IN", name: "India" },
    { code: "US", name: "United States" },
    { code: "AE", name: "UAE (Dubai)" },
    { code: "SA", name: "Saudi Arabia" },
    { code: "GB", name: "United Kingdom" },
    { code: "CA", name: "Canada" },
    { code: "AU", name: "Australia" },
    { code: "SG", name: "Singapore" },
    { code: "MY", name: "Malaysia" },
    { code: "PK", name: "Pakistan" },
    { code: "QA", name: "Qatar" },
    { code: "KW", name: "Kuwait" },
    { code: "OM", name: "Oman" },
    { code: "BH", name: "Bahrain" },
    { code: "JP", name: "Japan" },
    { code: "GLOBAL", name: "Global Markets" },
  ];

  // Sync article selection from URL slug or search param on load and popstate
  useEffect(() => {
    const syncArticleFromUrl = (articles: NewsArticleItem[]) => {
      const slugFromUrl = getRequestedSlug();
      setRequestedSlug(slugFromUrl);

      if (slugFromUrl) {
        const matched = articles.find(
          (a) =>
            a.slug === slugFromUrl ||
            a.id === slugFromUrl ||
            a.id.toLowerCase() === slugFromUrl.toLowerCase() ||
            (a.slug && a.slug.toLowerCase() === slugFromUrl.toLowerCase()) ||
            slugifyTitle(a.title) === slugFromUrl.toLowerCase()
        );
        if (matched) {
          setSelectedArticle(matched);
          document.title = `${matched.title} | GoldMonitor News`;
          return;
        }
        setSelectedArticle(null);
        return;
      }

      setSelectedArticle(null);
      document.title = "Gold Market News & Analysis - Global Metal Updates | GoldMonitor";
    };

    fetchNewsArticlesFromApi()
      .then((list) => {
        setNewsList(list);
        syncArticleFromUrl(list);
      })
      .finally(() => {
        setHasLoadedServerNews(true);
      });

    const unsubscribe = subscribeNewsUpdates((updated) => {
      setNewsList(updated);
      syncArticleFromUrl(updated);
    });

    const handlePopState = () => {
      syncArticleFromUrl(getLocalNewsArticles());
    };

    window.addEventListener("popstate", handlePopState);
    return () => {
      unsubscribe();
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(null);
    }, 3000);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    triggerToast(`Success! Subscription confirmed for ${emailInput}.`);
    setEmailInput("");
  };

  // Open article on full dedicated view and update URL
  const handleOpenArticle = (art: NewsArticleItem) => {
    const articleSlug = art.slug || art.id;
    setRequestedSlug(articleSlug);
    setSelectedArticle(art);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.title = `${art.title} | GoldMonitor News`;

    const targetUrl = `/news/${articleSlug}`;
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
      window.dispatchEvent(new Event("gm-location-change"));
    }
  };

  const getArticleUrl = (art: NewsArticleItem) => `/news/${art.slug || art.id}`;

  const handleArticleClick = (e: React.MouseEvent<HTMLAnchorElement>, art: NewsArticleItem) => {
    // If middle click or modifier keys pressed (Ctrl, Cmd, Shift, Alt), allow native browser new tab action
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    handleOpenArticle(art);
  };

  // Return to all news list view
  const handleBackToNewsList = () => {
    setRequestedSlug("");
    setSelectedArticle(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.title = "Gold Market News & Analysis - Global Metal Updates | GoldMonitor";

    if (window.location.pathname !== "/news") {
      window.history.pushState({}, "", "/news");
      window.dispatchEvent(new Event("gm-location-change"));
    }
  };

  const handleCopyArticleLink = () => {
    if (typeof window !== "undefined" && selectedArticle) {
      const fullUrl = `${window.location.origin}/news/${selectedArticle.slug || selectedArticle.id}`;
      navigator.clipboard.writeText(fullUrl);
      triggerToast("Article link copied to clipboard!");
    } else if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      triggerToast("Link copied to clipboard!");
    }
  };

  const categories = ["All", "Market Analysis", "Exclusive Analysis", "Currency Impact", "Retail Demand", "Reserve Policy", "Exploration"];

  const filteredArticles = newsList.filter((n) => {
    const matchesCategory =
      selectedCategory === "All" ||
      n.category.toLowerCase().includes(selectedCategory.toLowerCase());

    if (!matchesCategory) return false;

    if (selectedCountry === "All") return true;

    const targetList = (n.targetCountries || [n.region || "GLOBAL"]).map((c) =>
      c.toUpperCase()
    );
    const selCode = selectedCountry.toUpperCase();
    const selObj = COUNTRY_OPTIONS.find((co) => co.code === selectedCountry);
    const selName = selObj ? selObj.name.toUpperCase() : "";

    return targetList.some(
      (tc) =>
        tc === selCode ||
        (selName && tc.includes(selName)) ||
        (selName && selName.includes(tc)) ||
        (selCode === "GLOBAL" && (tc === "GLOBAL" || tc === "GLOBAL MARKETS"))
    );
  });

  const featuredHeroArticle = (selectedCategory === "All" && selectedCountry === "All") ? newsList[0] : null;

  // Dynamically extract the last 3 published news articles for the top Breaking News ticker
  const latest3PublishedNews = [...newsList]
    .sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
        return timeB - timeA;
      }
      return 0;
    })
    .slice(0, 3);

  const renderBreakingTickerContent = () => {
    if (!latest3PublishedNews || latest3PublishedNews.length === 0) {
      return <span className="mr-8">LATEST GOLD & BULLION MARKET NEWS UPDATES</span>;
    }

    // Duplicate list items to create a seamless continuous marquee loop
    const tickerItems = [...latest3PublishedNews, ...latest3PublishedNews];

    return tickerItems.map((art, idx) => (
      <React.Fragment key={`${art.id}-ticker-${idx}`}>
        <a
          href={getArticleUrl(art)}
          onClick={(e) => handleArticleClick(e, art)}
          className="mr-3 hover:text-amber-400 hover:underline cursor-pointer transition-colors font-mono font-bold text-white/95 inline-block"
          title={`Click to read: ${art.title}`}
        >
          {art.title.toUpperCase()}
        </a>
        <span className="mr-5 text-amber-500/80 font-bold">•</span>
      </React.Fragment>
    ));
  };

  // --------------------------------------------------------------------------
  // RENDER DEDICATED FULL NEWS ARTICLE PAGE VIEW (WHEN AN ARTICLE IS SELECTED)
  // --------------------------------------------------------------------------
  if (selectedArticle) {
    // Find related articles in the same category or target country
    const targetCountries = selectedArticle.targetCountries || [selectedArticle.region || "GLOBAL"];
    const relatedArticles = newsList
      .filter((a) => {
        if (a.id === selectedArticle.id) return false;
        const catMatch = a.category.toLowerCase() === selectedArticle.category.toLowerCase();
        const countryMatch = a.targetCountries?.some((c) => targetCountries.includes(c));
        return catMatch || countryMatch;
      })
      .slice(0, 6);

    return (
      <div className="bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans min-h-screen pb-16">
        {/* Toast Notice */}
        {toast && (
          <div className="fixed top-20 right-6 z-50 bg-slate-900 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border border-amber-500/20 animate-in fade-in slide-in-from-top-4">
            <span className="material-symbols-outlined text-amber-400">info</span>
            <span className="font-semibold text-sm">{toast}</span>
          </div>
        )}

        {/* Top Navbar */}
        <HeaderNavbar activeScreen="news" onNavigateToScreen={onNavigateToScreen} />

        {/* Breaking News Ticker below menu bar */}
        <div className="w-full bg-slate-950 h-10 flex items-center px-4 overflow-hidden border-t border-b border-white/10 relative">
          <span className="bg-[#a88523] text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded mr-4 shrink-0 flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
            BREAKING
          </span>
          <div className="flex-grow overflow-hidden text-white/80 font-mono text-[10px] uppercase">
            <div className="whitespace-nowrap inline-block animate-marquee pl-4">
              {renderBreakingTickerContent()}
            </div>
          </div>
        </div>

        <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-3 sm:space-y-6">
          {/* Breadcrumb Navigation & Back to News List */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-zinc-800 pb-2">
            <Breadcrumb
              onNavigateToScreen={onNavigateToScreen}
              items={[
                { label: "Home", screen: "prices" },
                { label: "News", onClick: handleBackToNewsList },
                { label: selectedArticle.title, isCurrent: true }
              ]}
            />

            <button
              onClick={handleBackToNewsList}
              className="flex items-center gap-1 px-2.5 py-1 bg-white dark:bg-zinc-850 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-xl transition-all cursor-pointer shadow-xs border border-slate-200 dark:border-zinc-700 shrink-0"
            >
              <span className="material-symbols-outlined text-xs sm:text-sm">arrow_back</span>
              <span>All News</span>
            </button>
          </div>

          {/* Dedicated Full Article Container */}
          <article className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-3xl border border-slate-200/90 dark:border-zinc-800 p-3 sm:p-8 md:p-10 shadow-xs space-y-3 sm:space-y-5 max-w-4xl mx-auto">
            {/* Header Metadata */}
            <div className="space-y-2 sm:space-y-3">
              <div className="flex items-center gap-2">
                <span className="bg-amber-500/10 text-[#765b00] dark:text-amber-400 font-bold text-[10px] sm:text-xs uppercase px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full tracking-wider font-mono">
                  {selectedArticle.category || "Bullion News"}
                </span>
              </div>

              <h1 className="font-display font-extrabold sm:font-black text-lg sm:text-2xl md:text-3xl text-slate-900 dark:text-white leading-snug sm:leading-tight tracking-tight">
                {selectedArticle.title}
              </h1>

              <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 sm:py-2.5 border-y border-slate-100 dark:border-zinc-800 text-[11px] sm:text-xs text-secondary font-mono">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 font-bold flex items-center justify-center text-[11px] sm:text-xs shadow-inner shrink-0">
                    {selectedArticle.author ? selectedArticle.author.charAt(0) : "G"}
                  </div>
                  <div>
                    <div className="font-bold text-on-surface dark:text-white leading-tight text-xs sm:text-sm">{selectedArticle.author || "Shariful Islam"}</div>
                    <div className="text-[9px] sm:text-[10px] text-amber-600 dark:text-amber-400 font-semibold leading-none">Digital Marketer & Content Writer</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 text-slate-500 dark:text-zinc-400 text-[10px] sm:text-xs">
                  <span>📅 {selectedArticle.date}</span>
                  <span>⏱️ {selectedArticle.readTime}</span>
                  {selectedArticle.views && <span>👁️ {selectedArticle.views} views</span>}
                </div>
              </div>
            </div>

            {/* Featured Hero Image */}
            {selectedArticle.imageUrl && (
              <div className="rounded-lg sm:rounded-2xl overflow-hidden border border-border-subtle dark:border-zinc-800 shadow-sm bg-slate-100 dark:bg-zinc-800">
                <img
                  src={selectedArticle.imageUrl}
                  alt={selectedArticle.imageAlt || selectedArticle.title}
                  title={selectedArticle.imageTitle || selectedArticle.title}
                  className="w-full max-h-[220px] sm:max-h-[450px] object-cover"
                />
                {selectedArticle.imageCaption && (
                  <div className="p-1.5 sm:p-2.5 bg-slate-50 dark:bg-zinc-800/80 text-center text-[10px] sm:text-xs text-secondary italic border-t border-slate-100 dark:border-zinc-800">
                    {selectedArticle.imageCaption}
                  </div>
                )}
              </div>
            )}

            {/* Excerpt Summary Box */}
            {selectedArticle.excerpt && (
              <div className="p-2.5 sm:p-4 bg-amber-500/10 border-l-3 sm:border-l-4 border-amber-500 rounded-r-lg sm:rounded-r-xl text-on-surface dark:text-amber-200 text-xs sm:text-sm font-medium italic leading-snug sm:leading-relaxed my-1.5 sm:my-2">
                "{selectedArticle.excerpt}"
              </div>
            )}

            {/* Main Article Content (Professional tight editorial formatting with zero bloated gaps) */}
            <div
              className="prose dark:prose-invert max-w-none text-slate-800 dark:text-zinc-200 text-[14px] sm:text-base leading-normal sm:leading-relaxed
              [&_*]:!bg-transparent [&_p]:!bg-transparent [&_span]:!bg-transparent [&_div]:!bg-transparent [&_mark]:!bg-transparent
              [&_p]:!text-inherit [&_span]:!text-inherit [&_div]:!text-inherit
              [&_p]:my-1.5 sm:[&_p]:my-2.5 [&_p]:leading-[1.6] sm:[&_p]:leading-[1.7]
              [&_ul]:list-disc [&_ul]:ml-4 sm:[&_ul]:ml-5 [&_ul]:my-1.5 sm:[&_ul]:my-2 [&_ul]:space-y-0.5 sm:[&_ul]:space-y-1
              [&_ol]:list-decimal [&_ol]:ml-4 sm:[&_ol]:ml-5 [&_ol]:my-1.5 sm:[&_ol]:my-2 [&_ol]:space-y-0.5 sm:[&_ol]:space-y-1
              [&_li]:my-0.5 [&_li]:leading-normal sm:[&_li]:leading-relaxed
              [&_a]:text-amber-600 dark:[&_a]:text-amber-400 [&_a]:underline [&_a]:font-semibold hover:[&_a]:text-amber-700 dark:hover:[&_a]:text-amber-300 [&_a]:break-words
              [&_blockquote]:border-l-3 [&_blockquote]:border-amber-500 [&_blockquote]:pl-2.5 sm:[&_blockquote]:pl-3.5 [&_blockquote]:py-1 sm:[&_blockquote]:py-1.5 [&_blockquote]:my-1.5 sm:[&_blockquote]:my-2.5 [&_blockquote]:italic [&_blockquote]:!bg-amber-500/10 [&_blockquote]:rounded-r-lg
              [&_h1]:!text-[24px] sm:[&_h1]:!text-[30px] [&_h1]:font-extrabold [&_h1]:!text-black dark:[&_h1]:!text-white [&_h1]:leading-[1.2] [&_h1]:tracking-tight [&_h1]:mt-5 [&_h1]:mb-2.5
              [&_h2]:!text-[21px] sm:[&_h2]:!text-[24px] [&_h2]:font-bold [&_h2]:!text-black dark:[&_h2]:!text-white [&_h2]:leading-[1.3] [&_h2]:tracking-tight [&_h2]:mt-5 sm:[&_h2]:mt-6 [&_h2]:mb-2 sm:[&_h2]:mb-2.5
              [&_h3]:!text-[18px] sm:[&_h3]:!text-[20px] [&_h3]:font-bold [&_h3]:!text-black dark:[&_h3]:!text-white [&_h3]:leading-[1.35] [&_h3]:mt-4 sm:[&_h3]:mt-5 [&_h3]:mb-1.5 sm:[&_h3]:mb-2
              [&_h4]:!text-[16px] sm:[&_h4]:!text-[18px] [&_h4]:font-semibold [&_h4]:!text-black dark:[&_h4]:!text-white [&_h4]:leading-[1.4] [&_h4]:mt-3.5 sm:[&_h4]:mt-4 [&_h4]:mb-1 sm:[&_h4]:mb-1.5
              [&_table]:w-full [&_table]:my-2 sm:[&_table]:my-3 [&_table]:border-collapse [&_table]:overflow-x-auto [&_table]:block [&_table]:sm:table
              [&_th]:!bg-slate-100 dark:[&_th]:!bg-slate-800 [&_th]:text-amber-700 dark:[&_th]:text-amber-400 [&_th]:p-1.5 sm:[&_th]:p-2.5 [&_th]:border [&_th]:border-slate-200 dark:[&_th]:border-slate-700 [&_th]:font-bold [&_th]:text-[11px] sm:[&_th]:text-sm
              [&_td]:p-1.5 sm:[&_td]:p-2.5 [&_td]:border [&_td]:border-slate-200 dark:[&_td]:border-slate-700/60 [&_td]:text-[11px] sm:[&_td]:text-sm
              [&_img]:rounded-lg sm:[&_img]:rounded-xl [&_img]:my-2 sm:[&_img]:my-3 [&_img]:max-w-full [&_img]:h-auto"
              dangerouslySetInnerHTML={{ __html: cleanArticleHtml(selectedArticle.content || selectedArticle.excerpt || "") }}
            />

            {/* Social Sharing & Action Bar */}
            <div className="pt-3.5 sm:pt-6 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[11px] sm:text-xs font-bold text-secondary uppercase tracking-wider">Share:</span>
                <button
                  onClick={handleCopyArticleLink}
                  className="px-2.5 py-1 sm:px-3 sm:py-1.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-[11px] sm:text-xs font-bold rounded-lg text-slate-700 dark:text-zinc-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-xs sm:text-sm">content_copy</span>
                  <span>Copy Link</span>
                </button>
              </div>

              <button
                onClick={handleBackToNewsList}
                className="text-primary hover:underline text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
              >
                <span>Back to All News</span>
                <span className="material-symbols-outlined text-xs sm:text-sm">arrow_forward</span>
              </button>
            </div>
          </article>

          {/* RELATED NEWS SECTION ("oi type ar onno news gulo") */}
          {relatedArticles.length > 0 && (
            <section className="max-w-4xl mx-auto space-y-3 sm:space-y-6 pt-4 sm:pt-8 border-t border-border-subtle dark:border-zinc-800">
              <div className="flex justify-between items-center gap-2">
                <div>
                  <h3 className="text-sm sm:text-xl font-black text-on-surface dark:text-white flex items-center gap-1.5 sm:gap-2">
                    <span className="text-amber-500">🔥</span> Related News ({selectedArticle.category})
                  </h3>
                  <p className="text-[10px] sm:text-xs text-secondary mt-0.5">Other articles on this topic</p>
                </div>
                <button
                  onClick={handleBackToNewsList}
                  className="text-primary hover:underline text-[11px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  View All &rarr;
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
                {relatedArticles.map((rel) => {
                  const relUrl = getArticleUrl(rel);
                  return (
                    <a
                      key={rel.id}
                      href={relUrl}
                      onClick={(e) => handleArticleClick(e, rel)}
                      className="bg-white dark:bg-zinc-900 rounded-xl sm:rounded-2xl border border-border-subtle dark:border-zinc-800 overflow-hidden flex flex-col justify-between hover:-translate-y-1 transition-all shadow-xs group cursor-pointer hover:border-amber-500/50 block"
                    >
                      <div className="h-28 sm:h-40 overflow-hidden relative bg-slate-100 dark:bg-zinc-800">
                        <img
                          src={rel.imageUrl}
                          alt={rel.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-2 left-2 bg-slate-950/80 text-white font-bold text-[8px] px-2 py-0.5 rounded uppercase tracking-wider">
                          {rel.category}
                        </span>
                      </div>
                      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between space-y-2">
                        <div>
                          <div className="text-[9px] text-secondary font-mono mb-1">{rel.date} • {rel.author}</div>
                          <h4 className="font-bold text-xs sm:text-sm text-on-surface dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2 leading-snug">
                            {rel.title}
                          </h4>
                        </div>
                        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-0.5 mt-1">
                          Read Story &rarr;
                        </span>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          {/* Newsletter Subscription */}
          <section className="bg-primary text-white rounded-2xl p-8 md:p-12 shadow-xl flex flex-col md:flex-row justify-between items-center gap-8 max-w-4xl mx-auto relative overflow-hidden">
            <div className="space-y-2 max-w-xl text-center md:text-left z-10">
              <h3 className="font-headline-md text-2xl font-black">Get Daily Gold Market Intelligence</h3>
              <p className="opacity-80 text-xs md:text-sm leading-relaxed">
                Receive live gold price alerts, central bank reserve reports, and market analysis directly in your inbox.
              </p>
            </div>
            <form className="w-full md:w-auto flex flex-col sm:flex-row gap-2 z-10" onSubmit={handleSubscribe}>
              <input
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="bg-white/15 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/50 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 sm:w-64"
                placeholder="Enter corporate email..."
                type="email"
                required
              />
              <button
                type="submit"
                className="bg-white text-primary hover:bg-slate-100 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-1.5"
              >
                <span>Subscribe</span>
                <span className="material-symbols-outlined text-sm">arrow_forward</span>
              </button>
            </form>
          </section>
        </main>

        {/* Shared Footer */}
        <Footer onNavigateToScreen={onNavigateToScreen} />
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // HANDLE LOADING OR MISSING ARTICLE SLUG (NEVER RENDER DUPLICATE /news LIST)
  // --------------------------------------------------------------------------
  if (requestedSlug && !selectedArticle) {
    if (!hasLoadedServerNews) {
      return (
        <div className="bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans min-h-screen pb-16">
          <HeaderNavbar activeScreen="news" onNavigateToScreen={onNavigateToScreen} />
          <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6 animate-pulse">
            <div className="h-5 w-48 bg-slate-200 dark:bg-zinc-800 rounded" />
            <div className="h-10 w-3/4 bg-slate-200 dark:bg-zinc-800 rounded" />
            <div className="h-64 w-full bg-slate-200 dark:bg-zinc-800 rounded-2xl" />
          </main>
          <Footer onNavigateToScreen={onNavigateToScreen} />
        </div>
      );
    }

    return (
      <div className="bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100 font-sans min-h-screen pb-16">
        <HeaderNavbar activeScreen="news" onNavigateToScreen={onNavigateToScreen} />
        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-500/10 text-amber-700 dark:text-amber-400">
            404 • Article Not Found
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            This news article is no longer available
          </h1>
          <p className="text-sm text-slate-600 dark:text-zinc-400 max-w-lg mx-auto">
            The requested bullion market report may have been archived or removed. Explore the latest live gold price analysis and news updates below.
          </p>
          <div className="pt-2">
            <a
              href="/news"
              onClick={(e) => {
                if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  handleBackToNewsList();
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <span>Browse Latest Gold News</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </a>
          </div>
        </main>
        <Footer onNavigateToScreen={onNavigateToScreen} />
      </div>
    );
  }

  // --------------------------------------------------------------------------
  // RENDER MAIN NEWS CATALOG LISTING VIEW (WHEN NO ARTICLE IS SELECTED)
  // --------------------------------------------------------------------------
  return (
    <div className="bg-background-main text-on-surface font-body-md min-h-screen pb-16">
      {/* Toast Notice */}
      {toast && (
        <div className="fixed top-20 right-6 z-50 bg-inverse-surface text-inverse-on-surface px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 border border-primary-container/20 animate-in fade-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-primary-container">mail</span>
          <span className="font-semibold text-sm">{toast}</span>
        </div>
      )}

      {/* Top Navbar */}
      <HeaderNavbar activeScreen="news" onNavigateToScreen={onNavigateToScreen} />

      {/* Breaking News Ticker below menu bar */}
      <div className="w-full bg-slate-950 h-10 flex items-center px-4 overflow-hidden border-t border-b border-white/10 relative">
        <span className="bg-[#a88523] text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded mr-4 shrink-0 flex items-center gap-1">
          <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse"></span>
          BREAKING
        </span>
        <div className="flex-grow overflow-hidden text-white/80 font-mono text-[10px] uppercase">
          <div className="whitespace-nowrap inline-block animate-marquee pl-4">
            {renderBreakingTickerContent()}
          </div>
        </div>
      </div>

      {/* Broadstreet Editorial Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-4 sm:space-y-6">
        
        {/* Breadcrumb Navigation: Home > News */}
        <Breadcrumb
          onNavigateToScreen={onNavigateToScreen}
          items={[
            { label: "Home", screen: "prices" },
            { label: "News", isCurrent: true }
          ]}
        />

        {/* Top Filter Bar: Categories & Countries Dropdowns */}
        <div className="bg-white dark:bg-zinc-900 border border-border-subtle dark:border-zinc-800 rounded-2xl p-4 md:p-5 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined">filter_list</span>
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-on-surface dark:text-white">Filter Market News</h2>
              <p className="text-[11px] text-secondary">Browse articles by category or country</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Categories Dropdown */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/80 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-amber-500/30">
              <span className="material-symbols-outlined text-slate-400 text-sm">category</span>
              <div className="flex flex-col flex-1">
                <label htmlFor="category-select" className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Category</label>
                <select
                  id="category-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="bg-transparent font-bold text-xs text-on-surface dark:text-white focus:outline-none cursor-pointer pr-2"
                >
                  <option value="All" className="dark:bg-zinc-900 dark:text-white">All Categories</option>
                  {categories.filter(c => c !== "All").map((cat) => (
                    <option key={cat} value={cat} className="dark:bg-zinc-900 dark:text-white">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Countries Dropdown */}
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/80 rounded-xl px-3 py-1.5 focus-within:ring-2 focus-within:ring-amber-500/30">
              <span className="material-symbols-outlined text-slate-400 text-sm">public</span>
              <div className="flex flex-col flex-1">
                <label htmlFor="country-select" className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Country</label>
                <select
                  id="country-select"
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  className="bg-transparent font-bold text-xs text-on-surface dark:text-white focus:outline-none cursor-pointer pr-2"
                >
                  {COUNTRY_OPTIONS.map((co) => (
                    <option key={co.code} value={co.code} className="dark:bg-zinc-900 dark:text-white">
                      {co.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reset Filters button */}
            {(selectedCategory !== "All" || selectedCountry !== "All") && (
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSelectedCountry("All");
                }}
                className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline px-2 py-1 flex items-center justify-center gap-1 cursor-pointer bg-amber-500/10 rounded-xl border border-amber-500/20"
              >
                <span className="material-symbols-outlined text-xs">restart_alt</span>
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Featured Hero Article (when no specific filter is active) */}
        {featuredHeroArticle && (
          <a 
            href={getArticleUrl(featuredHeroArticle)}
            onClick={(e) => handleArticleClick(e, featuredHeroArticle)}
            className="w-full bg-white dark:bg-zinc-900 border border-border-subtle dark:border-zinc-800 rounded-2xl overflow-hidden shadow-stripe flex flex-col md:flex-row cursor-pointer group hover:border-amber-500/50 transition-all block"
          >
            <div className="md:w-1/2 h-64 md:h-auto overflow-hidden relative bg-slate-100 dark:bg-zinc-800">
              <img 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                alt={featuredHeroArticle.title} 
                src={featuredHeroArticle.imageUrl} 
              />
              <div className="absolute top-4 left-4 bg-primary text-white font-black text-[9px] tracking-widest uppercase px-3 py-1 rounded-sm">
                {featuredHeroArticle.category}
              </div>
            </div>
            <div className="p-8 md:w-1/2 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <p className="text-[10px] text-secondary font-black uppercase tracking-wider">
                  {(featuredHeroArticle.targetCountries || [featuredHeroArticle.region || "GLOBAL"]).join(", ")} • BY {featuredHeroArticle.author} • {featuredHeroArticle.date}
                </p>
                <h2 className="font-headline-lg text-2xl font-black text-on-surface dark:text-white group-hover:text-primary transition-colors leading-tight">
                  {featuredHeroArticle.title}
                </h2>
                <p className="text-secondary dark:text-zinc-400 text-xs leading-relaxed line-clamp-4">
                  {featuredHeroArticle.excerpt}
                </p>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-slate-50 dark:border-zinc-800">
                <span className="text-[11px] text-slate-400 font-medium">{featuredHeroArticle.readTime}</span>
                <div className="flex items-center gap-3">
                  <span 
                    className="text-primary font-bold text-xs group-hover:underline uppercase tracking-wider font-label-caps flex items-center gap-0.5"
                  >
                    <span>Read Full Article</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </span>
                </div>
              </div>
            </div>
          </a>
        )}

        {/* Latest Market Coverage Grid list */}
        <section className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h3 className="font-label-caps text-xs text-secondary uppercase tracking-widest font-black">
              Published Market Coverage ({filteredArticles.length} Articles)
            </h3>
            <span className="text-xs text-slate-400 font-medium">Click any article to read full news page</span>
          </div>
          
          {filteredArticles.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 p-12 text-center space-y-2">
              <p className="text-base font-bold text-on-surface dark:text-white">No market news articles published yet.</p>
              <p className="text-xs text-secondary">Articles created and published via the Admin Panel will appear here automatically.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter">
              {filteredArticles.map((art) => {
                const countryList = art.targetCountries || [art.region || "GLOBAL"];
                const artUrl = getArticleUrl(art);
                return (
                  <a 
                    key={art.id} 
                    href={artUrl}
                    onClick={(e) => handleArticleClick(e, art)}
                    className="bg-white dark:bg-zinc-900 rounded-2xl overflow-hidden border border-border-subtle dark:border-zinc-800 shadow-stripe flex flex-col justify-between transition-all hover:-translate-y-1 hover:border-amber-500/50 hover:shadow-lg cursor-pointer group block"
                  >
                    <div className="h-48 overflow-hidden relative bg-slate-100 dark:bg-zinc-800">
                      <img 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                        alt={art.title} 
                        src={art.imageUrl} 
                      />
                      <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-sm text-white font-bold text-[8px] tracking-widest uppercase px-2 py-0.5 rounded">
                        {art.category}
                      </div>
                      <div className="absolute top-3 right-3 flex flex-wrap gap-1">
                        {countryList.map(c => (
                          <span key={c} className="bg-amber-500 text-white font-black text-[9px] tracking-widest uppercase px-2 py-0.5 rounded shadow">
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    <div className="p-6 flex-grow flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <p className="text-[9px] text-secondary font-black uppercase tracking-wider">{countryList.join(", ")} • {art.date}</p>
                        <h4 className="font-bold text-base text-on-surface dark:text-white group-hover:text-primary transition-colors leading-snug line-clamp-2">
                          {art.title}
                        </h4>
                        <p className="text-secondary dark:text-zinc-400 text-xs leading-relaxed line-clamp-3">
                          {art.excerpt}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-50 dark:border-zinc-800 flex justify-between items-center text-[10px] text-secondary">
                        <span>By {art.author} • {art.readTime}</span>
                        <div className="flex items-center gap-2">
                          <span 
                            className="text-primary font-bold group-hover:underline flex items-center gap-0.5 uppercase font-label-caps text-xs"
                          >
                            <span>Read Article</span>
                            <span className="material-symbols-outlined text-[12px]">chevron_right</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </section>

        {/* Newsletter Capture form */}
        <section className="bg-primary text-white rounded-2xl p-8 md:p-12 shadow-xl flex flex-col md:flex-row justify-between items-center gap-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
            <span className="material-symbols-outlined text-[140px]">mail</span>
          </div>
          <div className="space-y-2 max-w-xl text-center md:text-left z-10">
            <h3 className="font-headline-md text-2xl font-black">Subscribe to Premium Intelligence</h3>
            <p className="opacity-80 text-xs md:text-sm leading-relaxed">
              Get direct market reviews, institutional flow briefings, and gold reserve forecasts delivered directly to your inbox every Monday morning.
            </p>
          </div>

          <form className="w-full md:w-auto flex flex-col sm:flex-row gap-2 z-10" onSubmit={handleSubscribe}>
            <input 
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="bg-white/15 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/50 text-sm focus:outline-none focus:ring-2 focus:ring-white/25 sm:w-64"
              placeholder="Enter corporate email..."
              type="email"
              required
            />
            <button 
              type="submit"
              className="bg-white text-primary hover:bg-slate-100 px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-lg flex items-center justify-center gap-1.5"
            >
              <span>Subscribe</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </form>
        </section>
      </main>

      {/* Shared Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
