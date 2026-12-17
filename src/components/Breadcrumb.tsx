import React from "react";
import { Home, ChevronRight } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  screen?: string;
  path?: string;
  onClick?: () => void;
  isCurrent?: boolean;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  onNavigateToScreen?: (screen: string, path?: string) => void;
  className?: string;
}

export default function Breadcrumb({ items, onNavigateToScreen, className = "" }: BreadcrumbProps) {
  const DOMAIN = "https://goldmonitor.org";

  const getItemPath = (item: BreadcrumbItem, index: number): string => {
    if (index === 0) return "/";
    if (item.path) return item.path.startsWith("/") ? item.path : `/${item.path}`;
    if (item.screen) {
      if (item.screen === "prices") return "/";
      if (item.screen === "history") return "/gold-price-history/";
      if (item.screen === "about") return "/about/";
      if (item.screen === "contact") return "/contact-us";
      if (item.screen === "terms_and_conditions" || item.screen === "terms") return "/terms-and-conditions";
      return `/${item.screen}`;
    }
    const labelLower = item.label.trim().toLowerCase();
    if (labelLower === "news") return "/news";
    if (labelLower === "countries") return "/countries";
    if (labelLower === "calculator" || labelLower === "gold calculator") return "/calculator";
    if ((item.isCurrent || index === items.length - 1) && typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      if (currentPath === "/gold-calculator" || currentPath === "/gold-calculator/") return "/calculator";
      return currentPath || "/";
    }
    return "/";
  };

  const getItemUrl = (item: BreadcrumbItem, index: number): string => {
    return `${DOMAIN}${getItemPath(item, index)}`;
  };

  return (
    <nav
      aria-label="Breadcrumb"
      className={`flex items-center text-xs text-slate-600 dark:text-zinc-400 font-medium ${className}`}
    >
      <ol
        className="flex items-center flex-wrap gap-1.5"
        itemScope
        itemType="https://schema.org/BreadcrumbList"
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1 || item.isCurrent;
          const position = index + 1;
          const itemPath = getItemPath(item, index);
          const itemUrl = getItemUrl(item, index);

          return (
            <li
              key={`${item.label}-${index}`}
              itemProp="itemListElement"
              itemScope
              itemType="https://schema.org/ListItem"
              className="flex items-center gap-1.5"
            >
              {index > 0 && (
                <ChevronRight
                  className="w-3 h-3 text-slate-400 dark:text-zinc-600 shrink-0 select-none"
                  aria-hidden="true"
                />
              )}

              {isLast ? (
                <span
                  itemProp="name"
                  aria-current="page"
                  className="font-semibold text-slate-900 dark:text-white line-clamp-1 max-w-[130px] xs:max-w-[190px] sm:max-w-md"
                >
                  {item.label}
                </span>
              ) : (
                <a
                  href={itemPath}
                  onClick={(e) => {
                    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) {
                      return;
                    }
                    e.preventDefault();
                    if (item.onClick) {
                      item.onClick();
                    } else if (item.screen && onNavigateToScreen) {
                      onNavigateToScreen(item.screen, item.path);
                    }
                  }}
                  className="flex items-center gap-1 hover:text-amber-600 dark:hover:text-amber-400 transition-colors cursor-pointer select-none"
                >
                  {index === 0 && <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span itemProp="name">{item.label}</span>
                </a>
              )}
              <meta itemProp="position" content={String(position)} />
              <link itemProp="item" href={itemUrl} />
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
