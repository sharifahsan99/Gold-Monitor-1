import React, { useState } from "react";
import logoBrandImg from "../assets/images/gold_monitor_logo.png";

interface LogoProps {
  variant?: "full" | "header" | "footer" | "iconOnly";
  forceDarkSurface?: boolean;
  className?: string;
  onClick?: () => void;
}

const LIGHT_MODE_LOGO_PATH = "/assets/logos/goldmonitor-logo-light.png";
const DARK_MODE_LOGO_PATH = "/assets/logos/goldmonitor-logo-dark.png";
const FALLBACK_LIGHT_LOGO_PATH =
  "/assets/aistudio/Glossy_Gold_and_Black_Logo__1__44bb08cf.png";
const FALLBACK_DARK_LOGO_PATH =
  "/assets/aistudio/GoldMonitor.org_Metallic_Logo_fa70c1f5.png";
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

  const [lightSrc, setLightSrc] = useState(LIGHT_MODE_LOGO_PATH);
  const [darkSrc, setDarkSrc] = useState(DARK_MODE_LOGO_PATH);
  const [lightImgError, setLightImgError] = useState(false);
  const [darkImgError, setDarkImgError] = useState(false);
  const [iconError, setIconError] = useState(false);

  const handleLightError = () => {
    if (lightSrc !== FALLBACK_LIGHT_LOGO_PATH) {
      setLightSrc(FALLBACK_LIGHT_LOGO_PATH);
    } else {
      setLightImgError(true);
    }
  };

  const handleDarkError = () => {
    if (darkSrc !== FALLBACK_DARK_LOGO_PATH) {
      setDarkSrc(FALLBACK_DARK_LOGO_PATH);
    } else {
      setDarkImgError(true);
    }
  };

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

  // Calibrated optical sizing for the tight-cropped spaced metallic wordmark (~6.4:1)
  let sizeClasses =
    "h-10 sm:h-11 md:h-12 w-auto max-w-[260px] sm:max-w-[300px] md:max-w-[320px]";
  if (isHeader) {
    sizeClasses =
      "h-8 sm:h-9 md:h-10 lg:h-[42px] w-auto max-w-[215px] sm:max-w-[250px] md:max-w-[285px]";
  } else if (isFooter) {
    sizeClasses =
      "h-9 sm:h-10 md:h-11 w-auto max-w-[240px] sm:max-w-[290px]";
  }

  const renderFallbackText = (isDarkThemeText: boolean) => (
    <div className="flex flex-col items-start leading-none select-none">
      <div className="flex items-center text-lg sm:text-xl md:text-2xl font-serif font-black tracking-tight">
        <span className="text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C2] via-[#E2B73B] to-[#7B5304]">
          Gold
        </span>
        <span className={isDarkThemeText ? "text-slate-100" : "text-[#081B33] dark:text-[#E2E8F0]"}>
          Monitor
        </span>
        <span className="text-transparent bg-clip-text bg-gradient-to-b from-[#FFF5C2] via-[#E2B73B] to-[#7B5304]">
          .org
        </span>
      </div>
    </div>
  );

  const brandContent = forceDarkSurface ? (
    !darkImgError ? (
      <img
        src={darkSrc}
        alt="GoldMonitor.org - Live Gold Prices & Global Markets"
        width="2364"
        height="381"
        fetchPriority="high"
        decoding="async"
        loading="eager"
        className={`${sizeClasses} object-contain transition-transform duration-200`}
        onError={handleDarkError}
      />
    ) : (
      renderFallbackText(true)
    )
  ) : !lightImgError && !darkImgError ? (
    <>
      <img
        src={lightSrc || logoBrandImg || "/gold-monitor-logo.png"}
        alt="GoldMonitor.org - Live Gold Prices & Global Markets"
        width="2337"
        height="363"
        fetchPriority="high"
        decoding="async"
        loading="eager"
        className={`block dark:hidden ${sizeClasses} object-contain transition-transform duration-200`}
        onError={handleLightError}
      />
      <img
        src={darkSrc}
        alt="GoldMonitor.org - Live Gold Prices & Global Markets"
        width="2364"
        height="381"
        fetchPriority="high"
        decoding="async"
        loading="eager"
        className={`hidden dark:block ${sizeClasses} object-contain transition-transform duration-200`}
        onError={handleDarkError}
      />
    </>
  ) : (
    renderFallbackText(false)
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
