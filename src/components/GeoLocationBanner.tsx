import React, { useState, useEffect } from "react";
import { MapPin, X, ChevronRight, Globe, Check } from "lucide-react";
import { SUPPORTED_COUNTRY_GEO_MAP, CountryGeoConfig, setManualCountryOverride } from "../lib/geoRouter";
import CountryFlag from "./CountryFlag";

interface GeoLocationBannerProps {
  countryConfig: CountryGeoConfig;
  onNavigateToScreen: (screenId: string) => void;
  onDismiss?: () => void;
}

export default function GeoLocationBanner({
  countryConfig,
  onNavigateToScreen,
  onDismiss,
}: GeoLocationBannerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    // Only show if user hasn't dismissed this session
    try {
      const dismissed = sessionStorage.getItem(`gm_geo_banner_dismissed_${countryConfig.code}`);
      if (!dismissed) {
        setIsVisible(true);
      }
    } catch (e) {
      setIsVisible(true);
    }
  }, [countryConfig.code]);

  const handleDismiss = () => {
    setIsVisible(false);
    try {
      sessionStorage.setItem(`gm_geo_banner_dismissed_${countryConfig.code}`, "true");
    } catch (e) {
      // Ignore
    }
    if (onDismiss) onDismiss();
  };

  const handleSwitchCountry = (targetConfig: CountryGeoConfig) => {
    setManualCountryOverride(targetConfig.code);
    setIsDropdownOpen(false);
    setIsVisible(false);
    onNavigateToScreen(targetConfig.screenId);
  };

  if (!isVisible) return null;

  return (
    <div className="relative bg-gradient-to-r from-amber-500/10 via-amber-400/5 to-transparent dark:from-amber-500/15 dark:via-zinc-900 border-b border-amber-500/20 px-3 sm:px-6 py-2 transition-all duration-300">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap text-xs sm:text-sm text-slate-800 dark:text-zinc-200">
          <span className="flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
            <MapPin className="w-3.5 h-3.5" />
          </span>
          <span className="font-medium">
            Showing live gold rates for{" "}
            <span className="font-bold text-amber-700 dark:text-amber-400 inline-flex items-center gap-1">
              <CountryFlag code={countryConfig.code} className="w-4 h-3 inline rounded-2xs object-cover" />
              {countryConfig.name} ({countryConfig.currency})
            </span>{" "}
            based on your IP location.
          </span>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
          <div className="relative">
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 bg-amber-100/80 hover:bg-amber-200/80 dark:bg-amber-950/60 dark:hover:bg-amber-900/60 border border-amber-300/80 dark:border-amber-700/50 rounded-lg transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Change Country</span>
              <ChevronRight className={`w-3.5 h-3.5 transition-transform duration-200 ${isDropdownOpen ? "rotate-90" : ""}`} />
            </button>

            {isDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-64 max-h-80 overflow-y-auto bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl shadow-xl z-50 p-1.5 divide-y divide-slate-100 dark:divide-zinc-800">
                  <div className="p-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                    Select Target Country
                  </div>
                  <div className="py-1 space-y-0.5">
                    {Object.values(SUPPORTED_COUNTRY_GEO_MAP).map((c) => (
                      <button
                        key={c.code}
                        onClick={() => handleSwitchCountry(c)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-xl transition-colors cursor-pointer ${
                          c.code === countryConfig.code
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold"
                            : "text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CountryFlag code={c.code} className="w-4 h-3 rounded-2xs object-cover" />
                          <span>{c.name}</span>
                          <span className="text-[10px] text-slate-400">({c.currency})</span>
                        </div>
                        {c.code === countryConfig.code && <Check className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            onClick={handleDismiss}
            aria-label="Dismiss banner"
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 rounded-md hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
