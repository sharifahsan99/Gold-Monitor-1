/**
 * GeoRouter: Automated Geo-IP and Location-based Country Detection & Redirection Engine
 * Detects visitor's country (from IP Geolocation, Timezone, and Browser Locale)
 * and seamlessly navigates them to their country's gold price page.
 */

export interface CountryGeoConfig {
  code: string;
  name: string;
  nativeName?: string;
  screenId: string;
  path: string;
  currency: string;
  symbol: string;
  flagCode: string;
  geoPosition: string; // latitude; longitude for SEO
  region: string;
}

export const SUPPORTED_COUNTRY_GEO_MAP: Record<string, CountryGeoConfig> = {
  BD: {
    code: "BD",
    name: "Bangladesh",
    nativeName: "বাংলাদেশ",
    screenId: "bangladesh",
    path: "/bangladesh-gold-price",
    currency: "BDT",
    symbol: "৳",
    flagCode: "bd",
    geoPosition: "23.6850;90.3563",
    region: "BD",
  },
  IN: {
    code: "IN",
    name: "India",
    nativeName: "भारत",
    screenId: "india",
    path: "/india-gold-price",
    currency: "INR",
    symbol: "₹",
    flagCode: "in",
    geoPosition: "20.5937;78.9629",
    region: "IN",
  },
  US: {
    code: "US",
    name: "United States",
    screenId: "usa",
    path: "/us-gold-price",
    currency: "USD",
    symbol: "$",
    flagCode: "us",
    geoPosition: "37.0902;-95.7129",
    region: "US",
  },
  AE: {
    code: "AE",
    name: "United Arab Emirates",
    nativeName: "الإمارات",
    screenId: "uae",
    path: "/uae-gold-price",
    currency: "AED",
    symbol: "AED",
    flagCode: "ae",
    geoPosition: "23.4241;53.8478",
    region: "AE",
  },
  SA: {
    code: "SA",
    name: "Saudi Arabia",
    nativeName: "المملكة العربية السعودية",
    screenId: "saudi_arabia",
    path: "/saudi-arabia-gold-price",
    currency: "SAR",
    symbol: "SAR",
    flagCode: "sa",
    geoPosition: "23.8859;45.0792",
    region: "SA",
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    screenId: "uk",
    path: "/united-kingdom-gold-price",
    currency: "GBP",
    symbol: "£",
    flagCode: "gb",
    geoPosition: "55.3781;-3.4360",
    region: "GB",
  },
  CA: {
    code: "CA",
    name: "Canada",
    screenId: "canada",
    path: "/canada-gold-price",
    currency: "CAD",
    symbol: "$",
    flagCode: "ca",
    geoPosition: "56.1304;-106.3468",
    region: "CA",
  },
  AU: {
    code: "AU",
    name: "Australia",
    screenId: "australia",
    path: "/australia-gold-price",
    currency: "AUD",
    symbol: "$",
    flagCode: "au",
    geoPosition: "-25.2744;133.7751",
    region: "AU",
  },
  SG: {
    code: "SG",
    name: "Singapore",
    screenId: "singapore",
    path: "/singapore-gold-price",
    currency: "SGD",
    symbol: "$",
    flagCode: "sg",
    geoPosition: "1.3521;103.8198",
    region: "SG",
  },
  MY: {
    code: "MY",
    name: "Malaysia",
    screenId: "malaysia",
    path: "/malaysia-gold-price",
    currency: "MYR",
    symbol: "RM",
    flagCode: "my",
    geoPosition: "4.2105;101.9758",
    region: "MY",
  },
  PK: {
    code: "PK",
    name: "Pakistan",
    nativeName: "پاکستان",
    screenId: "pakistan",
    path: "/pakistan-gold-price",
    currency: "PKR",
    symbol: "Rs",
    flagCode: "pk",
    geoPosition: "30.3753;69.3451",
    region: "PK",
  },
  QA: {
    code: "QA",
    name: "Qatar",
    nativeName: "قطر",
    screenId: "qatar",
    path: "/qatar-gold-price",
    currency: "QAR",
    symbol: "QAR",
    flagCode: "qa",
    geoPosition: "25.3548;51.1839",
    region: "QA",
  },
  KW: {
    code: "KW",
    name: "Kuwait",
    nativeName: "الكويت",
    screenId: "kuwait",
    path: "/kuwait-gold-price",
    currency: "KWD",
    symbol: "KWD",
    flagCode: "kw",
    geoPosition: "29.3117;47.4818",
    region: "KW",
  },
  OM: {
    code: "OM",
    name: "Oman",
    nativeName: "عمان",
    screenId: "oman",
    path: "/oman-gold-price",
    currency: "OMR",
    symbol: "OMR",
    flagCode: "om",
    geoPosition: "21.4735;55.9754",
    region: "OM",
  },
  BH: {
    code: "BH",
    name: "Bahrain",
    nativeName: "البحرين",
    screenId: "bahrain",
    path: "/bahrain-gold-price",
    currency: "BHD",
    symbol: "BHD",
    flagCode: "bh",
    geoPosition: "26.0667;50.5577",
    region: "BH",
  },
  JP: {
    code: "JP",
    name: "Japan",
    nativeName: "日本",
    screenId: "japan",
    path: "/japan-gold-price",
    currency: "JPY",
    symbol: "¥",
    flagCode: "jp",
    geoPosition: "36.2048;138.2529",
    region: "JP",
  },
  AF: {
    code: "AF",
    name: "Afghanistan",
    nativeName: "افغانستان",
    screenId: "afghanistan",
    path: "/afghanistan-gold-price",
    currency: "AFN",
    symbol: "؋",
    flagCode: "af",
    geoPosition: "33.9391;67.7100",
    region: "AF",
  },
  TR: {
    code: "TR",
    name: "Turkey",
    nativeName: "Türkiye",
    screenId: "turkey",
    path: "/turkey-gold-price",
    currency: "TRY",
    symbol: "₺",
    flagCode: "tr",
    geoPosition: "38.9637;35.2433",
    region: "TR",
  },
  TH: {
    code: "TH",
    name: "Thailand",
    nativeName: "ประเทศไทย",
    screenId: "thailand",
    path: "/thailand-gold-price",
    currency: "THB",
    symbol: "฿",
    flagCode: "th",
    geoPosition: "15.8700;100.9925",
    region: "TH",
  },
  SK: {
    code: "SK",
    name: "Slovakia",
    screenId: "slovakia",
    path: "/slovakia-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "sk",
    geoPosition: "48.6690;19.6990",
    region: "SK",
  },
  DK: {
    code: "DK",
    name: "Denmark",
    screenId: "denmark",
    path: "/denmark-gold-price",
    currency: "DKK",
    symbol: "kr",
    flagCode: "dk",
    geoPosition: "56.2639;9.5018",
    region: "DK",
  },
  DE: {
    code: "DE",
    name: "Germany",
    screenId: "germany",
    path: "/germany-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "de",
    geoPosition: "51.1657;10.4515",
    region: "DE",
  },
  ZA: {
    code: "ZA",
    name: "South Africa",
    screenId: "south_africa",
    path: "/south-africa-gold-price",
    currency: "ZAR",
    symbol: "R",
    flagCode: "za",
    geoPosition: "-30.5595;22.9375",
    region: "ZA",
  },
  PH: {
    code: "PH",
    name: "Philippines",
    screenId: "philippines",
    path: "/philippines-gold-price",
    currency: "PHP",
    symbol: "₱",
    flagCode: "ph",
    geoPosition: "12.8797;121.7740",
    region: "PH",
  },
  VN: {
    code: "VN",
    name: "Vietnam",
    nativeName: "Việt Nam",
    screenId: "vietnam",
    path: "/vietnam-gold-price",
    currency: "VND",
    symbol: "₫",
    flagCode: "vn",
    geoPosition: "14.0583;108.2772",
    region: "VN",
  },
  UA: {
    code: "UA",
    name: "Ukraine",
    nativeName: "Україна",
    screenId: "ukraine",
    path: "/ukraine-gold-price",
    currency: "UAH",
    symbol: "₴",
    flagCode: "ua",
    geoPosition: "48.3794;31.1656",
    region: "UA",
  },
  KE: {
    code: "KE",
    name: "Kenya",
    screenId: "kenya",
    path: "/kenya-gold-price",
    currency: "KES",
    symbol: "KSh",
    flagCode: "ke",
    geoPosition: "-1.2921;36.8219",
    region: "KE",
  },
  ID: {
    code: "ID",
    name: "Indonesia",
    nativeName: "Indonesia",
    screenId: "indonesia",
    path: "/indonesia-gold-price",
    currency: "IDR",
    symbol: "Rp",
    flagCode: "id",
    geoPosition: "-0.7893;113.9213",
    region: "ID",
  },
  MA: {
    code: "MA",
    name: "Morocco",
    nativeName: "المغرب",
    screenId: "morocco",
    path: "/morocco-gold-price",
    currency: "MAD",
    symbol: "MAD",
    flagCode: "ma",
    geoPosition: "31.7917;-7.0926",
    region: "MA",
  },
  JO: {
    code: "JO",
    name: "Jordan",
    nativeName: "الأردن",
    screenId: "jordan",
    path: "/jordan-gold-price",
    currency: "JOD",
    symbol: "JOD",
    flagCode: "jo",
    geoPosition: "30.5852;36.2384",
    region: "JO",
  },
  ES: {
    code: "ES",
    name: "Spain",
    nativeName: "España",
    screenId: "spain",
    path: "/spain-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "es",
    geoPosition: "40.4637;-3.7492",
    region: "ES",
  },
  NZ: {
    code: "NZ",
    name: "New Zealand",
    screenId: "new_zealand",
    path: "/new-zealand-gold-price",
    currency: "NZD",
    symbol: "$",
    flagCode: "nz",
    geoPosition: "-40.9006;174.8860",
    region: "NZ",
  },
  LY: {
    code: "LY",
    name: "Libya",
    nativeName: "ليبيا",
    screenId: "libya",
    path: "/libya-gold-price",
    currency: "LYD",
    symbol: "LYD",
    flagCode: "ly",
    geoPosition: "26.3351;17.2283",
    region: "LY",
  },
  IT: {
    code: "IT",
    name: "Italy",
    nativeName: "Italia",
    screenId: "italy",
    path: "/italy-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "it",
    geoPosition: "41.8719;12.5674",
    region: "IT",
  },
  MX: {
    code: "MX",
    name: "Mexico",
    nativeName: "México",
    screenId: "mexico",
    path: "/mexico-gold-price",
    currency: "MXN",
    symbol: "$",
    flagCode: "mx",
    geoPosition: "23.6345;-102.5528",
    region: "MX",
  },
  RU: {
    code: "RU",
    name: "Russia",
    nativeName: "Россия",
    screenId: "russia",
    path: "/russia-gold-price",
    currency: "RUB",
    symbol: "₽",
    flagCode: "ru",
    geoPosition: "61.5240;105.3188",
    region: "RU",
  },
  HK: {
    code: "HK",
    name: "Hong Kong",
    nativeName: "香港",
    screenId: "hong_kong",
    path: "/hong-kong-gold-price",
    currency: "HKD",
    symbol: "HK$",
    flagCode: "hk",
    geoPosition: "22.3193;114.1694",
    region: "HK",
  },
  SE: {
    code: "SE",
    name: "Sweden",
    nativeName: "Sverige",
    screenId: "sweden",
    path: "/sweden-gold-price",
    currency: "SEK",
    symbol: "kr",
    flagCode: "se",
    geoPosition: "60.1282;18.6435",
    region: "SE",
  },
  KH: {
    code: "KH",
    name: "Cambodia",
    nativeName: "កម្ពុជា",
    screenId: "cambodia",
    path: "/cambodia-gold-price",
    currency: "KHR",
    symbol: "៛",
    flagCode: "kh",
    geoPosition: "12.5657;104.9910",
    region: "KH",
  },
  AR: {
    code: "AR",
    name: "Argentina",
    screenId: "argentina",
    path: "/argentina-gold-price",
    currency: "ARS",
    symbol: "$",
    flagCode: "ar",
    geoPosition: "-38.4161;-63.6167",
    region: "AR",
  },
  LK: {
    code: "LK",
    name: "Sri Lanka",
    nativeName: "ශ්‍රී ලංකාව",
    screenId: "sri_lanka",
    path: "/sri-lanka-gold-price",
    currency: "LKR",
    symbol: "Rs",
    flagCode: "lk",
    geoPosition: "7.8731;80.7718",
    region: "LK",
  },
  FR: {
    code: "FR",
    name: "France",
    nativeName: "France",
    screenId: "france",
    path: "/france-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "fr",
    geoPosition: "46.2276;2.2137",
    region: "FR",
  },
  MV: {
    code: "MV",
    name: "Maldives",
    nativeName: "ދިވެހިރާއްޖެ",
    screenId: "maldives",
    path: "/maldives-gold-price",
    currency: "MVR",
    symbol: "Rf",
    flagCode: "mv",
    geoPosition: "3.2028;73.2207",
    region: "MV",
  },
  DZ: {
    code: "DZ",
    name: "Algeria",
    nativeName: "الجزائر",
    screenId: "algeria",
    path: "/algeria-gold-price",
    currency: "DZD",
    symbol: "DA",
    flagCode: "dz",
    geoPosition: "28.0339;1.6596",
    region: "DZ",
  },
  RS: {
    code: "RS",
    name: "Serbia",
    nativeName: "Srbija",
    screenId: "serbia",
    path: "/serbia-gold-price",
    currency: "RSD",
    symbol: "din",
    flagCode: "rs",
    geoPosition: "44.0165;21.0059",
    region: "RS",
  },
  BW: {
    code: "BW",
    name: "Botswana",
    screenId: "botswana",
    path: "/botswana-gold-price",
    currency: "BWP",
    symbol: "P",
    flagCode: "bw",
    geoPosition: "-22.3285;24.6849",
    region: "BW",
  },
  ZW: {
    code: "ZW",
    name: "Zimbabwe",
    screenId: "zimbabwe",
    path: "/zimbabwe-gold-price",
    currency: "USD",
    symbol: "$",
    flagCode: "zw",
    geoPosition: "-19.0154;29.1549",
    region: "ZW",
  },
  NL: {
    code: "NL",
    name: "Netherlands",
    nativeName: "Nederland",
    screenId: "netherlands",
    path: "/netherlands-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "nl",
    geoPosition: "52.1326;5.2913",
    region: "NL",
  },
  LU: {
    code: "LU",
    name: "Luxembourg",
    nativeName: "Lëtzebuerg",
    screenId: "luxembourg",
    path: "/luxembourg-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "lu",
    geoPosition: "49.8153;6.1296",
    region: "LU",
  },
  LB: {
    code: "LB",
    name: "Lebanon",
    nativeName: "لبنان",
    screenId: "lebanon",
    path: "/lebanon-gold-price",
    currency: "USD",
    symbol: "$",
    flagCode: "lb",
    geoPosition: "33.8547;35.8623",
    region: "LB",
  },
  PE: {
    code: "PE",
    name: "Peru",
    nativeName: "Perú",
    screenId: "peru",
    path: "/peru-gold-price",
    currency: "PEN",
    symbol: "S/",
    flagCode: "pe",
    geoPosition: "-9.1900;-75.0152",
    region: "PE",
  },
  IE: {
    code: "IE",
    name: "Ireland",
    screenId: "ireland",
    path: "/ireland-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "ie",
    geoPosition: "53.4129;-8.2439",
    region: "IE",
  },
  IL: {
    code: "IL",
    name: "Israel",
    nativeName: "ישראל",
    screenId: "israel",
    path: "/israel-gold-price",
    currency: "ILS",
    symbol: "₪",
    flagCode: "il",
    geoPosition: "31.0461;34.8516",
    region: "IL",
  },
  SO: {
    code: "SO",
    name: "Somalia",
    nativeName: "Soomaaliya",
    screenId: "somalia",
    path: "/somalia-gold-price",
    currency: "USD",
    symbol: "$",
    flagCode: "so",
    geoPosition: "5.1521;46.1996",
    region: "SO",
  },
  EC: {
    code: "EC",
    name: "Ecuador",
    screenId: "ecuador",
    path: "/ecuador-gold-price",
    currency: "USD",
    symbol: "$",
    flagCode: "ec",
    geoPosition: "-1.8312;-78.1834",
    region: "EC",
  },
  NO: {
    code: "NO",
    name: "Norway",
    nativeName: "Norge",
    screenId: "norway",
    path: "/norway-gold-price",
    currency: "NOK",
    symbol: "kr",
    flagCode: "no",
    geoPosition: "60.4720;8.4689",
    region: "NO",
  },
  CY: {
    code: "CY",
    name: "Cyprus",
    nativeName: "Κύπρος",
    screenId: "cyprus",
    path: "/cyprus-gold-price",
    currency: "EUR",
    symbol: "€",
    flagCode: "cy",
    geoPosition: "35.1264;33.4299",
    region: "CY",
  },
  NA: {
    code: "NA",
    name: "Namibia",
    screenId: "namibia",
    path: "/namibia-gold-price",
    currency: "NAD",
    symbol: "N$",
    flagCode: "na",
    geoPosition: "-22.9576;18.4904",
    region: "NA",
  },
  CZ: {
    code: "CZ",
    name: "Czechia",
    nativeName: "Česká republika",
    screenId: "czechia",
    path: "/czechia-gold-price",
    currency: "CZK",
    symbol: "Kč",
    flagCode: "cz",
    geoPosition: "49.8175;15.4730",
    region: "CZ",
  },
};

