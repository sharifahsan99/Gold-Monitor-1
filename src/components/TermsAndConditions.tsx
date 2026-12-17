import React from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import Breadcrumb from "./Breadcrumb";
import { FileText, ShieldAlert, Scale, Mail, AlertTriangle } from "lucide-react";

interface TermsAndConditionsProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function TermsAndConditions({ onNavigateToScreen }: TermsAndConditionsProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/60 dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 font-sans transition-colors">
      <HeaderNavbar activeScreen="terms_and_conditions" onNavigateToScreen={onNavigateToScreen} />

      <main className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8">
        
        {/* Breadcrumb Navigation: Home > Terms & Conditions */}
        <Breadcrumb
          onNavigateToScreen={onNavigateToScreen}
          items={[
            { label: "Home", screen: "prices" },
            { label: "Terms & Conditions", isCurrent: true }
          ]}
        />

        {/* Page Header */}
        <div className="border-b border-slate-200 dark:border-zinc-800 pb-6">
          <div className="flex items-center gap-2 text-[#765b00] dark:text-amber-400 font-bold text-xs uppercase tracking-wider mb-2">
            <Scale className="w-4 h-4" />
            Legal Terms & User Agreement
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0b1c30] dark:text-white tracking-tight">
            Terms and Conditions
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2">
            Effective Date: May 1, 2024 • Last Updated: August 2026 • Published by Gold Monitor (<a href="https://goldmonitor.org" className="underline hover:text-[#765b00]">goldmonitor.org</a>)
          </p>
        </div>

        {/* Document Body */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-8 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
          
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              1. Agreement to Terms and Conditions
            </h2>
            <p>
              By accessing or using the website located at <a href="https://goldmonitor.org" className="text-[#765b00] dark:text-amber-400 underline font-medium">https://goldmonitor.org</a> (including all subpages, mobile views, calculators, widgets, and data feeds), you agree to comply with and be legally bound by these <strong>Terms and Conditions</strong>. If you do not agree with any part of these terms, you must discontinue using our services immediately.
            </p>
          </section>

          {/* Critical Financial Disclaimer Box */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              2. Financial & Investment Disclaimer (Informational Use Only)
            </h2>
            <p>
              All precious metal prices, carat matrices (24K, 22K, 21K, 18K), silver rates, historical charts, currency conversion tools, and market news published on Gold Monitor are provided exclusively for <strong>general informational and educational purposes</strong>.
            </p>
            <div className="p-5 bg-amber-500/10 dark:bg-amber-500/5 rounded-2xl border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm text-amber-800 dark:text-amber-300">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                Important Financial Notice
              </div>
              <p>
                <strong>Gold Monitor does not provide personalized financial advice, investment recommendations, tax guidance, or brokerage trading services.</strong> Precious metals (gold, silver, platinum) are volatile commodities subject to market fluctuations. Always consult a qualified, licensed financial advisor or certified jeweler before executing commercial bullion transactions.
              </p>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              3. Data Feeds & Accuracy of Rates
            </h2>
            <p>
              Gold Monitor aggregates live spot rates from global commodity exchanges (such as COMEX and LBMA) alongside daily press releases issued by official jeweler associations (including BAJUS in Bangladesh and IBJA in India).
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <li>While we make every effort to maintain accurate, up-to-second price calculations, local jeweller retail rates may vary due to custom making charges, local taxes (VAT/GST), and shop-specific premiums.</li>
              <li>Data is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of any kind, express or implied. Gold Monitor assumes no liability for errors, delays, or omissions in price feeds.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              4. Intellectual Property & Usage Limits
            </h2>
            <p>
              The content, layout, branding, logos, calculation formulas, and design elements of Gold Monitor are protected by applicable intellectual property, copyright, and trademark laws.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <li><strong>Permitted Use:</strong> You are granted a non-exclusive, non-transferable license to view and use Gold Monitor for personal, non-commercial reference.</li>
              <li><strong>Prohibited Actions:</strong> Un-authorized automated scraping, systematic data extraction, mass copying of price feeds, or re-publishing rate data without explicit attribution to Gold Monitor is strictly prohibited.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              5. Limitation of Liability
            </h2>
            <p>
              In no event shall Gold Monitor, its publishers, authors, or affiliates be liable for any direct, indirect, incidental, consequential, or punitive damages arising out of your access to, use of, or inability to use this website or reliance upon any price data or calculation results provided herein.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              6. Third-Party Links & External Sources
            </h2>
            <p>
              Gold Monitor may contain hyper-links to external websites, news sources, or association portals. We do not endorse or assume responsibility for the content, privacy policies, or practices of any third-party websites.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              7. Modifications to Terms
            </h2>
            <p>
              Gold Monitor reserves the right to revise or update these Terms and Conditions at any time without prior notice. By continuing to use the site after changes are posted, you agree to be bound by the revised terms.
            </p>
          </section>

          {/* Contact Section */}
          <section className="border-t border-slate-100 dark:border-zinc-800 pt-6">
            <div className="p-6 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/80 space-y-2">
              <h2 className="text-base font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#765b00] dark:text-amber-400" />
                Legal Contact & Inquiries
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                If you have questions regarding these Terms and Conditions or wish to report a data discrepancy, please contact us at:
              </p>
              <a 
                href="mailto:info@goldmonitor.org" 
                className="inline-block font-bold text-sm text-[#765b00] dark:text-amber-400 hover:underline pt-1"
              >
                info@goldmonitor.org
              </a>
            </div>
          </section>

        </div>

      </main>

      <Footer onNavigateToScreen={onNavigateToScreen} />
    </div>
  );
}
