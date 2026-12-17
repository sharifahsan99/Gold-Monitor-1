import React from "react";

interface MobileBottomNavProps {
  currentScreen: string;
  onNavigateToScreen: (screenId: string) => void;
}

export default function MobileBottomNav({
  currentScreen,
  onNavigateToScreen,
}: MobileBottomNavProps) {
  const isHomeActive = currentScreen === "prices";
  const isCountriesActive = [
    "countries",
    "bangladesh",
    "india",
    "usa",
    "uae",
    "saudi_arabia",
    "uk",
    "canada",
    "australia",
    "singapore",
    "malaysia",
    "pakistan",
    "qatar",
    "kuwait",
    "oman",
    "bahrain",
    "japan",
  ].includes(currentScreen);
  const isCalculatorActive = currentScreen === "calculator";
  const isNewsActive = currentScreen === "news";

  return (
    <nav aria-label="Mobile quick navigation" className="md:hidden fixed bottom-0 left-0 right-0 h-14 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-t border-slate-200 dark:border-zinc-800 flex justify-around items-center z-50 px-2 shadow-lg">
      <button
        type="button"
        onClick={() => onNavigateToScreen("prices")}
        className={`flex flex-col items-center justify-center transition-all ${
          isHomeActive
            ? "text-[#765b00] dark:text-amber-300 bg-[#ffdf94]/40 dark:bg-amber-500/20 rounded-xl px-3 py-1 font-bold"
            : "text-slate-600 dark:text-zinc-300 hover:text-[#765b00] dark:hover:text-amber-300 px-3 py-1"
        }`}
      >
        <span aria-hidden="true" className="text-sm">🏠</span>
        <span className="text-[10px] font-bold">Home</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigateToScreen("countries")}
        className={`flex flex-col items-center justify-center transition-all ${
          isCountriesActive
            ? "text-[#765b00] dark:text-amber-300 bg-[#ffdf94]/40 dark:bg-amber-500/20 rounded-xl px-3 py-1 font-bold"
            : "text-slate-600 dark:text-zinc-300 hover:text-[#765b00] dark:hover:text-amber-300 px-3 py-1"
        }`}
      >
        <span aria-hidden="true" className="text-sm">🌐</span>
        <span className="text-[10px] font-bold">Countries</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigateToScreen("calculator")}
        className={`flex flex-col items-center justify-center transition-all ${
          isCalculatorActive
            ? "text-[#765b00] dark:text-amber-300 bg-[#ffdf94]/40 dark:bg-amber-500/20 rounded-xl px-3 py-1 font-bold"
            : "text-slate-600 dark:text-zinc-300 hover:text-[#765b00] dark:hover:text-amber-300 px-3 py-1"
        }`}
      >
        <span aria-hidden="true" className="text-sm">🧮</span>
        <span className="text-[10px] font-bold">Calculator</span>
      </button>

      <button
        type="button"
        onClick={() => onNavigateToScreen("news")}
        className={`flex flex-col items-center justify-center transition-all ${
          isNewsActive
            ? "text-[#765b00] dark:text-amber-300 bg-[#ffdf94]/40 dark:bg-amber-500/20 rounded-xl px-3 py-1 font-bold"
            : "text-slate-600 dark:text-zinc-300 hover:text-[#765b00] dark:hover:text-amber-300 px-3 py-1"
        }`}
      >
        <span aria-hidden="true" className="text-sm">📰</span>
        <span className="text-[10px] font-bold">News</span>
      </button>
    </nav>
  );
}