// Map alternate codes (e.g. UK -> GB)
const CODE_ALIASES: Record<string, string> = {
  UK: "GB",
  USA: "US",
  UAE: "AE",
};

/**
 * Storage keys
 */
const STORAGE_GEO_COUNTRY = "gm_geo_detected_country";
const STORAGE_MANUAL_OVERRIDE = "gm_manual_country_choice";
const STORAGE_HAS_SEEN_GEO_NOTIFICATION = "gm_has_seen_geo_notify";

/**
 * Checks if the current pathname is a direct country-specific page
 */
export function isDirectCountryPath(pathname: string): boolean {
  const p = pathname.toLowerCase();
  for (const config of Object.values(SUPPORTED_COUNTRY_GEO_MAP)) {
    if (p === config.path.toLowerCase() || p === `${config.path.toLowerCase()}/`) {
      return true;
    }
  }
  return false;
}

/**
 * Checks if the current pathname is the general homepage or root price page
 */
export function isRootOrGeneralPricePath(pathname: string): boolean {
  const p = pathname.toLowerCase().replace(/\/$/, "");
  return (
    p === "" ||
    p === "/" ||
    p === "/gold-prices" ||
    p === "/gold-price" ||
    p === "/prices" ||
    p === "/today-gold-rate" ||
    p === "/live-gold-prices" ||
    p === "/index.html"
  );
}

