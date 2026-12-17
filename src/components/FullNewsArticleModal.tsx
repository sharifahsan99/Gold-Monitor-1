import React, { useState, useEffect } from "react";
import { 
  X, 
  Clock, 
  Calendar, 
  User, 
  Share2, 
  Check, 
  Copy, 
  Globe, 
  Sparkles, 
  Eye, 
  ChevronRight,
  ExternalLink,
  BookOpen
} from "lucide-react";
import { NewsArticleItem, cleanArticleHtml } from "../lib/newsStore";
import { CMSArticle } from "../lib/cmsStore";

interface FullNewsArticleModalProps {
  article: NewsArticleItem | CMSArticle | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigateToScreen?: (screenId: string) => void;
}

const COUNTRY_NAME_MAP: Record<string, { name: string; flag: string }> = {
  BD: { name: "Bangladesh", flag: "🇧🇩" },
  IN: { name: "India", flag: "🇮🇳" },
  US: { name: "United States", flag: "🇺🇸" },
  AE: { name: "UAE (Dubai)", flag: "🇦🇪" },
  SA: { name: "Saudi Arabia", flag: "🇸🇦" },
  GB: { name: "United Kingdom", flag: "🇬🇧" },
  CA: { name: "Canada", flag: "🇨🇦" },
  AU: { name: "Australia", flag: "🇦🇺" },
  SG: { name: "Singapore", flag: "🇸🇬" },
  MY: { name: "Malaysia", flag: "🇲🇾" },
  PK: { name: "Pakistan", flag: "🇵🇰" },
  QA: { name: "Qatar", flag: "🇶🇦" },
  KW: { name: "Kuwait", flag: "🇰🇼" },
  OM: { name: "Oman", flag: "🇴🇲" },
  BH: { name: "Bahrain", flag: "🇧🇭" },
  JP: { name: "Japan", flag: "🇯🇵" },
  GLOBAL: { name: "Global Markets", flag: "🌐" }
};

