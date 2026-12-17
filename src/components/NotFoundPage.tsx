import React, { useState } from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import { 
  Compass, 
  Search, 
  Home, 
  ArrowLeft, 
  Calculator, 
  Newspaper, 
  Globe, 
  TrendingUp, 
  Sparkles,
  HelpCircle,
  AlertCircle
} from "lucide-react";
import { initialCountries } from "../data";
import CountryFlag from "./CountryFlag";

interface NotFoundPageProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function NotFoundPage({ onNavigateToScreen }: NotFoundPageProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilteredCountries, setSearchFilteredCountries] = useState<typeof initialCountries>([]);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const query = searchQuery.toLowerCase().trim();
    setHasSearched(true);

    if (query.includes("bangladesh") || query.includes("bajus") || query.includes("bd") || query.includes("বাংলাদেশ")) {
      onNavigateToScreen("bangladesh");
      return;
    }
    if (query.includes("india") || query.includes("inr") || query.includes("ইন্ডিয়া") || query.includes("ভারত")) {
      onNavigateToScreen("india");
      return;
    }
    if (query.includes("calc") || query.includes("gram") || query.includes("bhori") || query.includes("vori") || query.includes("হিসাব")) {
      onNavigateToScreen("calculator");
      return;
    }
    if (query.includes("news") || query.includes("article") || query.includes("খবর") || query.includes("সংবাদ")) {
      onNavigateToScreen("news");
      return;
    }
    if (query.includes("country") || query.includes("countries") || query.includes("দেশ")) {
      onNavigateToScreen("countries");
      return;
    }

    const matches = initialCountries.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.code.toLowerCase().includes(query) ||
        c.currency.toLowerCase().includes(query)
    );

    setSearchFilteredCountries(matches);
  };

  const popularCountries = [
    { code: "BD", screenId: "bangladesh", name: "Bangladesh", label: "Bangladesh (BAJUS)" },
    { code: "IN", screenId: "india", name: "India", label: "India (INR)" },
    { code: "AE", screenId: "uae", name: "UAE", label: "Dubai / UAE (AED)" },
    { code: "SA", screenId: "saudi_arabia", name: "Saudi Arabia", label: "Saudi Arabia (SAR)" },
    { code: "US", screenId: "usa", name: "USA", label: "USA (USD)" },
    { code: "GB", screenId: "uk", name: "United Kingdom", label: "UK (GBP)" },
    { code: "QA", screenId: "qatar", name: "Qatar", label: "Qatar (QAR)" },
    { code: "KW", screenId: "kuwait", name: "Kuwait", label: "Kuwait (KWD)" },
    { code: "MY", screenId: "malaysia", name: "Malaysia", label: "Malaysia (MYR)" },
    { code: "SG", screenId: "singapore", name: "Singapore", label: "Singapore (SGD)" },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B0F17] text-slate-900 dark:text-zinc-100 flex flex-col font-sans transition-colors selection:bg-amber-500/30">
      {/* Top Header Navbar */}
      <HeaderNavbar activeScreen="404" onNavigateToScreen={onNavigateToScreen} />

      {/* Main 404 Hero Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-16 flex flex-col items-center justify-center text-center">
        
        {/* Glow backdrop aura */}
        <div className="relative w-full flex flex-col items-center">
          <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-96 h-96 bg-amber-500/10 dark:bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

          {/* Top Badge Tag */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-bold tracking-wide mb-6">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>404 ERROR • PAGE NOT FOUND</span>
          </div>

          {/* Metallic Gold 404 Display */}
          <div className="relative my-2 select-none">
            <h1 className="text-8xl sm:text-9xl font-black tracking-tighter bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-700 dark:from-amber-400 dark:via-yellow-300 dark:to-amber-500 bg-clip-text text-transparent drop-shadow-sm">
              404
            </h1>
            <div className="absolute inset-0 flex items-center justify-center opacity-10 dark:opacity-20 pointer-events-none">
              <Compass className="w-32 h-32 text-amber-500 animate-spin-slow" />
            </div>
          </div>

          {/* Main Heading */}
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white mt-2 mb-3 tracking-tight">
            Lost in the Gold Vault?
          </h2>

          <p className="text-slate-600 dark:text-zinc-400 max-w-2xl text-sm sm:text-base leading-relaxed mb-8">
            The page or gold rate link you are trying to access might have been moved, renamed, or is temporarily unavailable. Use the search bar below or explore popular gold price tools.
          </p>

          {/* Search Box on 404 Page */}
          <form onSubmit={handleSearch} className="w-full max-w-xl relative mb-10">
            <div className="relative flex items-center shadow-lg rounded-2xl overflow-hidden border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 focus-within:ring-2 focus-within:ring-amber-500/50 transition-all">
              <Search className="w-5 h-5 text-slate-400 dark:text-zinc-500 ml-4 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search country (e.g. Bangladesh, UAE), calculator or news..."
                className="w-full px-4 py-3.5 bg-transparent text-sm text-slate-800 dark:text-zinc-100 placeholder-slate-400 dark:placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                className="mr-1.5 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md active:scale-95 shrink-0"
              >
                Search
              </button>
            </div>
          </form>

          {/* Search Results if user searched on 404 */}
          {hasSearched && (
            <div className="w-full max-w-xl mb-10 p-4 bg-white dark:bg-zinc-900 rounded-2xl border border-slate-200 dark:border-zinc-800 text-left">
              <h3 className="text-xs font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
                Search Results ({searchFilteredCountries.length})
              </h3>
              {searchFilteredCountries.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {searchFilteredCountries.map((c) => (
                    <button
                      key={c.code}
                      onClick={() => {
                        if (c.code === "BD") onNavigateToScreen("bangladesh");
                        else if (c.code === "IN") onNavigateToScreen("india");
                        else onNavigateToScreen(c.name.toLowerCase().replace(/\s+/g, "_"));
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-amber-500/10 border border-transparent hover:border-amber-500/30 transition-all text-left"
                    >
                      <CountryFlag code={c.code} countryName={c.name} className="w-6 h-4 rounded shadow-sm" />
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-zinc-200">{c.name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-zinc-400">{c.currency} Gold Price Today</p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  No direct country match found for "{searchQuery}". Try browsing all countries below.
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 mb-12">
            <button
              onClick={() => onNavigateToScreen("prices")}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Back to Home</span>
            </button>

            <button
              onClick={() => window.history.back()}
              className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700 font-semibold text-sm rounded-xl active:scale-95 transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Go Back</span>
            </button>
          </div>

          {/* Quick Hub Navigation Cards */}
          <div className="w-full text-left">
            <h3 className="text-xs font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-widest text-center mb-6">
              Popular Destinations & Tools
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              
              {/* Card 1: Live Gold Prices */}
              <div 
                onClick={() => onNavigateToScreen("prices")}
                className="group p-5 bg-white dark:bg-zinc-900/90 rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  Live Gold Rates (Global)
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Real-time 24K, 22K, 21K & 18K gold benchmark rates across 150+ countries.
                </p>
              </div>

              {/* Card 2: Bangladesh Gold Price */}
              <div 
                onClick={() => onNavigateToScreen("bangladesh")}
                className="group p-5 bg-white dark:bg-zinc-900/90 rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <CountryFlag code="BD" countryName="Bangladesh" className="w-6 h-4 rounded" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  Bangladesh Gold Rates (BAJUS)
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Official BAJUS gold rates per vori and gram in Bangladesh today.
                </p>
              </div>

              {/* Card 3: Gold Calculator */}
              <div 
                onClick={() => onNavigateToScreen("calculator")}
                className="group p-5 bg-white dark:bg-zinc-900/90 rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Calculator className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  Gold Price Calculator
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Calculate jewelry price with making charges, VAT, tola, vori & karats easily.
                </p>
              </div>

              {/* Card 4: Market News */}
              <div 
                onClick={() => onNavigateToScreen("news")}
                className="group p-5 bg-white dark:bg-zinc-900/90 rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Newspaper className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  Market News & Analysis
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Latest gold news, central bank policies & insights by Shariful Islam.
                </p>
              </div>

              {/* Card 5: All Countries */}
              <div 
                onClick={() => onNavigateToScreen("countries")}
                className="group p-5 bg-white dark:bg-zinc-900/90 rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Globe className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  All Countries Directory
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  Browse live bullion rates for Gulf countries, Asia, Europe & Americas.
                </p>
              </div>

              {/* Card 6: India Gold Price */}
              <div 
                onClick={() => onNavigateToScreen("india")}
                className="group p-5 bg-white dark:bg-zinc-900/90 rounded-2xl border border-slate-200/90 dark:border-zinc-800/90 hover:border-amber-500/50 dark:hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-500/5 transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <CountryFlag code="IN" countryName="India" className="w-6 h-4 rounded" />
                </div>
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                  India Gold Rates (INR)
                </h4>
                <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                  24K & 22K gold rates per 10 grams across major Indian cities today.
                </p>
              </div>

            </div>
          </div>

          {/* Quick Country Pill Links */}
          <div className="w-full mt-10 pt-8 border-t border-slate-200/80 dark:border-zinc-800">
            <p className="text-xs font-bold text-slate-500 dark:text-zinc-400 mb-4 uppercase tracking-wider">
              Quick Country Links:
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {popularCountries.map((c) => (
                <button
                  key={c.code}
                  onClick={() => onNavigateToScreen(c.screenId)}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 transition-all cursor-pointer"
                >
                  <CountryFlag code={c.code} countryName={c.name} className="w-4 h-3 rounded" />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