/**
 * Parses search query keywords from URL parameters (e.g. ?q=, ?search=, ?query=, ?s=)
 * and determines if a specific country was queried or if it should default to the visitor's IP country.
 */
export function resolveSearchQueryToCountry(searchParamString: string): string | null {
  if (!searchParamString) return null;
  const params = new URLSearchParams(searchParamString);
  const query = (
    params.get("q") ||
    params.get("query") ||
    params.get("search") ||
    params.get("s") ||
    params.get("keyword") ||
    ""
  ).toLowerCase().trim();

  if (!query) return null;

  // Specific country keyword triggers in search queries
  if (query.includes("bangladesh") || query.includes("bajus") || query.includes("dhaka") || query.includes("সোনার") || query.includes("স্বর্ণ") || query.includes("ভরি") || query.includes("আনা")) {
    return "BD";
  }
  if (query.includes("india") || query.includes("mcx") || query.includes("ibja") || query.includes("mumbai") || query.includes("delhi") || query.includes("sovereign") || query.includes("सोना") || query.includes("bhav")) {
    return "IN";
  }
  if (query.includes("dubai") || query.includes("uae") || query.includes("emirates") || query.includes("dirham") || query.includes("souk")) {
    return "AE";
  }
  if (query.includes("saudi") || query.includes("riyadh") || query.includes("jeddah") || query.includes("riyal") || query.includes("rajhi")) {
    return "SA";
  }
  if (query.includes("pakistan") || query.includes("karachi") || query.includes("sarrafa") || query.includes("lahore") || query.includes("پاکستان")) {
    return "PK";
  }
  if (query.includes("uk") || query.includes("united kingdom") || query.includes("london") || query.includes("lbma") || query.includes("gbp")) {
    return "GB";
  }
  if (query.includes("canada") || query.includes("cad") || query.includes("toronto") || query.includes("maple leaf")) {
    return "CA";
  }
  if (query.includes("australia") || query.includes("perth") || query.includes("sydney") || query.includes("aud")) {
    return "AU";
  }
  if (query.includes("singapore") || query.includes("sgd") || query.includes("mustafa")) {
    return "SG";
  }
  if (query.includes("malaysia") || query.includes("myr") || query.includes("ringgit") || query.includes("emas")) {
    return "MY";
  }
  if (query.includes("qatar") || query.includes("doha") || query.includes("qar")) {
    return "QA";
  }
  if (query.includes("kuwait") || query.includes("kwd") || query.includes("dinar")) {
    return "KW";
  }
  if (query.includes("oman") || query.includes("muscat") || query.includes("omr")) {
    return "OM";
  }
  if (query.includes("bahrain") || query.includes("manama") || query.includes("bhd")) {
    return "BH";
  }
  if (query.includes("japan") || query.includes("tokyo") || query.includes("yen") || query.includes("田中") || query.includes("金相場")) {
    return "JP";
  }
  if (query.includes("turkey") || query.includes("altın") || query.includes("kapalıçarşı") || query.includes("çeyrek")) {
    return "TR";
  }
  if (query.includes("thailand") || query.includes("ทอง") || query.includes("เยาวราช") || query.includes("baht")) {
    return "TH";
  }
  if (query.includes("afghanistan") || query.includes("kabul") || query.includes("afn")) {
    return "AF";
  }
  if (query.includes("slovakia") || query.includes("zlato") || query.includes("bratislava")) {
    return "SK";
  }
  if (query.includes("denmark") || query.includes("guld") || query.includes("københavn")) {
    return "DK";
  }
  if (query.includes("usa") || query.includes("us") || query.includes("united states") || query.includes("dollar") || query.includes("ounce")) {
    return "US";
  }

  // It's a general gold query without a specific country name -> return null so IP detection takes over
  return null;
}

