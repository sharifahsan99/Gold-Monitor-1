import React from "react";
import HeaderNavbar from "./HeaderNavbar";
import Footer from "./Footer";
import Breadcrumb from "./Breadcrumb";
import { ShieldCheck, Lock, Eye, Mail, FileText, CheckCircle2 } from "lucide-react";

interface PrivacyPolicyProps {
  onNavigateToScreen: (screenId: string) => void;
}

export default function PrivacyPolicy({ onNavigateToScreen }: PrivacyPolicyProps) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/60 dark:bg-zinc-950 text-[#0b1c30] dark:text-zinc-100 font-sans transition-colors">
      <HeaderNavbar activeScreen="privacy" onNavigateToScreen={onNavigateToScreen} />

      <main className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full space-y-8">
        
        {/* Breadcrumb Navigation: Home > Privacy Policy */}
        <Breadcrumb
          onNavigateToScreen={onNavigateToScreen}
          items={[
            { label: "Home", screen: "prices" },
            { label: "Privacy Policy", isCurrent: true }
          ]}
        />

        {/* Page Header */}
        <div className="border-b border-slate-200 dark:border-zinc-800 pb-6">
          <div className="flex items-center gap-2 text-[#765b00] dark:text-amber-400 font-bold text-xs uppercase tracking-wider mb-2">
            <ShieldCheck className="w-4 h-4" />
            Data Protection & Transparency
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#0b1c30] dark:text-white tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2">
            Effective Date: May 1, 2024 • Last Updated: August 2026 • Published by Gold Monitor (<a href="https://goldmonitor.org" className="underline hover:text-[#765b00]">goldmonitor.org</a>)
          </p>
        </div>

        {/* Document Body */}
        <div className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-8 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
          
          <div className="p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/80 text-xs text-slate-600 dark:text-zinc-300 space-y-2">
            <span className="font-bold text-[#0b1c30] dark:text-white text-sm block">Privacy Summary</span>
            <p>
              At <strong>Gold Monitor</strong>, accessible from <a href="https://goldmonitor.org" className="text-[#765b00] dark:text-amber-400 underline font-medium">https://goldmonitor.org</a>, one of our main priorities is the privacy of our visitors. This Privacy Policy document contains types of information that is collected and recorded by Gold Monitor and how we use it.
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              1. Information We Collect
            </h2>
            <p>
              Gold Monitor operates as a public financial information resource. You can browse live gold rates, view carat pricing matrices, and run currency calculations without registering an account or disclosing personally identifiable information (PII).
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <li><strong>Log Files:</strong> Following standard internet server procedures, Gold Monitor uses log files. These files log visitors when they visit websites. The information collected includes internet protocol (IP) addresses, browser type, Internet Service Provider (ISP), date and time stamp, referring/exit pages, and number of clicks. These are not linked to any information that is personally identifiable.</li>
              <li><strong>Local Storage Preferences:</strong> We use your browser's LocalStorage to save your theme preference (Light/Dark mode) and selected default country currency preference for a seamless user experience.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              2. Cookies & Google AdSense / Third-Party Advertising
            </h2>
            <p>
              Gold Monitor may display advertisements served by Google AdSense and third-party advertising networks to support free public access to our price feeds.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-500 dark:text-zinc-400">
              <li><strong>Google DoubleClick DART Cookie:</strong> Google, as a third-party vendor, uses cookies to serve ads on Gold Monitor. Google's use of DART cookies enables it to serve ads to our site visitors based upon their visit to goldmonitor.org and other sites on the Internet.</li>
              <li><strong>Opting Out:</strong> Visitors may choose to decline or disable the use of DART cookies by visiting the Google Ad and Content Network Privacy Policy at <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="text-[#765b00] dark:text-amber-400 underline">https://policies.google.com/technologies/ads</a>.</li>
              <li><strong>Cookie Management:</strong> You can choose to disable cookies through your individual browser options. Detailed information about cookie management with specific web browsers can be found at the browsers' respective websites.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              3. How We Use Your Information
            </h2>
            <p>
              We use the collected non-personal information in various ways, including to:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-500 dark:text-zinc-400">
              <li>Provide, operate, and maintain our global precious metal price database.</li>
              <li>Improve, personalize, and expand our calculators and charts.</li>
              <li>Understand and analyze how visitors navigate and utilize our country rate pages.</li>
              <li>Develop new features, country rate indexes, and API rate calculators.</li>
              <li>Detect and prevent server bandwidth abuse or malicious automated scraping.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              4. GDPR Privacy Rights (Data Protection Rights)
            </h2>
            <p>
              We would like to make sure you are fully aware of all of your data protection rights. Every user is entitled to the following under European Union GDPR regulations:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-500 dark:text-zinc-400">
              <li><strong>The right to access:</strong> You have the right to request copies of your personal data.</li>
              <li><strong>The right to rectification:</strong> You have the right to request that we correct any information you believe is inaccurate.</li>
              <li><strong>The right to erasure:</strong> You have the right to request that we erase your personal data, under certain conditions.</li>
              <li><strong>The right to restrict processing:</strong> You have the right to request that we restrict the processing of your personal data.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              5. CCPA Privacy Rights (Do Not Sell My Personal Information)
            </h2>
            <p>
              Under the California Consumer Privacy Act (CCPA), California consumers have the right to request that a business disclose the categories and specific pieces of personal data collected, request deletion, and request that a business not sell their personal data. Gold Monitor does not sell personal information to third parties.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              6. Children's Online Privacy Protection (COPPA)
            </h2>
            <p>
              Another part of our priority is adding protection for children while using the internet. Gold Monitor does not knowingly collect any Personal Identifiable Information from children under the age of 13.
            </p>
          </section>

          {/* Contact Section */}
          <section className="border-t border-slate-100 dark:border-zinc-800 pt-6">
            <div className="p-6 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-200/80 dark:border-zinc-700/80 space-y-2">
              <h2 className="text-base font-bold text-[#0b1c30] dark:text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#765b00] dark:text-amber-400" />
                Contact Our Privacy Team
              </h2>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                If you have additional questions or require more information about our Privacy Policy, do not hesitate to contact us at our official email address:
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
