import React from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import Logo from "./Logo";
import Breadcrumb from "./Breadcrumb";
import { ShieldCheck, Zap, Globe, Mail, Clock, CheckCircle2, Award, FileText } from "lucide-react";

interface AboutUsProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function AboutUs({ onNavigateToScreen }: AboutUsProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/60 dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 font-sans transition-colors">
      <HeaderNavbar activeScreen="about" onNavigateToScreen={onNavigateToScreen} />

      <main className="flex-grow max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-10">
        
        {/* Breadcrumb Navigation: Home > About Us */}
        <Breadcrumb
          onNavigateToScreen={onNavigateToScreen}
          items={[
            { label: "Home", screen: "prices" },
            { label: "About Us", isCurrent: true }
          ]}
        />

        {/* Hero Section */}
        <section className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center justify-center mb-2">
            <Logo variant="full" onClick={() => onNavigateToScreen("prices")} />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold text-[#0b1c30] dark:text-white tracking-tight">
            About Gold Monitor
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-zinc-300 leading-relaxed">
            Your independent, trusted platform for real-time global gold rates, official jeweler association directives, and precise precious metal calculations.
          </p>
        </section>

        {/* Feature Cards Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-[#765b00] dark:text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-lg text-[#0b1c30] dark:text-white">Live Benchmark Data</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Direct market feeds and official jeweler association rates updated hourly for 24K, 22K, 21K, and 18K purity levels.
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-[#765b00] dark:text-amber-400">
              <Globe className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-lg text-[#0b1c30] dark:text-white">Multi-Market Coverage</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              Comprehensive localized pricing across 20+ countries including Bangladesh (BAJUS), India (IBJA), UAE, Saudi Arabia, USA, and UK.
            </p>
          </div>

          <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-[#765b00] dark:text-amber-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="font-bold text-lg text-[#0b1c30] dark:text-white">Editorial Independence</h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
              We operate strictly as an independent data provider with no brokerage, retail sales, or commercial conflict of interest.
            </p>
          </div>
        </section>

        {/* Detailed Narrative Section */}
        <section className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-8 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
          
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-[#0b1c30] dark:text-white font-display flex items-center gap-2">
              <Award className="w-5 h-5 text-[#765b00] dark:text-amber-400" />
              Who We Are & What We Do
            </h2>
            <p>
              <strong>Gold Monitor</strong> (<a href="https://goldmonitor.org" className="text-[#765b00] dark:text-amber-400 underline font-medium">goldmonitor.org</a>) is a global digital publisher and precious metals analytics portal. Our core mission is to bring complete price transparency, real-time benchmark rates, and clear local unit calculations to consumers, jewelers, bullion traders, and investors worldwide.
            </p>
            <p>
              Precious metal pricing varies significantly across global jurisdictions due to domestic currency exchange rates, import tariffs, GST/VAT levies, and regional trade association guidelines (such as the Bangladesh Jewellers Association — BAJUS, and India Bullion and Jewellers Association — IBJA). Gold Monitor aggregates these complex variables into simple, actionable, and verified spot price tables.
            </p>
          </div>

          <div className="border-t border-slate-100 dark:border-zinc-800 pt-6 space-y-4">
            <h2 className="text-xl font-bold text-[#0b1c30] dark:text-white font-display flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#765b00] dark:text-amber-400" />
              Our Core Principles & Standards
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                <span className="font-bold text-[#0b1c30] dark:text-white text-sm">1. Accuracy & Verification</span>
                <p className="text-slate-500 dark:text-zinc-400">
                  Every price published on Gold Monitor undergoes automated cross-validation against international spot feeds (COMEX, LBMA) and local association press releases.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                <span className="font-bold text-[#0b1c30] dark:text-white text-sm">2. Unbiased Independence</span>
                <p className="text-slate-500 dark:text-zinc-400">
                  We do not accept paid placements to manipulate bullion rates. Our rate tables reflect true benchmark prices without hidden surcharges or markup bias.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                <span className="font-bold text-[#0b1c30] dark:text-white text-sm">3. Local Unit Precision</span>
                <p className="text-slate-500 dark:text-zinc-400">
                  We translate global ounce benchmarks into traditional domestic weights including Vori/Bhori (11.66g), Tola (11.66g), Grams (1g, 8g, 10g, 100g), and Kilograms.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-200/60 dark:border-zinc-700/60 space-y-1.5">
                <span className="font-bold text-[#0b1c30] dark:text-white text-sm">4. Data Privacy Commitment</span>
                <p className="text-slate-500 dark:text-zinc-400">
                  We respect user privacy. Accessing our live rate charts, converters, and historical records requires no registration or personal identity disclosure.
                </p>
              </div>
            </div>
          </div>

          {/* Contact Box */}
          <div className="border-t border-slate-100 dark:border-zinc-800 pt-6">
            <div className="bg-amber-500/10 dark:bg-amber-500/5 border border-amber-500/20 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="font-bold text-[#0b1c30] dark:text-white text-base flex items-center gap-2">
                  <Mail className="w-5 h-5 text-[#765b00] dark:text-amber-400" />
                  Contact & Inquiry
                </h3>
                <p className="text-xs text-slate-600 dark:text-zinc-300">
                  Have questions, press inquiries, or feedback about our price feeds? Reach our editorial team directly at:
                </p>
                <a 
                  href="mailto:info@goldmonitor.org" 
                  className="inline-block text-sm sm:text-base font-bold text-[#765b00] dark:text-amber-400 hover:underline pt-1"
                >
                  info@goldmonitor.org
                </a>
              </div>

              <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-1 bg-white dark:bg-zinc-900 p-3.5 rounded-xl border border-slate-200/80 dark:border-zinc-800 shrink-0">
                <div className="flex items-center gap-1.5 font-semibold text-[#0b1c30] dark:text-zinc-200">
                  <Clock className="w-3.5 h-3.5 text-emerald-500" />
                  Response Time
                </div>
                <p>24 – 48 Business Hours</p>
              </div>
            </div>
          </div>

        </section>

      </main>

      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