/**
 * Set manual country preference so auto-redirection doesn't override user's deliberate browsing
 */
export function setManualCountryOverride(countryCode: string) {
  try {
    sessionStorage.setItem(STORAGE_MANUAL_OVERRIDE, countryCode.toUpperCase());
    localStorage.setItem(STORAGE_MANUAL_OVERRIDE, countryCode.toUpperCase());
  } catch (e) {
    // Ignore storage quota errors
  }
}

/**
 * Get manual override if exists
 */
export function getManualCountryOverride(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_MANUAL_OVERRIDE) || localStorage.getItem(STORAGE_MANUAL_OVERRIDE);
  } catch (e) {
    return null;
  }
}

/**
 * Clear manual override (e.g. if user resets location preference)
 */
export function clearManualCountryOverride() {
  try {
    sessionStorage.removeItem(STORAGE_MANUAL_OVERRIDE);
    localStorage.removeItem(STORAGE_MANUAL_OVERRIDE);
  } catch (e) {
    // Ignore
  }
}

/**
 * Timezone to Country Code mapping fallback
 */
function inferCountryFromTimezone(): string | null {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (!tz) return null;

    if (tz.includes("Dhaka")) return "BD";
    if (tz.includes("Kolkata") || tz.includes("Calcutta")) return "IN";
    if (tz.includes("Dubai")) return "AE";
    if (tz.includes("Riyadh")) return "SA";
    if (tz.includes("Karachi")) return "PK";
    if (tz.includes("Qatar")) return "QA";
    if (tz.includes("Kuwait")) return "KW";
    if (tz.includes("Muscat")) return "OM";
    if (tz.includes("Bahrain")) return "BH";
    if (tz.includes("Tokyo")) return "JP";
    if (tz.includes("Kuala_Lumpur")) return "MY";
    if (tz.includes("Singapore")) return "SG";
    if (tz.includes("Kabul")) return "AF";
    if (tz.includes("Istanbul")) return "TR";
    if (tz.includes("Bangkok")) return "TH";
    if (tz.includes("Bratislava")) return "SK";
    if (tz.includes("Copenhagen")) return "DK";
    if (tz.includes("London")) return "GB";
    if (tz.startsWith("Australia/")) return "AU";
    if (
      tz.includes("Toronto") ||
      tz.includes("Vancouver") ||
      tz.includes("Montreal") ||
      tz.includes("Edmonton") ||
      tz.includes("Winnipeg") ||
      tz.includes("Halifax")
    ) {
      return "CA";
    }
    if (
      tz.startsWith("America/") ||
      tz.includes("New_York") ||
      tz.includes("Chicago") ||
      tz.includes("Los_Angeles") ||
      tz.includes("Denver") ||
      tz.includes("Phoenix") ||
      tz.includes("Detroit") ||
      tz.includes("Indiana") ||
      tz.includes("Boise") ||
      tz.includes("Anchorage") ||
      tz.includes("Honolulu")
    ) {
      return "US";
    }
  } catch (e) {
    // Ignore
  }
  return null;
}