export default function FullNewsArticleModal({ 
  article, 
  isOpen, 
  onClose,
  onNavigateToScreen 
}: FullNewsArticleModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !article) return null;

  const articleUrl = typeof window !== "undefined" ? `${window.location.origin}/news/${article.slug || article.id}` : `/news/${article.slug || article.id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(articleUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const whatsappShareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `*${article.title}*\nRead more at GoldMonitor: ${articleUrl}`
  )}`;

  const facebookShareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`;

  // Extract target countries
  const targetCodes: string[] = Array.isArray(article.targetCountries) && article.targetCountries.length > 0
    ? article.targetCountries
    : article.targetCountry
    ? [article.targetCountry]
    : [article.region || "GLOBAL"];

  const articleContent = article.content || article.excerpt;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      {/* Dimmed Overlay Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity" 
        onClick={onClose} 
      />

      {/* Main Modal Card container */}
      <div className="relative w-full max-w-4xl max-h-[96vh] sm:max-h-[92vh] bg-white dark:bg-zinc-900 rounded-xl sm:rounded-3xl border border-slate-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col z-10 text-slate-800 dark:text-zinc-100 my-auto">
        
        {/* Top Header Bar */}
        <div className="sticky top-0 z-20 px-3.5 sm:px-5 py-2 sm:py-3 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 bg-amber-500/10 text-[#765b00] dark:text-amber-400 text-[10px] sm:text-xs font-bold rounded-lg uppercase tracking-wider font-mono">
              {article.category || "Bullion News"}
            </span>
            <span className="text-slate-300 dark:text-zinc-700">•</span>
            <span className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 font-medium flex items-center gap-1">
              <Clock className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {article.readTime || "4 min read"}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleCopyLink}
              title="Copy Article Link"
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer text-[11px] sm:text-xs font-bold flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              <span className="hidden sm:inline">{copied ? "Copied!" : "Share"}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1 sm:p-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-400 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Article Body */}
        <div className="overflow-y-auto p-3 sm:p-7 space-y-2.5 sm:space-y-4">
          
          {/* Article Title */}
          <h1 className="font-display font-extrabold sm:font-black text-lg sm:text-2xl md:text-3xl text-[#0b1c30] dark:white leading-snug sm:leading-tight mt-0.5 tracking-tight">
            {article.title}
          </h1>

          {/* Author & Date Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 py-1.5 sm:py-3 border-y border-slate-100 dark:border-zinc-800 text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-amber-500/20 text-[#765b00] dark:text-amber-300 flex items-center justify-center font-bold text-xs sm:text-sm">
                {(article.author || "A")[0]}
              </div>
              <div>
                <p className="font-bold text-slate-800 dark:text-zinc-200 text-xs sm:text-sm leading-tight">{article.author || "Shariful Islam"}</p>
                <p className="text-[9px] sm:text-[10px] text-amber-600 dark:text-amber-400 font-semibold leading-none">Digital Marketer & Content Writer</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-4 text-slate-400 font-mono text-[10px] sm:text-xs">
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {article.date}
              </span>
              {article.views !== undefined && (
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> {typeof article.views === "number" ? article.views.toLocaleString() : article.views} reads
                </span>
              )}
            </div>
          </div>

          {/* Featured Image */}
          {article.imageUrl && (
            <div className="rounded-lg sm:rounded-2xl overflow-hidden border border-slate-200/80 dark:border-zinc-800 shadow-sm bg-slate-100 dark:bg-zinc-800">
              <img 
                src={article.imageUrl} 
                alt={article.imageAlt || article.title}
                className="w-full max-h-[220px] sm:max-h-[440px] object-cover"
              />
              {article.imageCaption && (
                <p className="p-1.5 sm:p-3 text-center text-[10px] sm:text-xs text-slate-500 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-850 italic border-t border-slate-100 dark:border-zinc-800">
                  📷 {article.imageCaption}
                </p>
              )}
            </div>
          )}

          {/* Excerpt / Subheading highlight */}
          {article.excerpt && (
            <div className="p-2.5 sm:p-4 bg-amber-500/10 dark:bg-amber-500/15 border-l-3 sm:border-l-4 border-amber-500 rounded-r-lg sm:rounded-r-xl text-slate-700 dark:text-zinc-200 text-xs sm:text-sm font-medium leading-snug sm:leading-relaxed italic my-1 sm:my-2">
              "{article.excerpt}"
            </div>
          )}

          {/* Full HTML Content */}
          <div 
            className="prose dark:prose-invert max-w-none text-slate-700 dark:text-zinc-200 text-[14px] sm:text-base leading-normal sm:leading-relaxed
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
            dangerouslySetInnerHTML={{ __html: cleanArticleHtml(articleContent) }}
          />

          {/* Share & Social Footer */}
          <div className="pt-3.5 sm:pt-6 border-t border-slate-100 dark:border-zinc-800 space-y-2.5 sm:space-y-4">
            <h4 className="font-bold text-[11px] sm:text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5" /> Share this report with investors & trade networks:
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                onClick={handleCopyLink}
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-[11px] sm:text-xs font-bold text-slate-700 dark:text-zinc-200 rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Link Copied!" : "Copy Link"}
              </button>
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-emerald-600 hover:bg-emerald-700 text-[11px] sm:text-xs font-bold text-white rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Share via WhatsApp</span>
              </a>
              <a
                href={facebookShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 sm:px-4 sm:py-2 bg-blue-600 hover:bg-blue-700 text-[11px] sm:text-xs font-bold text-white rounded-lg sm:rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Share via Facebook</span>
              </a>
            </div>
          </div>

        </div>

        {/* Footer actions */}
        <div className="px-3.5 sm:px-6 py-2.5 sm:py-4 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-[11px] sm:text-xs">
          <span className="text-slate-400 font-medium truncate mr-2">GoldMonitor Official Intelligence</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 sm:px-5 sm:py-2 bg-[#765b00] hover:bg-amber-600 text-white font-bold rounded-lg sm:rounded-xl transition-all cursor-pointer shadow-xs shrink-0"
          >
            Close Reader
          </button>
        </div>

      </div>
    </div>
  );
}
