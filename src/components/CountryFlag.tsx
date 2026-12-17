import React, { useState } from "react";

interface CountryFlagProps {
  code?: string;
  countryName?: string;
  flagEmoji?: string;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
  decorative?: boolean;
}

export default function CountryFlag({ 
  code, 
  countryName, 
  flagEmoji, 
  className,
  size = "md",
  decorative = false,
}: CountryFlagProps) {
  const [imgError, setImgError] = useState(false);

  let isoCode = code ? code.trim().toLowerCase() : "";

  if (!isoCode && countryName) {
    const nameMap: Record<string, string> = {
      "united states": "us",
      "usa": "us",
      "uae": "ae",
      "uae (dubai)": "ae",
      "united arab emirates": "ae",
      "saudi arabia": "sa",
      "india": "in",
      "united kingdom": "gb",
      "uk": "gb",
      "bangladesh": "bd",
      "canada": "ca",
      "australia": "au",
      "singapore": "sg",
      "malaysia": "my",
      "pakistan": "pk",
      "qatar": "qa",
      "kuwait": "kw",
      "oman": "om",
      "bahrain": "bh",
      "japan": "jp",
      "turkey": "tr",
      "afghanistan": "af",
      "thailand": "th",
      "slovakia": "sk",
      "denmark": "dk",
      "argentina": "ar",
      "germany": "de",
      "france": "fr",
      "mexico": "mx",
      "switzerland": "ch",
      "china": "cn",
      "italy": "it",
      "spain": "es",
      "austria": "at"
    };
    isoCode = nameMap[countryName.toLowerCase()] || "";
  }

  // If isoCode is 2 chars and non-empty, use flagcdn
  if (isoCode && isoCode.length === 2 && !imgError) {
    const sizeClasses = {
      sm: "w-4 h-3",
      md: "w-5 h-3.5",
      lg: "w-6 h-4.5",
      xl: "w-8 h-6"
    };

    const dimensions = className || sizeClasses[size] || "w-5 h-3.5";

    return (
      <img
        src={`https://flagcdn.com/w80/${isoCode}.png`}
        srcSet={`https://flagcdn.com/w160/${isoCode}.png 2x`}
        alt={decorative ? "" : (countryName ? `${countryName} flag` : code ? `${code} flag` : "Country flag")}
        aria-hidden={decorative || undefined}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`inline-block object-cover rounded-[3px] shadow-xs border border-slate-200/80 dark:border-zinc-700/80 shrink-0 align-middle ${dimensions}`}
        loading="lazy"
      />
    );
  }

  return (
    <span className="inline-block shrink-0 leading-none align-middle font-normal">
      {flagEmoji || "🌐"}
    </span>
  );
}