/**
 * Browser Language to Country Code fallback
 */
function inferCountryFromLocale(): string | null {
  try {
    const lang = (navigator.language || (navigator.languages && navigator.languages[0]) || "").toLowerCase();
    if (!lang) return null;

    if (lang.includes("bn") || lang.includes("bd")) return "BD";
    if (lang.includes("hi") || lang.includes("in")) return "IN";
    if (lang.includes("ur") || lang.includes("pk")) return "PK";
    if (lang.includes("ja")) return "JP";
    if (lang.includes("ms") || lang.includes("my")) return "MY";
    if (lang.includes("th")) return "TH";
    if (lang.includes("sk")) return "SK";
    if (lang.includes("da") || lang.includes("dk")) return "DK";
    if (lang.includes("gb")) return "GB";
    if (lang.includes("au")) return "AU";
    if (lang.includes("ca")) return "CA";
    if (lang.includes("ar-ae")) return "AE";
    if (lang.includes("ar-sa")) return "SA";
    if (lang.includes("ar-qa")) return "QA";
    if (lang.includes("ar-kw")) return "KW";
    if (lang.includes("ar-om")) return "OM";
    if (lang.includes("ar-bh")) return "BH";
  } catch (e) {
    // Ignore
  }
  return null;
}

/**
 * Quick fetch with timeout
 */
