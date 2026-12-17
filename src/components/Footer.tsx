import React from "react";
import Logo from "./Logo";

interface FooterProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function Footer({ onNavigateToScreen }: FooterProps) {
  return (
    <footer className="bg-white dark:bg-zinc-900 border-t border-slate-200/80 dark:border-zinc-800 pt-10 pb-20 md:pb-10 px-4 sm:px-8 mt-12 transition-colors">
      <div className="max-w-[1440px] mx-auto flex flex-col items-center text-center space-y-6">
        
        {/* Brand Logo */}
        <Logo 
          variant="full" 
          onClick={() => onNavigateToScreen("prices")} 
        />

        {/* Short Subtitle */}
        <p className="text-xs text-slate-600 dark:text-zinc-300 max-w-md leading-relaxed font-medium">
          Your trusted benchmark for live global gold rates, carat price charts, bullion indices, and localized precious metal analysis.
        </p>

        {/* Simple Navigation Links */}
        <nav aria-label="Footer navigation" className="flex flex-wrap justify-center items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-700 dark:text-zinc-300">
          <a
            href="/"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("prices"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Live Gold Prices
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/countries"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("countries"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Country Directory
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/gold-price-history/"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("history"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Gold Price History
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/calculator"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("calculator"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Gold Calculator
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/news"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("news"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Market News
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/about/"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("about"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            About Us
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/contact-us"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("contact"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Contact Us
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/terms-and-conditions"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("terms_and_conditions"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Terms and Conditions
          </a>
          <span aria-hidden="true" className="text-slate-400 dark:text-zinc-600 hidden sm:inline">•</span>

          <a
            href="/privacy"
            onClick={(e) => { e.preventDefault(); onNavigateToScreen("privacy"); }}
            className="hover:text-[#765b00] dark:hover:text-amber-400 transition-colors cursor-pointer"
          >
            Privacy Policy
          </a>
        </nav>

        {/* Divider */}
        <div className="w-full max-w-2xl border-t border-slate-100 dark:border-zinc-800/80 my-2"></div>

        {/* Copyright */}
        <div className="text-[11px] text-slate-600 dark:text-zinc-400 font-medium">
          © {new Date().getFullYear()} Gold Monitor. All rights reserved. Real-Time Gold Price Tracking.
        </div>

      </div>
    </footer>
  );
}
