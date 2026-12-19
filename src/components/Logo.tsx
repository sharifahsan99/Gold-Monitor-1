import React, { useState } from "react";
import logoBrandImg from "../assets/images/gold_monitor_logo.png";

interface LogoProps {
  variant?: "full" | "header" | "footer" | "iconOnly";
  forceDarkSurface?: boolean;
  className?: string;
  onClick?: () => void;
}

const OFFICIAL_LOGO_PATH =
  "/assets/aistudio/GoldMonitor.org_Premium_Logo_7bba70b8.png";
const FAVICON_EMBLEM_PATH =
  "/assets/aistudio/Glossy_Gold_and_Black_3D_G_Emblem_2f3e3a8a.png";

export default function Logo({
  variant = "full",
  forceDarkSurface = false,
  className = "",
  onClick,
}: LogoProps) {
  const isHeader = variant === "header";
  const isFooter = variant === "footer";
  const isIconOnly = variant === "iconOnly";

  const [imgError, setImgError] = useState(false);
  const [iconError, setIconError] = useState(false);

  if (isIconOnly) {
    const iconContent = !iconError ? (
      <img
        src={FAVICON_EMBLEM_PATH || "/favicon.png"}
        alt="GoldMonitor.org Icon"
        width="1254"
        height="1254"
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain drop-shadow-sm"
        loading="eager"
        onError={() => setIconError(true)}
      />
    ) : (
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-[#7B5304] via-[#E2B73B] to-[#FFF5C2] flex items-center justify-center text-slate-950 font-bold text-xs shadow-sm">
        G
      </div>
    );

    if (onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          aria-label="GoldMonitor.org"
          className={`inline-flex items-center justify-center cursor-pointer select-none shrink-0 transition-transform active:scale-95 bg-transparent border-0 p-0 ${className}`}
        >
          {iconContent}
        </button>
      );
    }

    return (
      <div className={`inline-flex items-center justify-center select-none shrink-0 ${className}`}>
        {iconContent}
      </div>
    );
  }

  // Calibrated optical frame for the 2172x724 transparent PNG wordmark.
  // Visible ink sits at y=[179..504] (center 47.2%, height 15.0% of width),
  // so aspect-[5.8/1] removes empty vertical padding while preserving 100% of artwork.
  let frameSizeClasses =
    "w-[250px] sm:w-[295px] md:w-[330px] aspect-[5.8/1]";
  let darkBadgeClasses = forceDarkSurface
    ? "bg-white/95 px-3.5 py-2 rounded-2xl shadow-md"
    : "dark:bg-white/95 dark:px-3.5 dark:py-2 dark:rounded-2xl dark:shadow-sm";

  if (isHeader) {
    frameSizeClasses =
      "w-[176px] min-[380px]:w-[196px] sm:w-[216px] md:w-[168px] lg:w-[230px] xl:w-[265px] aspect-[5.8/1]";
    darkBadgeClasses = forceDarkSurface
      ? "bg-white/95 px-2.5 py-1.5 rounded-xl shadow-sm"
      : "dark:bg-white/95 dark:px-2 dark:py-1.5 dark:rounded-xl dark:shadow-sm";
  } else if (isFooter) {
    frameSizeClasses =
      "w-[235px] sm:w-[275px] md:w-[305px] aspect-[5.8/1]";
  }

  const brandContent = !imgError ? (
    <span className={`inline-flex items-center justify-center shrink-0 ${darkBadgeClasses}`}>
      <span className={`relative block overflow-hidden shrink-0 ${frameSizeClasses}`}>
        <img
          src={OFFICIAL_LOGO_PATH || logoBrandImg || "/gold-monitor-logo.png"}
          alt="GoldMonitor.org - Live Gold Prices & Global Markets"
          width="2172"
          height="724"
          fetchPriority="high"
          decoding="async"
          loading="eager"
          className="absolute left-0 top-1/2 -translate-y-[47.2%] w-full h-auto max-w-none pointer-events-none select-none"
          onError={() => setImgError(true)}
        />
      </span>
    </span>
  ) : (
    <div className="flex flex-col items-start leading-none select-none">
      <div className="flex items-center text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight">
        <span className="text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C2] via-[#E2B73B] to-[#7B5304]">
          Gold
        </span>
        <span className={forceDarkSurface ? "text-slate-100" : "text-[#081B33] dark:text-[#E2E8F0]"}>
          Monitor
        </span>
        <span className="text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C2] via-[#E2B73B] to-[#7B5304]">
          .org
        </span>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label="GoldMonitor.org - Live Gold Prices & Global Markets"
        className={`inline-flex items-center cursor-pointer select-none shrink-0 group transition-all duration-200 hover:opacity-95 active:scale-[0.99] bg-transparent border-0 p-0 text-left ${className}`}
      >
        {brandContent}
      </button>
    );
  }

  return (
    <div className={`inline-flex items-center select-none shrink-0 ${className}`}>
      {brandContent}
    </div>
  );
}
