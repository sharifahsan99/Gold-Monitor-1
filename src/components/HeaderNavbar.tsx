import React, { useState, useEffect, useRef } from "react";
import { TrendingUp, Search, Moon, Sun, Menu, X, Globe, ArrowRight, Calculator, ChevronDown, Info, FileText, ShieldCheck } from "lucide-react";
import { initialCountries } from "../data";
import Logo from "./Logo";
import CountryFlag from "./CountryFlag";

interface HeaderNavbarProps {
  activeScreen: "prices" | "countries" | "calculator" | "news" | "bangladesh" | string;
  onNavigateToScreen: (screenId: string) => void;
  onSearch?: (query: string) => void;
}

export default function HeaderNavbar({ activeScreen, onNavigateToScreen, onSearch }: HeaderNavbarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [searchVal, setSearchVal] = useState("");
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() =>
    typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false
  );
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [isAboutDropdownOpen, setIsAboutDropdownOpen] = useState(false);
  const [isMobileAboutOpen, setIsMobileAboutOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const aboutDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchDropdown(false);
      }
      if (aboutDropdownRef.current && !aboutDropdownRef.current.contains(event.target as Node)) {
        setIsAboutDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchVal(val);
    setShowSearchDropdown(val.trim().length > 0);
    if (onSearch) onSearch(val);
  };

  const handleSelectCountry = (countryCode: string) => {
    setShowSearchDropdown(false);
    setSearchVal("");
    const map: Record<string, string> = {
      BD: "bangladesh",
      IN: "india",
      US: "usa",
      AE: "uae",
      SA: "saudi_arabia",
      GB: "uk",
      CA: "canada",
      AU: "australia",
      SG: "singapore",
      MY: "malaysia",
      PK: "pakistan",
      QA: "qatar",
      KW: "kuwait",
      OM: "oman",
      BH: "bahrain",
      JP: "japan"
    };
    if (map[countryCode]) {
      onNavigateToScreen(map[countryCode]);
    } else {
      onNavigateToScreen("countries");
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const q = searchVal.trim().toLowerCase();
      if (q.includes("bangla") || q.includes("bd") || q.includes("880")) {
        onNavigateToScreen("bangladesh");
      } else if (q.includes("india") || q.includes("in") || q.includes("inr")) {
        onNavigateToScreen("india");
      } else {
        onNavigateToScreen("countries");
      }
      setShowSearchDropdown(false);
    }
  };

  const toggleDarkMode = () => {
    if (typeof document !== "undefined") {
      const nextDark = !isDarkMode;
      setIsDarkMode(nextDark);
      if (nextDark) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }
    }
  };

  const searchResults = searchVal.trim().length === 0
    ? initialCountries
    : initialCountries.filter(c => 
        c.name.toLowerCase().includes(searchVal.toLowerCase()) || 
        c.code.toLowerCase().includes(searchVal.toLowerCase()) ||
        c.currency.toLowerCase().includes(searchVal.toLowerCase())
      );

  return (
    <header className="w-full sticky top-0 z-50 bg-white dark:bg-zinc-900 border-b border-slate-200/80 dark:border-zinc-800 shadow-sm h-16 md:h-[72px] min-h-[64px] box-border font-sans leading-normal transition-colors duration-200">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 h-full flex items-center justify-between gap-2 lg:gap-4">
        
        {/* DESKTOP LAYOUT (md and up) */}
        <div className="hidden md:flex items-center justify-between w-full h-full gap-2 lg:gap-4 min-w-0">
          {/* Left Logo */}
          <div className="shrink-0 flex items-center">
            <Logo 
              variant="header" 
              onClick={() => onNavigateToScreen("prices")} 
            />
          </div>

          {/* Center Nav Links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-0 lg:gap-1.5 xl:gap-4 h-full text-[13px] lg:text-[14px] xl:text-[15px] font-bold tracking-[-0.01em] shrink-0">
            <a
              href="/"
              onClick={(e) => { e.preventDefault(); onNavigateToScreen("prices"); }}
              className={`h-full flex items-center transition-colors duration-150 px-2 lg:px-2.5 xl:px-3 cursor-pointer border-b-[3px] font-bold whitespace-nowrap shrink-0 ${
                activeScreen === "prices"
                  ? "text-[#7a5700] dark:text-amber-300 border-[#b48300] dark:border-amber-400 bg-amber-50/85 dark:bg-amber-500/15"
                  : "text-slate-950 dark:text-white border-transparent hover:text-[#7a5700] dark:hover:text-amber-300 hover:border-[#b48300]/75 dark:hover:border-amber-400/75 hover:bg-amber-50/50 dark:hover:bg-zinc-800/80"
              }`}
            >
              Home
            </a>

            <a
              href="/countries"
              onClick={(e) => { e.preventDefault(); onNavigateToScreen("countries"); }}
              className={`h-full flex items-center transition-colors duration-150 px-2 lg:px-2.5 xl:px-3 cursor-pointer border-b-[3px] font-bold whitespace-nowrap shrink-0 ${
                activeScreen === "countries" || activeScreen === "bangladesh" || activeScreen === "india"
                  ? "text-[#7a5700] dark:text-amber-300 border-[#b48300] dark:border-amber-400 bg-amber-50/85 dark:bg-amber-500/15"
                  : "text-slate-950 dark:text-white border-transparent hover:text-[#7a5700] dark:hover:text-amber-300 hover:border-[#b48300]/75 dark:hover:border-amber-400/75 hover:bg-amber-50/50 dark:hover:bg-zinc-800/80"
              }`}
            >
              Countries
            </a>

            <a
              href="/calculator"
              onClick={(e) => { e.preventDefault(); onNavigateToScreen("calculator"); }}
              className={`h-full flex items-center transition-colors duration-150 px-2 lg:px-2.5 xl:px-3 cursor-pointer border-b-[3px] font-bold whitespace-nowrap shrink-0 ${
                activeScreen === "calculator"
                  ? "text-[#7a5700] dark:text-amber-300 border-[#b48300] dark:border-amber-400 bg-amber-50/85 dark:bg-amber-500/15"
                  : "text-slate-950 dark:text-white border-transparent hover:text-[#7a5700] dark:hover:text-amber-300 hover:border-[#b48300]/75 dark:hover:border-amber-400/75 hover:bg-amber-50/50 dark:hover:bg-zinc-800/80"
              }`}
            >
              Calculator
            </a>

            <a
              href="/gold-price-history/"
              onClick={(e) => { e.preventDefault(); onNavigateToScreen("history"); }}
              className={`h-full flex items-center transition-colors duration-150 px-2 lg:px-2.5 xl:px-3 cursor-pointer border-b-[3px] font-bold whitespace-nowrap shrink-0 ${
                activeScreen === "history"
                  ? "text-[#7a5700] dark:text-amber-300 border-[#b48300] dark:border-amber-400 bg-amber-50/85 dark:bg-amber-500/15"
                  : "text-slate-950 dark:text-white border-transparent hover:text-[#7a5700] dark:hover:text-amber-300 hover:border-[#b48300]/75 dark:hover:border-amber-400/75 hover:bg-amber-50/50 dark:hover:bg-zinc-800/80"
              }`}
            >
              History
            </a>

            <a
              href="/news"
              onClick={(e) => { e.preventDefault(); onNavigateToScreen("news"); }}
              className={`h-full flex items-center transition-colors duration-150 px-2 lg:px-2.5 xl:px-3 cursor-pointer border-b-[3px] font-bold whitespace-nowrap shrink-0 ${
                activeScreen === "news"
                  ? "text-[#7a5700] dark:text-amber-300 border-[#b48300] dark:border-amber-400 bg-amber-50/85 dark:bg-amber-500/15"
                  : "text-slate-950 dark:text-white border-transparent hover:text-[#7a5700] dark:hover:text-amber-300 hover:border-[#b48300]/75 dark:hover:border-amber-400/75 hover:bg-amber-50/50 dark:hover:bg-zinc-800/80"
              }`}
            >
              News
            </a>

            {/* About Us Dropdown Menu */}
            <div ref={aboutDropdownRef} className="relative h-full flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setIsAboutDropdownOpen(!isAboutDropdownOpen)}
                className={`h-full flex items-center gap-1 transition-colors duration-150 px-2 lg:px-2.5 xl:px-3 cursor-pointer border-b-[3px] font-bold whitespace-nowrap shrink-0 ${
                  activeScreen === "about" || activeScreen === "contact" || activeScreen === "privacy" || activeScreen === "terms_and_conditions"
                    ? "text-[#7a5700] dark:text-amber-300 border-[#b48300] dark:border-amber-400 bg-amber-50/85 dark:bg-amber-500/15"
                    : "text-slate-950 dark:text-white border-transparent hover:text-[#7a5700] dark:hover:text-amber-300 hover:border-[#b48300]/75 dark:hover:border-amber-400/75 hover:bg-amber-50/50 dark:hover:bg-zinc-800/80"
                }`}
                aria-label="About Us Menu"
                aria-expanded={isAboutDropdownOpen}
                aria-haspopup="true"
              >
                <span>About Us</span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${isAboutDropdownOpen ? "rotate-180 text-[#7a5700] dark:text-amber-300" : ""}`} />
              </button>

              {isAboutDropdownOpen && (
                <div className="absolute top-full right-0 md:left-0 mt-1 w-56 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden z-50 py-1.5 transition-all animate-in fade-in slide-in-from-top-1 duration-150">
                  <a
                    href="/about/"
                    onClick={(e) => { e.preventDefault(); onNavigateToScreen("about"); setIsAboutDropdownOpen(false); }}
                    className={`block w-full text-left px-4 py-2.5 text-[13px] font-bold transition-colors cursor-pointer ${
                      activeScreen === "about"
                        ? "bg-amber-50 dark:bg-amber-500/15 text-[#7a5700] dark:text-amber-300"
                        : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800/80 hover:text-[#7a5700] dark:hover:text-amber-300"
                    }`}
                  >
                    About Us
                  </a>
                  <a
                    href="/contact-us"
                    onClick={(e) => { e.preventDefault(); onNavigateToScreen("contact"); setIsAboutDropdownOpen(false); }}
                    className={`block w-full text-left px-4 py-2.5 text-[13px] font-bold transition-colors border-t border-slate-100 dark:border-zinc-800/60 cursor-pointer ${
                      activeScreen === "contact"
                        ? "bg-amber-50 dark:bg-amber-500/15 text-[#7a5700] dark:text-amber-300"
                        : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800/80 hover:text-[#7a5700] dark:hover:text-amber-300"
                    }`}
                  >
                    Contact Us
                  </a>
                  <a
                    href="/terms-and-conditions"
                    onClick={(e) => { e.preventDefault(); onNavigateToScreen("terms_and_conditions"); setIsAboutDropdownOpen(false); }}
                    className={`block w-full text-left px-4 py-2.5 text-[13px] font-bold transition-colors border-t border-slate-100 dark:border-zinc-800/60 cursor-pointer ${
                      activeScreen === "terms_and_conditions"
                        ? "bg-amber-50 dark:bg-amber-500/15 text-[#7a5700] dark:text-amber-300"
                        : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800/80 hover:text-[#7a5700] dark:hover:text-amber-300"
                    }`}
                  >
                    Terms and Conditions
                  </a>
                  <a
                    href="/privacy"
                    onClick={(e) => { e.preventDefault(); onNavigateToScreen("privacy"); setIsAboutDropdownOpen(false); }}
                    className={`block w-full text-left px-4 py-2.5 text-[13px] font-bold transition-colors border-t border-slate-100 dark:border-zinc-800/60 cursor-pointer ${
                      activeScreen === "privacy"
                        ? "bg-amber-50 dark:bg-amber-500/15 text-[#7a5700] dark:text-amber-300"
                        : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800/80 hover:text-[#7a5700] dark:hover:text-amber-300"
                    }`}
                  >
                    Privacy Policy
                  </a>
                </div>
              )}
            </div>
          </nav>

          {/* Right Search Input & Dark Mode Toggle */}
          <div className="flex items-center gap-2 lg:gap-3 shrink-0">
            <div ref={searchRef} className="relative w-32 lg:w-48 xl:w-64 shrink-0">
              <label htmlFor="header-country-search" className="sr-only">
                Search country or currency
              </label>
              <Search aria-hidden="true" className="w-4 h-4 text-slate-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="header-country-search"
                type="text"
                aria-label="Search country or currency"
                placeholder="Search country (e.g. Bangladesh)..."
                value={searchVal}
                onChange={handleSearchChange}
                onKeyDown={handleSearchKeyDown}
                onFocus={() => setShowSearchDropdown(searchVal.trim().length > 0)}
                className="w-full pl-9 pr-4 py-1.5 bg-[#eff4ff] dark:bg-zinc-800 border border-transparent dark:border-zinc-700/60 rounded-full text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#765b00]/30 transition-all"
              />

              {showSearchDropdown && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden z-50 py-2 max-h-72 overflow-y-auto">
                  <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Search Results
                  </div>
                  {searchResults.length > 0 ? (
                    searchResults.map((country) => (
                      <button
                        key={country.code}
                        onClick={() => handleSelectCountry(country.code)}
                        className={`w-full text-left px-3.5 py-2 flex items-center justify-between text-xs hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors ${
                          country.code === "BD" || country.code === "IN" ? "bg-amber-50/50 dark:bg-amber-500/10 font-bold" : "text-slate-700 dark:text-zinc-200"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <CountryFlag code={country.code} countryName={country.name} className="w-5 h-3.5" />
                          <span className={country.code === "BD" || country.code === "IN" ? "text-[#765b00] dark:text-[#a88523]" : ""}>{country.name}</span>
                          {(country.code === "BD" || country.code === "IN") && (
                            <span className="text-[9px] bg-amber-500/10 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded font-black">LIVE</span>
                          )}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-zinc-400">
                          {country.symbol}{country.prices["24K"].toLocaleString()}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3.5 py-3 text-xs text-slate-400 dark:text-zinc-500 text-center">
                      No country found. Try "Bangladesh"
                    </div>
                  )}
                </div>
              )}
            </div>

            <button 
              type="button"
              onClick={toggleDarkMode}
              className="w-9 h-9 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer flex items-center justify-center shrink-0"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Night Mode"}
              aria-label="Toggle Night Mode"
            >
              {isDarkMode ? (
                <Sun className="w-5 h-5 text-amber-400" />
              ) : (
                <Moon className="w-5 h-5 text-slate-600 dark:text-zinc-300" />
              )}
            </button>
          </div>
        </div>

        {/* MOBILE LAYOUT (< md) */}
        <div className="flex md:hidden items-center justify-between w-full h-full gap-2 shrink-0">
          {/* Left: Menu Bar Toggle Button */}
          <button
            type="button"
            onClick={() => {
              setIsMobileMenuOpen(!isMobileMenuOpen);
              if (isMobileSearchOpen) setIsMobileSearchOpen(false);
            }}
            className="w-10 h-10 p-2 text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors cursor-pointer flex items-center justify-center shrink-0"
            aria-label="Toggle Menu Bar"
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="w-6 h-6 text-[#765b00] dark:text-amber-400" /> : <Menu className="w-6 h-6" />}
          </button>

          {/* Middle: Website Logo */}
          <div className="flex-1 flex justify-center items-center shrink-0">
            <Logo 
              variant="header" 
              onClick={() => onNavigateToScreen("prices")} 
            />
          </div>

          {/* Right: Country Search Button */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsMobileSearchOpen(!isMobileSearchOpen);
                if (isMobileMenuOpen) setIsMobileMenuOpen(false);
              }}
              className={`w-10 h-10 p-2 rounded-xl transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
                isMobileSearchOpen
                  ? "bg-[#ffdf94]/40 dark:bg-amber-500/20 text-[#765b00] dark:text-amber-400 font-bold"
                  : "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800"
              }`}
              aria-label="Search Country"
              aria-expanded={isMobileSearchOpen}
              title="Search Country"
            >
              <Search aria-hidden="true" className="w-5 h-5" />
            </button>
          </div>
        </div>

      </div>

      {/* Mobile Search Overlay / Drawer */}
      {isMobileSearchOpen && (
        <div className="md:hidden bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 px-4 py-3 shadow-xl transition-all">
          <div className="relative">
            <label htmlFor="mobile-country-search" className="sr-only">
              Search country
            </label>
            <Search aria-hidden="true" className="w-4 h-4 text-[#765b00] dark:text-amber-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="mobile-country-search"
              type="text"
              autoFocus
              aria-label="Search country"
              placeholder="Search country (e.g. Bangladesh, USA, UAE)..."
              value={searchVal}
              onChange={handleSearchChange}
              onKeyDown={(e) => {
                handleSearchKeyDown(e);
                if (e.key === "Enter") setIsMobileSearchOpen(false);
              }}
              className="w-full pl-9 pr-8 py-2 bg-[#eff4ff] dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-full text-xs text-slate-800 dark:text-zinc-200 placeholder:text-slate-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#765b00]/30"
            />
            {searchVal && (
              <button 
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchVal("")} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 text-xs font-bold"
              >
                ✕
              </button>
            )}
          </div>

          <div className="mt-3 max-h-64 overflow-y-auto space-y-1">
            <div className="px-1 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
              Select Country
            </div>
            {searchResults.length > 0 ? (
              searchResults.map((c) => (
                <button
                  key={c.code}
                  onClick={() => {
                    handleSelectCountry(c.code);
                    setIsMobileSearchOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 flex items-center justify-between text-xs hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <CountryFlag code={c.code} countryName={c.name} className="w-5 h-3.5" />
                    <span className="font-semibold text-slate-800 dark:text-zinc-200">{c.name}</span>
                    {(c.code === "BD" || c.code === "IN") && (
                      <span className="text-[9px] bg-amber-500/10 text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded font-black">LIVE</span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] text-[#765b00] dark:text-amber-400 font-bold">
                    {c.symbol}{c.prices["24K"].toLocaleString()}
                  </span>
                </button>
              ))
            ) : (
              <div className="px-3 py-3 text-xs text-slate-400 dark:text-zinc-500 text-center">
                No country found matching "{searchVal}"
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white dark:bg-zinc-900 border-b border-slate-200 dark:border-zinc-800 px-4 pt-3 pb-5 space-y-1.5 shadow-lg transition-all">
          <a
            href="/"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("prices"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "prices"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            Home
          </a>

          <a
            href="/countries"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("countries"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "countries" || activeScreen === "bangladesh" || activeScreen === "india"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            Countries
          </a>

          <a
            href="/calculator"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("calculator"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "calculator"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            Calculator
          </a>

          <a
            href="/gold-price-history/"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("history"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "history"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            History
          </a>

          <a
            href="/news"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("news"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "news"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            News
          </a>

          {/* Mobile About Us, Contact Us & Legal Links (Displayed directly without icons) */}
          <a
            href="/about/"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("about"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "about"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            About Us
          </a>

          <a
            href="/contact-us"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("contact"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "contact"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            Contact Us
          </a>

          <a
            href="/terms-and-conditions"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("terms_and_conditions"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "terms_and_conditions"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            Terms and Conditions
          </a>

          <a
            href="/privacy"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("privacy"); setIsMobileMenuOpen(false); }}
            className={`block w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeScreen === "privacy"
                ? "text-[#7a5700] dark:text-amber-300 bg-amber-100/80 dark:bg-amber-500/20"
                : "text-slate-900 dark:text-zinc-100 hover:bg-amber-50/70 dark:hover:bg-zinc-800"
            }`}
          >
            Privacy Policy
          </a>

          {/* Responsive Mobile Night Mode Switch */}
          <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 mt-2">
            <button
              onClick={toggleDarkMode}
              className="flex items-center justify-between w-full px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
            >
              <span className="flex items-center gap-2">
                {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600 dark:text-zinc-300" />}
                <span>{isDarkMode ? "Night Mode (Active)" : "Day Mode (Active)"}</span>
              </span>
              <span className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center ${isDarkMode ? 'bg-amber-500 justify-end' : 'bg-slate-300 dark:bg-zinc-700 justify-start'}`}>
                <span className="w-4 h-4 rounded-full bg-white shadow-md block" />
              </span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}