async function fetchWithTimeout(url: string, timeoutMs: number = 1800): Promise<any> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    clearTimeout(timeoutId);
    return null;
  }
}

export interface GeoDetectionResult {
  countryCode: string;
  countryConfig: CountryGeoConfig;
  source: "IP_API" | "TIMEZONE" | "LOCALE" | "CACHE" | "FALLBACK";
  isSupported: boolean;
}

/**
 * Primary detector: Resolves visitor's country by IP with robust multi-service failover and instant Timezone/Locale fallback
 */
export async function detectVisitorCountry(): Promise<GeoDetectionResult> {
  // 1. Check cached detection in session
  try {
    const cachedCode = sessionStorage.getItem(STORAGE_GEO_COUNTRY);
    if (cachedCode && SUPPORTED_COUNTRY_GEO_MAP[cachedCode]) {
      return {
        countryCode: cachedCode,
        countryConfig: SUPPORTED_COUNTRY_GEO_MAP[cachedCode],
        source: "CACHE",
        isSupported: true,
      };
    }
  } catch (e) {
    // Continue
  }

  let resolvedCode: string | null = null;
  let source: "IP_API" | "TIMEZONE" | "LOCALE" | "FALLBACK" = "FALLBACK";

  // 2. Fetch from Fast IP Geolocation Service 1: country.is
  try {
    const data1 = await fetchWithTimeout("https://api.country.is/");
    if (data1 && data1.country && typeof data1.country === "string") {
      resolvedCode = data1.country.toUpperCase();
      source = "IP_API";
    }
  } catch (e) {
    // Try service 2
  }

  // 3. Failover: Fetch from Service 2: ipwho.is
  if (!resolvedCode) {
    try {
      const data2 = await fetchWithTimeout("https://ipwho.is/");
      if (data2 && data2.country_code) {
        resolvedCode = String(data2.country_code).toUpperCase();
        source = "IP_API";
      }
    } catch (e) {
      // Continue
    }
  }

  // 4. Failover: Fetch from Service 3: ipapi.co
  if (!resolvedCode) {
    try {
      const data3 = await fetchWithTimeout("https://ipapi.co/json/");
      if (data3 && data3.country_code) {
        resolvedCode = String(data3.country_code).toUpperCase();
        source = "IP_API";
      }
    } catch (e) {
      // Continue
    }
  }

  // 5. Fallback: Browser Timezone
  if (!resolvedCode) {
    const tzCode = inferCountryFromTimezone();
    if (tzCode) {
      resolvedCode = tzCode;
      source = "TIMEZONE";
    }
  }

  // 6. Fallback: Browser Locale
  if (!resolvedCode) {
    const localeCode = inferCountryFromLocale();
    if (localeCode) {
      resolvedCode = localeCode;
      source = "LOCALE";
    }
  }

  // Normalize aliases
  if (resolvedCode && CODE_ALIASES[resolvedCode]) {
    resolvedCode = CODE_ALIASES[resolvedCode];
  }

  // Final fallback to BD (Bangladesh) or US if unknown
  if (!resolvedCode) {
    resolvedCode = "BD";
    source = "FALLBACK";
  }

  const isSupported = Boolean(SUPPORTED_COUNTRY_GEO_MAP[resolvedCode]);
  const finalCode = isSupported ? resolvedCode : "US";
  const config = SUPPORTED_COUNTRY_GEO_MAP[finalCode] || SUPPORTED_COUNTRY_GEO_MAP["US"];

  // Cache resolved country code
  try {
    sessionStorage.setItem(STORAGE_GEO_COUNTRY, finalCode);
    localStorage.setItem(STORAGE_GEO_COUNTRY, finalCode);
  } catch (e) {
    // Ignore
  }

  return {
    countryCode: finalCode,
    countryConfig: config,
    source,
    isSupported,
  };
}
