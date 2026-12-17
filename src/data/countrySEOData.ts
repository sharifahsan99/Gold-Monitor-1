export interface CityRate {
  city: string;
  region: string;
  p24k: string;
  p22k: string;
  p18k: string;
  trend: string;
}

export interface CountrySEOConfig {
  code: string;
  name: string;
  slug: string;
  title: string;
  canonicalUrl: string;
  flag: string;
  currencyCode: string;
  currencySymbol: string;
  timeZone: string;
  timeZoneLabel: string;
  rates: {
    "24k": number; // per gram in local currency
    "22k": number;
    "21k": number;
    "18k": number;
    silver: number;
    changePct: string;
    isUp: boolean;
  };
  hasCities: boolean;
  cities?: CityRate[];
  metaDescription: string;
  marketInfo: {
    exchange: string;
    taxNotes: string;
    hallmark: string;
    overviewText: string;
  };
  faqs: { question: string; answer: string }[];
}

export const COUNTRY_SEO_CONFIGS: Record<string, CountrySEOConfig> = {
  BD: {
    code: "BD",
    name: "Bangladesh",
    slug: "bangladesh-gold-price",
    title: "আজকের স্বর্ণের দাম ও সোনার দাম কত আজকে 2026 বাংলাদেশ - ২২ ক্যারেট ভরি রেট | Bajus Gold Price in Bangladesh Today",
    canonicalUrl: "https://goldmonitor.org/bangladesh-gold-price",
    flag: "🇧🇩",
    currencyCode: "BDT",
    currencySymbol: "৳",
    timeZone: "Asia/Dhaka",
    timeZoneLabel: "BST",
    rates: {
      "24k": 15685,
      "22k": 14380,
      "21k": 13725,
      "18k": 11760,
      silver: 180,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Dhaka", region: "Dhaka", p24k: "৳ 15,685", p22k: "৳ 14,380", p18k: "৳ 11,760", trend: "+0.35%" },
      { city: "Chittagong", region: "Chittagong", p24k: "৳ 15,685", p22k: "৳ 14,380", p18k: "৳ 11,760", trend: "+0.35%" },
      { city: "Sylhet", region: "Sylhet", p24k: "৳ 15,685", p22k: "৳ 14,380", p18k: "৳ 11,760", trend: "+0.35%" },
      { city: "Rajshahi", region: "Rajshahi", p24k: "৳ 15,685", p22k: "৳ 14,380", p18k: "৳ 11,760", trend: "+0.35%" },
    ],
    metaDescription: "আজকের স্বর্ণের দাম ও সোনার দাম কত আজকে 2026 বাংলাদেশ? জানুন live gold price in bangladesh today এবং bajus gold price। ২২ ক্যারেট স্বর্ণের দাম (22 carat gold price in bangladesh), ২১ ও ১৮ ক্যারেট স্বর্ণের দাম ভরি ও গ্রাম প্রতি সর্বশেষ লাইভ রেট।",
    marketInfo: {
      exchange: "BAJUS (বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন - Bangladesh Jewellers Association)",
      taxNotes: "জাতীয় রাজস্ব বোর্ডের বিধান অনুযায়ী স্বর্ণালংকার ক্রয়ে সরকার নির্ধারিত ফিক্সড স্ট্যাটিউটরি ভ্যাট: প্রতি ভরি স্বর্ণে ২,৫০০ টাকা। জুয়েলার্স ভেদে কারিগর মজুরি বা মেকিং চার্জ প্রতি গ্রামে সাধারণত ৩০০-৫০০ টাকা।",
      hallmark: "বাজুস অনুমোদিত ক্যাডমিয়াম হলমার্ক (২২ ক্যারেট ৯১৬, ২১ ক্যারেট ৮৭৫, ১৮ ক্যারেট ৭৫০)",
      overviewText: "বাংলাদেশে স্বর্ণের দাম ও সোনার দাম সম্পূর্ণভাবে বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) কর্তৃক নির্ধারিত হয়। আন্তর্জাতিক স্পট গোল্ড ও স্থানীয় বুলিয়ন মার্কেটের চাহিদা-যোগানের ভিত্তিতে বাজুস স্বর্ণের দাম ভরি ও গ্রাম প্রতি ২২ ক্যারেট স্বর্ণের দাম (22k gold price in bangladesh), ২১ ক্যারেট, ১৮ ক্যারেট ও সনাতন পদ্ধতির সোনার রেট নিয়মিত ঘোষণা করে।"
    },
    faqs: [
      {
        question: "সোনার দাম কত আজকে 2026 বাংলাদেশ? (Gold Price in Bangladesh Today)",
        answer: "বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) এর সর্বশেষ নির্ধারিত রেট অনুযায়ী আজকে 2026 বাংলাদেশে ২২ ক্যারেট সোনার দাম (22k gold price in bangladesh) প্রতি গ্রাম ৳ ১৪,৩৮০ এবং প্রতি ভরি (১১.৬৬৪ গ্রাম) আনুমানিক ৳ ১,৬৭,৭৩২। বাজুস নির্ধারিত আজকের স্বর্ণের দাম ও bajus gold price চার্ট নিয়মিত আপডেট করা হয়।"
      }
    ]
  },
  IN: {
    code: "IN",
    name: "India",
    slug: "india-gold-price",
    title: "Gold Rate in India Today (22K, 24K) - Aaj Ka Sone Ka Bhav, 1kg & 1 gm Gold Price | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/india-gold-price",
    flag: "🇮🇳",
    currencyCode: "INR",
    currencySymbol: "₹",
    timeZone: "Asia/Kolkata",
    timeZoneLabel: "IST",
    rates: {
      "24k": 7850,
      "22k": 7195,
      "21k": 6868,
      "18k": 5888,
      silver: 92,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Mumbai", region: "Maharashtra", p24k: "₹ 7,850", p22k: "₹ 7,195", p18k: "₹ 5,888", trend: "+0.40%" },
      { city: "Delhi", region: "Delhi NCR", p24k: "₹ 7,865", p22k: "₹ 7,210", p18k: "₹ 5,900", trend: "+0.38%" },
      { city: "Chennai", region: "Tamil Nadu", p24k: "₹ 7,880", p22k: "₹ 7,225", p18k: "₹ 5,910", trend: "+0.42%" },
      { city: "Kolkata", region: "West Bengal", p24k: "₹ 7,850", p22k: "₹ 7,195", p18k: "₹ 5,888", trend: "+0.40%" },
    ],
    metaDescription: "Check live gold rate in India today (आज का सोने का भाव - sone ka bhav). Get 24ct gold price today, gold price today 22k, 20 carat gold rate, 1 gm, 5 gram & 1kg gold price with 3% GST on gold guide.",
    marketInfo: {
      exchange: "IBJA (India Bullion and Jewellers Association) & MCX (Multi Commodity Exchange)",
      taxNotes: "Physical gold purchases in India attract 3% GST on gold (metal value) plus 5% GST on making charges. The current gold GST rate ensures standardized nationwide billing with HUID hallmarking.",
      hallmark: "Mandatory BIS Hallmark certification with 6-digit HUID code (24K 999, 22K 916, 20K 833, 18K 750)",
      overviewText: "In India, live gold prices (sone ka bhav) are benchmarked daily by IBJA and MCX futures contracts. Benchmark rates are tracked for 24ct gold price today, gold price today 22k (916 hallmark), 20 carat gold rate, and 18K per 1 gm gold price, 5 gram, 10g, and 1kg gold price."
    },
    faqs: [
      {
        question: "What is today 22K gold rate in India per gram?",
        answer: "Today 22K gold rate in India is updated live based on IBJA benchmark and MCX futures spot prices."
      }
    ]
  },
  US: {
    code: "US",
    name: "United States",
    slug: "us-gold-price",
    title: "Today Gold Price in USA (24K, 22K, 18K) - Live Rates in USD ($) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/us-gold-price",
    flag: "🇺🇸",
    currencyCode: "USD",
    currencySymbol: "$",
    timeZone: "America/New_York",
    timeZoneLabel: "EST/EDT",
    rates: {
      "24k": 119.64,
      "22k": 109.67,
      "21k": 104.69,
      "18k": 89.73,
      silver: 1.32,
      changePct: "+0.07%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "New York", region: "New York State", p24k: "$75.32", p22k: "$69.05", p18k: "$56.49", trend: "+0.50%" },
      { city: "Los Angeles", region: "California", p24k: "$75.35", p22k: "$69.08", p18k: "$56.52", trend: "+0.48%" },
      { city: "Chicago", region: "Illinois", p24k: "$75.30", p22k: "$69.03", p18k: "$56.47", trend: "+0.52%" },
      { city: "Houston", region: "Texas", p24k: "$75.32", p22k: "$69.05", p18k: "$56.49", trend: "+0.50%" },
      { city: "Miami", region: "Florida", p24k: "$75.34", p22k: "$69.07", p18k: "$56.51", trend: "+0.49%" },
      { city: "San Francisco", region: "California", p24k: "$75.36", p22k: "$69.09", p18k: "$56.53", trend: "+0.51%" },
    ],
    metaDescription: "Check today's live gold price in USA (USD). Get real-time 24K, 22K, 18K & 14K gold rates per gram, troy ounce & kilo with COMEX spot trends and bullion buying guides.",
    marketInfo: {
      exchange: "COMEX / NYMEX (CME Group)",
      taxNotes: "Investment bullion coins & bars are state tax-exempt in most US states. Sales tax may apply to numismatics or low-purity items.",
      hallmark: "FTC Guidelines & Karat Stamps (10K, 14K, 18K, 24K)",
      overviewText: "The United States gold market is centered around COMEX futures traded on CME Group, establishing global spot pricing benchmarks. Physical bullion trading is widely accessible through licensed dealers, banks, and online vaults."
    },
    faqs: [
      {
        question: "What is the price of 24K gold in the USA today?",
        answer: "Today, the spot price of 24K (99.9% pure) gold in the United States updates continuously during COMEX trading sessions per gram and troy ounce."
      },
      {
        question: "What is the price of 1 ounce of 24K gold today?",
        answer: "The price for 1 ounce of 24K gold is always measured in troy ounces, which consist of roughly 31.1035 grams of gold. Since the gold market internationally is constantly changing, the USD value of a troy ounce can change on a daily basis."
      },
      {
        question: "What is the 22K gold price per gram in the USA?",
        answer: "The cost per gram for 22K gold is less than that of 24K gold as 22K gold contains around 91.6% gold. However, the real cost can fluctuate based on international gold rates and exchange rates."
      },
      {
        question: "What is the 14K gold price per gram in the USA?",
        answer: "The 14K gold price per gram in the USA depends on the current international gold price and the quality of the material. 14K gold consists of about 58.3% of pure gold, and the rest of the material includes other elements. Hence, the market price can be affected by the changes in gold prices, although jewelry prices may include additional costs."
      },
      {
        question: "What is the 10K gold price per gram in the USA?",
        answer: "The 10K gold price per gram is based on the current gold market price and the purity of the metal. 10K gold contains about 41.7% of pure gold, which makes it less valuable compared to 14K, 18K, 22K and 24K gold. The price of jewelry may vary depending on the design and other factors."
      },
      {
        question: "What is the 18K gold price per gram in the USA?",
        answer: "The 18K gold price per gram is affected by the current international gold price because 18K gold consists of about 75% of pure gold. GoldMonitor provides the most current 18K rate according to the current price, while the real jewelry price may vary due to the manufacturing expenses and other fees."
      },
      {
        question: "What is the international gold rate?",
        answer: "The international gold price usually represents the value of gold in the world market and is usually quoted in US dollars per ounce. The international gold price serves as the standard for determining the price of gold in America and elsewhere."
      },
      {
        question: "What is the silver and gold price today in the USA?",
        answer: "Gold and silver are precious metals; however, their prices are different and usually quoted separately. GoldMonitor quotes gold prices according to the purity and units, while silver prices are given separately in order to provide clear and accurate market rates."
      }
    ]
  },
  AE: {
    code: "AE",
    name: "UAE",
    slug: "uae-gold-price",
    title: "Gold Price in Dubai & UAE Today (24K, 22K, 21K, 18K) - Live AED Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/uae-gold-price",
    flag: "🇦🇪",
    currencyCode: "AED",
    currencySymbol: "AED ",
    timeZone: "Asia/Dubai",
    timeZoneLabel: "GST (Dubai)",
    rates: {
      "24k": 276.50,
      "22k": 253.46,
      "21k": 241.94,
      "18k": 207.38,
      silver: 3.34,
      changePct: "-0.20%",
      isUp: false,
    },
    hasCities: true,
    cities: [
      { city: "Dubai", region: "Emirate of Dubai", p24k: "AED 276.50", p22k: "AED 253.46", p18k: "AED 207.38", trend: "-0.20%" },
      { city: "Abu Dhabi", region: "Emirate of Abu Dhabi", p24k: "AED 276.50", p22k: "AED 253.46", p18k: "AED 207.38", trend: "-0.20%" },
      { city: "Sharjah", region: "Emirate of Sharjah", p24k: "AED 276.50", p22k: "AED 253.46", p18k: "AED 207.38", trend: "-0.20%" },
      { city: "Ajman", region: "Emirate of Ajman", p24k: "AED 276.50", p22k: "AED 253.46", p18k: "AED 207.38", trend: "-0.20%" },
      { city: "Ras Al Khaimah", region: "Emirate of RAK", p24k: "AED 276.50", p22k: "AED 253.46", p18k: "AED 207.38", trend: "-0.20%" },
    ],
    metaDescription: "Dubai is called the City of Gold and the price of gold can move during the day with the movement in the international market. Check today’s gold rate in Dubai including the latest 22K and 24K prices in UAE dirham.",
    marketInfo: {
      exchange: "Dubai Gold & Commodities Exchange (DGCX) & Dubai Gold Jewellery Group",
      taxNotes: "0% tax on investment bullion bars. 5% VAT applies to retail gold jewelry, with VAT refund schemes available for tourists at airports.",
      hallmark: "Bareeq Certification & Dubai Central Laboratory (DCL) Hallmark",
      overviewText: "Dubai is internationally acclaimed as the 'City of Gold'. Prices are set three times daily by the Dubai Retail Jewellery Group based on international spot movements, guaranteeing full market transparency across the Emirates."
    },
    faqs: [
      {
        question: "What is the gold rate in Dubai today?",
        answer: "Check today's live gold rate in Dubai for 24K, 22K, 21K, and 18K gold per gram in UAE dirhams (AED), updated in real time matching international bullion markets and Dubai Gold & Jewellery Group rates."
      },
      {
        question: "What is the 22K gold rate in Dubai today?",
        answer: "Today's 22K gold rate in Dubai is quoted per gram, 10g, and tola in UAE dirhams. 22K gold is the primary choice for jewelry shopping across Dubai's Gold Souk and retail outlets."
      },
      {
        question: "What is the 24K gold price in Dubai?",
        answer: "The 24K gold price in Dubai reflects 99.9% fine pure bullion gold in UAE dirhams per gram, tola, and ounce, favored by investors for investment bars and coins."
      },
      {
        question: "Why Is Dubai Called the City of Gold?",
        answer: "Dubai has long been recognized for its gold trading, jewelry and large retail markets. Dubai’s well-known gold souks and large jewelry industry have made it a major destination for gold buyers and visitors."
      }
    ]
  },
  SA: {
    code: "SA",
    name: "Saudi Arabia",
    slug: "saudi-arabia-gold-price",
    title: "Today Gold Price in Saudi Arabia (24K, 22K, 21K, 18K) - Live SAR Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/saudi-arabia-gold-price",
    flag: "🇸🇦",
    currencyCode: "SAR",
    currencySymbol: "SAR ",
    timeZone: "Asia/Riyadh",
    timeZoneLabel: "AST (Riyadh)",
    rates: {
      "24k": 282.40,
      "22k": 258.87,
      "21k": 247.10,
      "18k": 211.80,
      silver: 3.41,
      changePct: "+0.80%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Riyadh", region: "Capital Province", p24k: "SAR 282.40", p22k: "SAR 258.87", p18k: "SAR 211.80", trend: "+0.80%" },
      { city: "Jeddah", region: "Makkah Province", p24k: "SAR 282.40", p22k: "SAR 258.87", p18k: "SAR 211.80", trend: "+0.80%" },
      { city: "Makkah", region: "Holy City", p24k: "SAR 282.50", p22k: "SAR 258.95", p18k: "SAR 211.85", trend: "+0.82%" },
      { city: "Madinah", region: "Madinah Province", p24k: "SAR 282.50", p22k: "SAR 258.95", p18k: "SAR 211.85", trend: "+0.82%" },
      { city: "Dammam", region: "Eastern Province", p24k: "SAR 282.40", p22k: "SAR 258.87", p18k: "SAR 211.80", trend: "+0.80%" },
    ],
    metaDescription: "Check today's live gold price in Saudi Arabia (SAR). Get real-time 24K, 22K, 21K & 18K gold rates per gram in Riyadh, Jeddah, Makkah & Dammam with daily market trends.",
    marketInfo: {
      exchange: "Saudi Tadawul & Ministry of Commerce Bullion Registry",
      taxNotes: "15% VAT applies to commercial retail jewelry. Pure investment gold bars (.999) above 99% purity are VAT-exempt.",
      hallmark: "Saudi Standards, Metrology and Quality Organization (SASO) Stamp",
      overviewText: "Saudi Arabia boasts huge domestic demand fueled by wedding traditions, Umrah and Hajj pilgrims, and major gold mining operations by Ma'aden in the Mansourah and Massarah regions."
    },
    faqs: [
      {
        question: "Which gold purity is most popular in Saudi Arabia?",
        answer: "21K (87.5% pure) and 22K (91.6% pure) are the most popular gold purities for jewelry across Saudi markets."
      },
      {
        question: "Is gold tax-free in Saudi Arabia?",
        answer: "Investment-grade gold bars and coins (.999 pure) are exempt from VAT, whereas finished jewelry is subject to 15% VAT."
      }
    ]
  },
  GB: {
    code: "GB",
    name: "United Kingdom",
    slug: "united-kingdom-gold-price",
    title: "Today Gold Price in UK (24K, 22K, 18K) - Live Gold Rates in GBP (£) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/united-kingdom-gold-price",
    flag: "🇬🇧",
    currencyCode: "GBP",
    currencySymbol: "£",
    timeZone: "Europe/London",
    timeZoneLabel: "GMT/BST (London)",
    rates: {
      "24k": 59.45,
      "22k": 54.50,
      "21k": 52.02,
      "18k": 44.59,
      silver: 0.72,
      changePct: "+0.30%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "London", region: "Greater London", p24k: "£59.45", p22k: "£54.50", p18k: "£44.59", trend: "+0.30%" },
      { city: "Birmingham", region: "West Midlands", p24k: "£59.45", p22k: "£54.50", p18k: "£44.59", trend: "+0.30%" },
      { city: "Manchester", region: "North West", p24k: "£59.45", p22k: "£54.50", p18k: "£44.59", trend: "+0.30%" },
      { city: "Glasgow", region: "Scotland", p24k: "£59.48", p22k: "£54.53", p18k: "£44.61", trend: "+0.31%" },
    ],
    metaDescription: "Track live gold prices in UK today in GBP (£). View real-time 24K, 22K, 18K & 9K gold rates per gram, Royal Mint Sovereign & Britannia coin values across London & UK.",
    marketInfo: {
      exchange: "London Bullion Market Association (LBMA) & Royal Mint",
      taxNotes: "Investment gold is VAT-free in the UK. Gold Britannia and Sovereign coins produced by the Royal Mint are also Capital Gains Tax (CGT) exempt for UK residents.",
      hallmark: "UK Assay Office Hallmark (London, Birmingham, Sheffield, Edinburgh)",
      overviewText: "London is the global benchmark center for physical gold trading through the LBMA Gold Price auctions (AM/PM Fix), providing liquid institutional wholesale benchmarks."
    },
    faqs: [
      {
        question: "Why are Gold Sovereigns and Britannias tax-free in the UK?",
        answer: "Because Royal Mint Sovereign and Britannia gold coins are legal tender in the UK, they are entirely exempt from Capital Gains Tax (CGT) and VAT for UK taxpayers."
      },
      {
        question: "How is gold hallmarked in the UK?",
        answer: "By law, gold items weighing over 1 gram sold in the UK must be tested and stamped by an official UK Assay Office."
      }
    ]
  },
  CA: {
    code: "CA",
    name: "Canada",
    slug: "canada-gold-price",
    title: "Today Gold Price in Canada (24K, 22K, 18K) - Live Gold Rates in CAD ($) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/canada-gold-price",
    flag: "🇨🇦",
    currencyCode: "CAD",
    currencySymbol: "CAD $",
    timeZone: "America/Toronto",
    timeZoneLabel: "EST (Toronto)",
    rates: {
      "24k": 102.15,
      "22k": 93.63,
      "21k": 89.38,
      "18k": 76.61,
      silver: 1.24,
      changePct: "-0.40%",
      isUp: false,
    },
    hasCities: true,
    cities: [
      { city: "Toronto", region: "Ontario", p24k: "C$102.15", p22k: "C$93.63", p18k: "C$76.61", trend: "-0.40%" },
      { city: "Vancouver", region: "British Columbia", p24k: "C$102.18", p22k: "C$93.66", p18k: "C$76.63", trend: "-0.38%" },
      { city: "Montreal", region: "Quebec", p24k: "C$102.15", p22k: "C$93.63", p18k: "C$76.61", trend: "-0.40%" },
      { city: "Calgary", region: "Alberta", p24k: "C$102.12", p22k: "C$93.60", p18k: "C$76.58", trend: "-0.41%" },
    ],
    metaDescription: "Check today's live gold price in Canada (CAD). Get real-time 24K, 22K, 18K gold rates per gram, ounce & Gold Maple Leaf coin prices across Toronto, Vancouver & Montreal.",
    marketInfo: {
      exchange: "Royal Canadian Mint (RCM) & TSX Mining Index",
      taxNotes: "Investment gold bars and coins with purity of 99.5%+ are tax-exempt (no GST/HST) across Canada.",
      hallmark: "Royal Canadian Mint Quality Stamp & Canadian Hallmarking Standards",
      overviewText: "Canada is home to top gold mining giants and the renowned Royal Canadian Mint, producer of the world's purest 99.99% (four nines) Gold Maple Leaf bullion coins."
    },
    faqs: [
      {
        question: "Is gold bullion taxable in Canada?",
        answer: "No. Precious metal bullion bars or coins that are at least 99.5% pure gold are zero-rated for GST/HST across all Canadian provinces."
      }
    ]
  },
  AU: {
    code: "AU",
    name: "Australia",
    slug: "australia-gold-price",
    title: "Today Gold Price in Australia (24K, 22K, 18K) - Live Rates in AUD ($) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/australia-gold-price",
    flag: "🇦🇺",
    currencyCode: "AUD",
    currencySymbol: "A$",
    timeZone: "Australia/Sydney",
    timeZoneLabel: "AEST (Sydney)",
    rates: {
      "24k": 114.30,
      "22k": 104.77,
      "21k": 100.01,
      "18k": 85.72,
      silver: 1.38,
      changePct: "+0.60%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Sydney", region: "New South Wales", p24k: "A$114.30", p22k: "A$104.77", p18k: "A$85.72", trend: "+0.60%" },
      { city: "Melbourne", region: "Victoria", p24k: "A$114.30", p22k: "A$104.77", p18k: "A$85.72", trend: "+0.60%" },
      { city: "Perth", region: "Western Australia", p24k: "A$114.25", p22k: "A$104.72", p18k: "A$85.68", trend: "+0.62%" },
      { city: "Brisbane", region: "Queensland", p24k: "A$114.32", p22k: "A$104.79", p18k: "A$85.74", trend: "+0.59%" },
    ],
    metaDescription: "Track live gold prices in Australia today (AUD). View real-time 24K, 22K & 18K gold rates per gram, Perth Mint bullion coins & spot market trends across Sydney & Perth.",
    marketInfo: {
      exchange: "The Perth Mint & ASX Mining Index",
      taxNotes: "Investment-grade gold (.995+ purity) is exempt from Goods and Services Tax (GST) in Australia.",
      hallmark: "Perth Mint Swan Stamp & Australian Precious Metals Association Standards",
      overviewText: "As one of the top 3 gold-producing nations in the world, Australia's market is backed by the government-owned Perth Mint and vast mining reserves in Western Australia."
    },
    faqs: [
      {
        question: "Is gold GST-free in Australia?",
        answer: "Yes, precious metals sold as investment bullion with a purity of at least 99.5% gold are GST-free in Australia."
      }
    ]
  },
  SG: {
    code: "SG",
    name: "Singapore",
    slug: "singapore-gold-price",
    title: "Today Gold Price in Singapore (24K, 22K, 18K) - Live Rates in SGD (S$) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/singapore-gold-price",
    flag: "🇸🇬",
    currencyCode: "SGD",
    currencySymbol: "S$",
    timeZone: "Asia/Singapore",
    timeZoneLabel: "SGT (Singapore)",
    rates: {
      "24k": 101.45,
      "22k": 93.00,
      "21k": 88.77,
      "18k": 76.09,
      silver: 1.23,
      changePct: "+0.10%",
      isUp: true,
    },
    hasCities: false,
    metaDescription: "Check today's live gold price in Singapore (SGD). Get real-time 24K, 22K & 18K gold rates per gram from Singapore bullion dealers and jewelers with live market charts.",
    marketInfo: {
      exchange: "Singapore Bullion Market Association (SBMA) & Singapore Exchange (SGX)",
      taxNotes: "Investment Precious Metals (IPM) meeting 99.5%+ purity criteria are 100% exempt from GST in Singapore.",
      hallmark: "SAO Singapore Assay Office Stamp",
      overviewText: "Singapore is Southeast Asia's primary precious metals hub, featuring ultra-secure vaulting facilities (Le Freeport) and zero GST on investment gold."
    },
    faqs: [
      {
        question: "Why buy gold in Singapore?",
        answer: "Singapore boasts high political stability, zero GST on investment bullion, no capital gains tax, and world-class bullion storage facilities."
      }
    ]
  },
  MY: {
    code: "MY",
    name: "Malaysia",
    slug: "malaysia-gold-price",
    title: "Today Gold Price in Malaysia (24K, 22K, 18K) - Live MYR Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/malaysia-gold-price",
    flag: "🇲🇾",
    currencyCode: "MYR",
    currencySymbol: "RM ",
    timeZone: "Asia/Kuala_Lumpur",
    timeZoneLabel: "MYT (Kuala Lumpur)",
    rates: {
      "24k": 355.20,
      "22k": 325.60,
      "21k": 310.80,
      "18k": 266.40,
      silver: 4.30,
      changePct: "+0.20%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Kuala Lumpur", region: "Federal Territory", p24k: "RM 355.20", p22k: "RM 325.60", p18k: "RM 266.40", trend: "+0.20%" },
      { city: "Penang", region: "George Town", p24k: "RM 355.20", p22k: "RM 325.60", p18k: "RM 266.40", trend: "+0.20%" },
      { city: "Johor Bahru", region: "Johor", p24k: "RM 355.20", p22k: "RM 325.60", p18k: "RM 266.40", trend: "+0.20%" },
    ],
    metaDescription: "Check live gold price in Malaysia today (MYR). Track real-time 24K, 22K (916 gold) & 18K rates per gram across Kuala Lumpur, Penang & Johor Bahru jewelry markets.",
    marketInfo: {
      exchange: "Federation of Goldsmiths and Jewellers Association of Malaysia (FGJAM)",
      taxNotes: "No GST or Sales tax on investment gold bullion bars in Malaysia.",
      hallmark: "FGJAM Hallmark & Certified Quality Stamp",
      overviewText: "Gold in Malaysia is extensively traded in 916 (22K) and 999 (24K) purities. Local rates are governed by FGJAM daily price recommendations."
    },
    faqs: [
      {
        question: "What does 916 gold mean in Malaysia?",
        answer: "916 gold refers to 22 Karat gold containing 91.6% pure gold, which is the most widely sold jewelry purity in Malaysia."
      }
    ]
  },
  PK: {
    code: "PK",
    name: "Pakistan",
    slug: "pakistan-gold-price",
    title: "Today Gold Price in Pakistan (24K & 22K) - Live Tola & Gram Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/pakistan-gold-price",
    flag: "🇵🇰",
    currencyCode: "PKR",
    currencySymbol: "Rs ",
    timeZone: "Asia/Karachi",
    timeZoneLabel: "PKT (Karachi)",
    rates: {
      "24k": 21850.00,
      "22k": 20030.00,
      "21k": 19120.00,
      "18k": 16390.00,
      silver: 260.00,
      changePct: "+1.05%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Karachi", region: "Sindh", p24k: "Rs 21,850", p22k: "Rs 20,030", p18k: "Rs 16,390", trend: "+1.05%" },
      { city: "Lahore", region: "Punjab", p24k: "Rs 21,850", p22k: "Rs 20,030", p18k: "Rs 16,390", trend: "+1.05%" },
      { city: "Islamabad", region: "Federal Capital", p24k: "Rs 21,870", p22k: "Rs 20,050", p18k: "Rs 16,400", trend: "+1.08%" },
      { city: "Rawalpindi", region: "Punjab", p24k: "Rs 21,870", p22k: "Rs 20,050", p18k: "Rs 16,400", trend: "+1.08%" },
      { city: "Peshawar", region: "KPK", p24k: "Rs 21,860", p22k: "Rs 20,040", p18k: "Rs 16,395", trend: "+1.06%" },
    ],
    metaDescription: "Check today's live gold rate in Pakistan (PKR). Get official 24K & 22K gold prices per tola, 10 grams & 1 gram across Karachi APJEA, Lahore, Islamabad & Rawalpindi.",
    marketInfo: {
      exchange: "All Pakistan Gem and Jewellers Association (APJEA)",
      taxNotes: "Local duties and taxes apply to imported gold, while local gold rates track open market USD/PKR exchange rates.",
      hallmark: "APJEA Quality Seal",
      overviewText: "Gold in Pakistan is traditionally quoted per Tola (11.66 grams) and per 10 Grams. Karachi APJEA releases official daily benchmark rates."
    },
    faqs: [
      {
        question: "How many grams are in 1 Tola of gold in Pakistan?",
        answer: "In Pakistan, 1 Tola equals exactly 11.6638 grams of gold."
      }
    ]
  },
  QA: {
    code: "QA",
    name: "Qatar",
    slug: "qatar-gold-price",
    title: "Today Gold Price in Qatar (24K, 22K, 21K, 18K) - Live QAR Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/qatar-gold-price",
    flag: "🇶🇦",
    currencyCode: "QAR",
    currencySymbol: "QAR ",
    timeZone: "Asia/Qatar",
    timeZoneLabel: "AST (Doha)",
    rates: {
      "24k": 274.10,
      "22k": 251.25,
      "21k": 239.80,
      "18k": 205.50,
      silver: 3.31,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: false,
    metaDescription: "Track live gold price in Qatar today (QAR). View real-time 24K, 22K, 21K & 18K gold rates per gram in Doha Gold Souq with tax-free bullion buying updates & charts.",
    marketInfo: {
      exchange: "Qatar Central Bank & Doha Jewellers Association",
      taxNotes: "0% VAT on investment gold in Qatar.",
      hallmark: "Qatar Ministry of Commerce and Industry Stamp",
      overviewText: "Qatar maintains a thriving physical bullion market in Doha, with strict purity checks mandated by the government."
    },
    faqs: [
      {
        question: "Is gold tax-free in Qatar?",
        answer: "Yes, Qatar has 0% tax on physical gold purchases."
      }
    ]
  },
  KW: {
    code: "KW",
    name: "Kuwait",
    slug: "kuwait-gold-price",
    title: "Today Gold Price in Kuwait (24K, 22K, 21K, 18K) - Live KWD Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/kuwait-gold-price",
    flag: "🇰🇼",
    currencyCode: "KWD",
    currencySymbol: "KWD ",
    timeZone: "Asia/Kuwait",
    timeZoneLabel: "AST (Kuwait)",
    rates: {
      "24k": 23.15,
      "22k": 21.22,
      "21k": 20.25,
      "18k": 17.36,
      silver: 0.28,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: false,
    metaDescription: "Check today's live gold price in Kuwait (KWD). Get real-time 24K, 22K, 21K & 18K gold rates per gram and 10g in Kuwait City with daily bullion market movements.",
    marketInfo: {
      exchange: "Ministry of Commerce and Industry (MOCI Kuwait)",
      taxNotes: "No value added tax (VAT) on gold in Kuwait.",
      hallmark: "MOCI Kuwait Gold Hallmark",
      overviewText: "Kuwait possesses one of the world's strongest currencies (KWD), providing highly stable local gold pricing."
    },
    faqs: [
      {
        question: "What is 22K gold rate per gram in Kuwait today?",
        answer: "The 22K gold price in Kuwait is updated live on GoldMonitor based on the Ministry of Commerce and Industry (MOCI) benchmark and global bullion spot rates."
      }
    ]
  },
  OM: {
    code: "OM",
    name: "Oman",
    slug: "oman-gold-price",
    title: "Today Gold Price in Oman (24K, 22K, 21K, 18K) - Live OMR Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/oman-gold-price",
    flag: "🇴🇲",
    currencyCode: "OMR",
    currencySymbol: "OMR ",
    timeZone: "Asia/Muscat",
    timeZoneLabel: "GST (Muscat)",
    rates: {
      "24k": 29.00,
      "22k": 26.58,
      "21k": 25.37,
      "18k": 21.75,
      silver: 0.35,
      changePct: "+0.25%",
      isUp: true,
    },
    hasCities: false,
    metaDescription: "Track live gold price in Oman today (OMR). View real-time 24K, 22K, 21K & 18K gold rates per gram across Muscat Muttrah Souq, Salalah & Sohar jewelry centers.",
    marketInfo: {
      exchange: "Oman Directorate General for Standards and Metrology",
      taxNotes: "Zero VAT on investment gold bars and coins in Oman.",
      hallmark: "Omani Royal Hallmark Stamp",
      overviewText: "Gold trading in Oman centers around Muttrah Souq in Muscat, known for traditional Omani silver and gold craftwork."
    },
    faqs: [
      {
        question: "Where is gold traded in Oman?",
        answer: "Muscat's historic Muttrah Souq and modern jewelry centers in Ruwi are the main hubs for gold trading in Oman."
      }
    ]
  },
  BH: {
    code: "BH",
    name: "Bahrain",
    slug: "bahrain-gold-price",
    title: "Today Gold Price in Bahrain (24K, 22K, 21K, 18K) - Live BHD Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/bahrain-gold-price",
    flag: "🇧🇭",
    currencyCode: "BHD",
    currencySymbol: "BHD ",
    timeZone: "Asia/Bahrain",
    timeZoneLabel: "AST (Manama)",
    rates: {
      "24k": 28.38,
      "22k": 26.01,
      "21k": 24.83,
      "18k": 21.28,
      silver: 0.34,
      changePct: "+0.30%",
      isUp: true,
    },
    hasCities: false,
    metaDescription: "Check today's live gold rate in Bahrain (BHD). Get real-time 24K, 22K, 21K & 18K gold prices per gram in Manama Gold Souq with authentic hallmarked jewelry guides.",
    marketInfo: {
      exchange: "Ministry of Industry and Commerce (MOIC Bahrain)",
      taxNotes: "Bahrain exempts basic food items and precious metals from VAT.",
      hallmark: "Bahrain Gold Directorate Hallmark",
      overviewText: "Bahrain is legendary for pure 21K red and yellow gold filigree jewelry traded at the historic Manama Gold Souq."
    },
    faqs: [
      {
        question: "What makes Bahrain gold unique?",
        answer: "Bahraini gold is renowned for its signature 21K yellow and red luster, crafted by master artisans with centuries of heritage."
      }
    ]
  },
  JP: {
    code: "JP",
    name: "Japan",
    slug: "japan-gold-price",
    title: "Today Gold Price in Japan (24K, 22K, 18K) - Live Rates in JPY (¥) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/japan-gold-price",
    flag: "🇯🇵",
    currencyCode: "JPY",
    currencySymbol: "¥",
    timeZone: "Asia/Tokyo",
    timeZoneLabel: "JST (Tokyo)",
    rates: {
      "24k": 11820.00,
      "22k": 10835.00,
      "21k": 10340.00,
      "18k": 8865.00,
      silver: 142.00,
      changePct: "+0.70%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Tokyo", region: "Kanto", p24k: "¥ 11,820", p22k: "¥ 10,835", p18k: "¥ 8,865", trend: "+0.70%" },
      { city: "Osaka", region: "Kansai", p24k: "¥ 11,820", p22k: "¥ 10,835", p18k: "¥ 8,865", trend: "+0.70%" },
      { city: "Nagoya", region: "Chubu", p24k: "¥ 11,825", p22k: "¥ 10,840", p18k: "¥ 8,868", trend: "+0.72%" },
      { city: "Fukuoka", region: "Kyushu", p24k: "¥ 11,820", p22k: "¥ 10,835", p18k: "¥ 8,865", trend: "+0.70%" },
    ],
    metaDescription: "Track live gold price in Japan today in JPY (¥). View real-time 24K, 22K & 18K gold rates per gram based on Tanaka Kikinzoku & JPX benchmarks across Tokyo & Osaka.",
    marketInfo: {
      exchange: "Osaka Exchange (JPX) & Tanaka Kikinzoku Kogyo",
      taxNotes: "10% Consumption Tax applies to gold sales in Japan; tax-free shopping is available for qualified foreign tourists.",
      hallmark: "Japan Mint Hallmarking Scheme",
      overviewText: "Gold in Japan is benchmarked by Tanaka Kikinzoku Kogyo and traded on the Osaka Exchange (JPX)."
    },
    faqs: [
      {
        question: "How is gold priced in Japan?",
        answer: "Gold in Japan is quoted in Japanese Yen (¥) per gram based on JPX futures and Tanaka Kikinzoku retail benchmarks."
      }
    ]
  },
  AF: {
    code: "AF",
    name: "Afghanistan",
    slug: "afghanistan-gold-price",
    title: "Today Gold Price in Afghanistan (24K, 22K, 21K, 18K) - Live AFN Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/afghanistan-gold-price",
    flag: "🇦🇫",
    currencyCode: "AFN",
    currencySymbol: "؋",
    timeZone: "Asia/Kabul",
    timeZoneLabel: "AFT (Kabul)",
    rates: {
      "24k": 5250.00,
      "22k": 4812.50,
      "21k": 4593.75,
      "18k": 3937.50,
      silver: 63.70,
      changePct: "+0.45%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Kabul", region: "Kabul Province", p24k: "؋ 5,250", p22k: "؋ 4,812", p18k: "؋ 3,937", trend: "+0.45%" },
      { city: "Herat", region: "Herat Province", p24k: "؋ 5,255", p22k: "؋ 4,815", p18k: "؋ 3,940", trend: "+0.48%" },
      { city: "Mazar-i-Sharif", region: "Balkh", p24k: "؋ 5,248", p22k: "؋ 4,810", p18k: "؋ 3,935", trend: "+0.42%" },
    ],
    metaDescription: "Check today's live gold rate in Afghanistan (AFN). Get real-time 24K, 22K, 21K & 18K gold prices per gram and tola across Kabul Sarai Shahzada, Herat & Mazar-i-Sharif.",
    marketInfo: {
      exchange: "Da Afghanistan Bank (DAB) & Kabul Shahzada Money Exchange",
      taxNotes: "Precious metals trading in traditional bazaars is exempt from local VAT.",
      hallmark: "Traditional Kabul Goldsmith Guild Stamp",
      overviewText: "Gold trading in Afghanistan is centered around Sarai Shahzada in Kabul, where dealers and goldsmiths benchmark daily bullion rates."
    },
    faqs: [
      {
        question: "How is gold sold in Afghanistan?",
        answer: "Gold in Afghanistan is primarily traded per gram and per misqal/tola in traditional bazaars in 24K, 22K, and 21K purity."
      }
    ]
  },
  TR: {
    code: "TR",
    name: "Turkey",
    slug: "turkey-gold-price",
    title: "Today Gold Price in Turkey (24K, 22K, 18K, Gram Altın) - Live TRY (₺) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/turkey-gold-price",
    flag: "🇹🇷",
    currencyCode: "TRY",
    currencySymbol: "₺",
    timeZone: "Europe/Istanbul",
    timeZoneLabel: "TRT (Istanbul)",
    rates: {
      "24k": 2485.00,
      "22k": 2277.92,
      "21k": 2174.38,
      "18k": 1863.75,
      silver: 30.15,
      changePct: "+0.55%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Istanbul", region: "Marmara", p24k: "₺ 2,485", p22k: "₺ 2,278", p18k: "₺ 1,864", trend: "+0.55%" },
      { city: "Ankara", region: "Central Anatolia", p24k: "₺ 2,485", p22k: "₺ 2,278", p18k: "₺ 1,864", trend: "+0.55%" },
      { city: "Izmir", region: "Aegean", p24k: "₺ 2,488", p22k: "₺ 2,280", p18k: "₺ 1,866", trend: "+0.58%" },
    ],
    metaDescription: "Track live gold prices in Turkey today (TRY, ₺). View real-time Gram Altın, Çeyrek Altın, 24K, 22K & 18K rates in Istanbul Grand Bazaar (Kapalıçarşı) & Borsa Istanbul.",
    marketInfo: {
      exchange: "Borsa Istanbul (BIST Precious Metals Market) & Grand Bazaar (Kapalıçarşı)",
      taxNotes: "Investment grade gold bullion bars are tax exempt in Turkey.",
      hallmark: "Turkish State Mint (Darphane) Hallmark",
      overviewText: "Turkey's gold market is one of the world's largest, centered in the historic Grand Bazaar (Kapalıçarşı) and Borsa Istanbul."
    },
    faqs: [
      {
        question: "What is Gram Altın and Çeyrek Altın in Turkey?",
        answer: "Gram Altın refers to 1 gram of 24K pure gold, while Çeyrek Altın (Quarter Gold) is a traditional 22K coin weighing 1.75 grams widely used for gifts and savings."
      }
    ]
  },
  TH: {
    code: "TH",
    name: "Thailand",
    slug: "thailand-gold-price",
    title: "Today Gold Price in Thailand (96.5% & 24K) - Live THB (฿) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/thailand-gold-price",
    flag: "🇹🇭",
    currencyCode: "THB",
    currencySymbol: "฿",
    timeZone: "Asia/Bangkok",
    timeZoneLabel: "ICT (Bangkok)",
    rates: {
      "24k": 2710.00,
      "22k": 2484.17,
      "21k": 2371.25,
      "18k": 2032.50,
      silver: 32.70,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Bangkok", region: "Yaowarat (Chinatown)", p24k: "฿ 2,710", p22k: "฿ 2,484", p18k: "฿ 2,032", trend: "+0.40%" },
      { city: "Chiang Mai", region: "Northern Thailand", p24k: "฿ 2,712", p22k: "฿ 2,486", p18k: "฿ 2,034", trend: "+0.42%" },
      { city: "Phuket", region: "Southern Thailand", p24k: "฿ 2,710", p22k: "฿ 2,484", p18k: "฿ 2,032", trend: "+0.40%" },
    ],
    metaDescription: "Check live gold price in Thailand today (THB, ฿). Get real-time 96.5% Thai gold & 24K rates per baht weight and gram across Bangkok Yaowarat Chinatown gold shops.",
    marketInfo: {
      exchange: "Gold Traders Association of Thailand (GTA) & Yaowarat Gold Shops",
      taxNotes: "Gold ornaments and bars enjoy 0% VAT in Thailand when purchased from certified GTA member shops.",
      hallmark: "Thai Gold Traders Association Stamp",
      overviewText: "Thailand's gold trading is renowned for 96.5% pure Thai Gold measured in 'Baht weight' (15.244 grams per baht bar)."
    },
    faqs: [
      {
        question: "What is 1 Baht weight of gold in Thailand?",
        answer: "In Thailand, 1 Baht weight of gold bar equals 15.244 grams (or 15.16 grams for jewelry), with a standard purity of 96.5%."
      }
    ]
  },
  SK: {
    code: "SK",
    name: "Slovakia",
    slug: "slovakia-gold-price",
    title: "Today Gold Price in Slovakia (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/slovakia-gold-price",
    flag: "🇸🇰",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Bratislava",
    timeZoneLabel: "CET (Bratislava)",
    rates: {
      "24k": 69.30,
      "22k": 63.53,
      "21k": 60.64,
      "18k": 51.98,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Bratislava", region: "Bratislava Region", p24k: "€ 69.30", p22k: "€ 63.53", p18k: "€ 51.98", trend: "+0.35%" },
      { city: "Kosice", region: "Eastern Slovakia", p24k: "€ 69.30", p22k: "€ 63.53", p18k: "€ 51.98", trend: "+0.35%" },
      { city: "Presov", region: "Presov Region", p24k: "€ 69.32", p22k: "€ 63.55", p18k: "€ 52.00", trend: "+0.38%" },
    ],
    metaDescription: "Track live gold price in Slovakia today in EUR (€). View real-time 24K, 22K & 18K investment gold rates per gram in Bratislava & Kosice with EU VAT-free bullion guides.",
    marketInfo: {
      exchange: "National Bank of Slovakia (NBS) & European Central Bank (ECB)",
      taxNotes: "Investment gold bars and coins (.995+ purity) are exempt from VAT under European Union Council Directive 2006/112/EC.",
      hallmark: "Puncový úrad Slovenskej republiky (Slovak Assay Office)",
      overviewText: "Gold in Slovakia is traded in Euro (€) under strict European Union bullion regulations and Slovak Assay Office hallmarking."
    },
    faqs: [
      {
        question: "Is gold tax-free in Slovakia?",
        answer: "Yes, investment gold bars and minted coins with purity of 99.5% or higher are VAT-free across Slovakia under EU legislation."
      }
    ]
  },
  DK: {
    code: "DK",
    name: "Denmark",
    slug: "denmark-gold-price",
    title: "Today Gold Price in Denmark (24K, 22K, 18K) - Live DKK (kr) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/denmark-gold-price",
    flag: "🇩🇰",
    currencyCode: "DKK",
    currencySymbol: "kr ",
    timeZone: "Europe/Copenhagen",
    timeZoneLabel: "CET (Copenhagen)",
    rates: {
      "24k": 516.00,
      "22k": 473.00,
      "21k": 451.50,
      "18k": 387.00,
      silver: 6.23,
      changePct: "+0.30%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Copenhagen", region: "Capital Region", p24k: "kr 516.00", p22k: "kr 473.00", p18k: "kr 387.00", trend: "+0.30%" },
      { city: "Aarhus", region: "Central Denmark", p24k: "kr 516.00", p22k: "kr 473.00", p18k: "kr 387.00", trend: "+0.30%" },
      { city: "Odense", region: "Funen", p24k: "kr 516.50", p22k: "kr 473.50", p18k: "kr 387.40", trend: "+0.32%" },
    ],
    metaDescription: "Check today's live gold price in Denmark (DKK, kr). Get real-time 24K, 22K & 18K gold rates per gram in Copenhagen & Aarhus with Nordic bullion market benchmarks.",
    marketInfo: {
      exchange: "Danmarks Nationalbank & Nordic Bullion Markets",
      taxNotes: "Investment gold bars and legal tender bullion coins are exempt from Danish Moms (VAT).",
      hallmark: "Edelmetalmarkering (Danish Assay Office Hallmark)",
      overviewText: "Denmark's gold market is priced in Danish Krone (DKK) linked to LBMA international benchmarks, with strong retail demand for investment bars in Copenhagen."
    },
    faqs: [
      {
        question: "Is investment gold subject to VAT in Denmark?",
        answer: "No, investment-grade gold bars and recognized gold coins are exempt from Denmark's 25% Moms (VAT)."
      }
    ]
  },
  DE: {
    code: "DE",
    name: "Germany",
    slug: "germany-gold-price",
    title: "Today Gold Price in Germany (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/germany-gold-price",
    flag: "🇩🇪",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Berlin",
    timeZoneLabel: "CET (Berlin)",
    rates: {
      "24k": 69.50,
      "22k": 63.71,
      "21k": 60.81,
      "18k": 52.13,
      silver: 0.85,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Frankfurt", region: "Hesse", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.35%" },
      { city: "Berlin", region: "Berlin", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.35%" },
      { city: "Munich", region: "Bavaria", p24k: "€ 69.55", p22k: "€ 63.75", p18k: "€ 52.18", trend: "+0.38%" },
    ],
    metaDescription: "Track live gold price in Germany today in EUR (€). View real-time 24K, 22K & 18K investment gold rates per gram across Frankfurt, Munich & Berlin bullion dealers.",
    marketInfo: {
      exchange: "Deutsche Bundesbank & Frankfurt Stock Exchange (FWB)",
      taxNotes: "Investment gold (bars and bullion coins) is exempt from VAT (Mehrwertsteuer) in Germany.",
      hallmark: "Feingehalt Stempel (German Assay Office Hallmark 999/916/750)",
      overviewText: "Germany is one of Europe's largest investment gold markets with trading centered in Frankfurt and Munich priced in Euros (€)."
    },
    faqs: [
      {
        question: "Is investment gold VAT-free in Germany?",
        answer: "Yes, investment gold bars (.995+) and legal tender bullion coins are exempt from Mehrwertsteuer (VAT) in Germany."
      }
    ]
  },
  ZA: {
    code: "ZA",
    name: "South Africa",
    slug: "south-africa-gold-price",
    title: "Today Gold Price in South Africa (24K, 22K, 18K) - Live ZAR (R) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/south-africa-gold-price",
    flag: "🇿🇦",
    currencyCode: "ZAR",
    currencySymbol: "R ",
    timeZone: "Africa/Johannesburg",
    timeZoneLabel: "SAST",
    rates: {
      "24k": 1395.50,
      "22k": 1279.21,
      "21k": 1221.06,
      "18k": 1046.63,
      silver: 16.85,
      changePct: "+0.42%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Johannesburg", region: "Gauteng", p24k: "R 1,395.50", p22k: "R 1,279.20", p18k: "R 1,046.60", trend: "+0.42%" },
      { city: "Cape Town", region: "Western Cape", p24k: "R 1,395.50", p22k: "R 1,279.20", p18k: "R 1,046.60", trend: "+0.42%" },
      { city: "Durban", region: "KwaZulu-Natal", p24k: "R 1,396.00", p22k: "R 1,279.60", p18k: "R 1,047.00", trend: "+0.45%" },
      { city: "Pretoria", region: "Gauteng", p24k: "R 1,395.50", p22k: "R 1,279.20", p18k: "R 1,046.60", trend: "+0.42%" },
    ],
    metaDescription: "Check live gold price in South Africa today in ZAR (Rand). Real-time 24K, 22K & 18K gold rate per gram, Krugerrand price, and bullion market updates in Johannesburg & Cape Town.",
    marketInfo: {
      exchange: "Johannesburg Stock Exchange (JSE) & SA Reserve Bank",
      taxNotes: "Krugerrands and investment gold bars are zero-rated for VAT (0%) in South Africa.",
      hallmark: "South African Bureau of Standards (SABS) Gold Mark",
      overviewText: "South Africa is world-famous for the Krugerrand and historic gold mining on the Witwatersrand basin, with prices benchmarked on the JSE and Rand Refinery."
    },
    faqs: [
      {
        question: "Is VAT charged on Krugerrands in South Africa?",
        answer: "No, legal tender Krugerrand gold coins are zero-rated for VAT (0%) under South African tax law."
      }
    ]
  },
  PH: {
    code: "PH",
    name: "Philippines",
    slug: "philippines-gold-price",
    title: "Today Gold Price in Philippines (24K, 22K, 18K) - Live PHP (₱) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/philippines-gold-price",
    flag: "🇵🇭",
    currencyCode: "PHP",
    currencySymbol: "₱",
    timeZone: "Asia/Manila",
    timeZoneLabel: "PHT",
    rates: {
      "24k": 4350.00,
      "22k": 3987.50,
      "21k": 3806.25,
      "18k": 3262.50,
      silver: 52.40,
      changePct: "+0.38%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Manila", region: "Metro Manila", p24k: "₱4,350.00", p22k: "₱3,987.50", p18k: "₱3,262.50", trend: "+0.38%" },
      { city: "Cebu City", region: "Central Visayas", p24k: "₱4,350.00", p22k: "₱3,987.50", p18k: "₱3,262.50", trend: "+0.38%" },
      { city: "Davao City", region: "Davao Region", p24k: "₱4,355.00", p22k: "₱3,992.00", p18k: "₱3,266.00", trend: "+0.40%" },
      { city: "Quezon City", region: "Metro Manila", p24k: "₱4,350.00", p22k: "₱3,987.50", p18k: "₱3,262.50", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Philippines today in Philippine Peso (PHP, ₱). View 24K, 22K, 21K (Saudi Gold), and 18K gold rate per gram in Ongpin, Manila & Cebu with BSP updates.",
    marketInfo: {
      exchange: "Bangko Sentral ng Pilipinas (BSP) Gold Buying Stations",
      taxNotes: "Gold sales to Bangko Sentral ng Pilipinas (BSP) are exempt from excise and income tax under RA 11256.",
      hallmark: "BPS Philippine Standard Mark (999.9, 916, 750)",
      overviewText: "In the Philippines, retail gold jewelry is heavily traded in Ongpin Street (Binondo, Manila) and Cebu, with strong demand for 21K Saudi gold and 18K Italian gold."
    },
    faqs: [
      {
        question: "What is the most popular gold karat in the Philippines?",
        answer: "18K (750) and 21K (Saudi Gold) are the most popular choices for jewelry in the Philippines, while 24K is bought for investment bars."
      }
    ]
  },
  VN: {
    code: "VN",
    name: "Vietnam",
    slug: "vietnam-gold-price",
    title: "Giá Vàng Hôm Nay Tại Việt Nam - SJC 24K 18K (VND / Lượng / Chỉ) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/vietnam-gold-price",
    flag: "🇻🇳",
    currencyCode: "VND",
    currencySymbol: "₫",
    timeZone: "Asia/Ho_Chi_Minh",
    timeZoneLabel: "ICT",
    rates: {
      "24k": 2185000,
      "22k": 2002917,
      "21k": 1911875,
      "18k": 1638750,
      silver: 26500,
      changePct: "+0.50%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Ho Chi Minh City", region: "South", p24k: "₫2,185,000", p22k: "₫2,002,900", p18k: "₫1,638,750", trend: "+0.50%" },
      { city: "Hanoi", region: "North", p24k: "₫2,185,000", p22k: "₫2,002,900", p18k: "₫1,638,750", trend: "+0.50%" },
      { city: "Da Nang", region: "Central", p24k: "₫2,186,000", p22k: "₫2,003,800", p18k: "₫1,639,500", trend: "+0.52%" },
    ],
    metaDescription: "Cập nhật giá vàng hôm nay tại Việt Nam (VND). Bảng giá vàng SJC, 9999 (24K), 22K, 18K theo lượng, chỉ và gram tại TP.HCM, Hà Nội, Đà Nẵng mới nhất.",
    marketInfo: {
      exchange: "Saigon Jewelry Company (SJC) & State Bank of Vietnam (SBV)",
      taxNotes: "Gold transactions are regulated by the State Bank of Vietnam under Decree 24/2012/ND-CP.",
      hallmark: "SJC 999.9 Gold Seal & Vàng Rồng Thăng Long",
      overviewText: "Gold in Vietnam is traditionally traded in 'Lượng' (tael = 37.5 grams) or 'Chỉ' (3.75 grams), with SJC bullion bars serving as the national benchmark."
    },
    faqs: [
      {
        question: "1 lượng vàng hay 1 chỉ vàng bằng bao nhiêu gram?",
        answer: "1 lượng vàng (cây vàng) bằng đúng 37.5 gram (10 chỉ), và 1 chỉ vàng bằng 3.75 gram."
      }
    ]
  },
  UA: {
    code: "UA",
    name: "Ukraine",
    slug: "ukraine-gold-price",
    title: "Today Gold Price in Ukraine (24K, 22K, 18K) - Live UAH (₴) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/ukraine-gold-price",
    flag: "🇺🇦",
    currencyCode: "UAH",
    currencySymbol: "₴",
    timeZone: "Europe/Kyiv",
    timeZoneLabel: "EET",
    rates: {
      "24k": 3120.00,
      "22k": 2860.00,
      "21k": 2730.00,
      "18k": 2340.00,
      silver: 37.50,
      changePct: "+0.45%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Kyiv", region: "Kyiv", p24k: "₴ 3,120.00", p22k: "₴ 2,860.00", p18k: "₴ 2,340.00", trend: "+0.45%" },
      { city: "Lviv", region: "Lviv", p24k: "₴ 3,120.00", p22k: "₴ 2,860.00", p18k: "₴ 2,340.00", trend: "+0.45%" },
      { city: "Odesa", region: "Odesa", p24k: "₴ 3,125.00", p22k: "₴ 2,864.00", p18k: "₴ 2,343.00", trend: "+0.48%" },
    ],
    metaDescription: "Live gold price in Ukraine today in Hryvnia (UAH, ₴). Check 24K, 22K & 18K gold rate per gram with National Bank of Ukraine (NBU) official bullion rates.",
    marketInfo: {
      exchange: "National Bank of Ukraine (NBU) Official Exchange",
      taxNotes: "Investment banking gold bars are regulated by the NBU with specific VAT exemptions.",
      hallmark: "State Assay Chamber of Ukraine (585, 750, 999.9)",
      overviewText: "Gold prices in Ukraine are officially published by the National Bank of Ukraine (NBU) in Hryvnia per gram."
    },
    faqs: [
      {
        question: "What is the standard purity for gold jewelry in Ukraine?",
        answer: "The 585 hallmark (14K) and 750 hallmark (18K) are the most common standards for jewelry in Ukraine."
      }
    ]
  },
  KE: {
    code: "KE",
    name: "Kenya",
    slug: "kenya-gold-price",
    title: "Today Gold Price in Kenya (24K, 22K, 18K) - Live KES (KSh) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/kenya-gold-price",
    flag: "🇰🇪",
    currencyCode: "KES",
    currencySymbol: "KSh ",
    timeZone: "Africa/Nairobi",
    timeZoneLabel: "EAT",
    rates: {
      "24k": 9850.00,
      "22k": 9029.17,
      "21k": 8618.75,
      "18k": 7387.50,
      silver: 118.50,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Nairobi", region: "Nairobi", p24k: "KSh 9,850.00", p22k: "KSh 9,029.00", p18k: "KSh 7,387.50", trend: "+0.35%" },
      { city: "Mombasa", region: "Coast", p24k: "KSh 9,850.00", p22k: "KSh 9,029.00", p18k: "KSh 7,387.50", trend: "+0.35%" },
      { city: "Kisumu", region: "Nyanza", p24k: "KSh 9,855.00", p22k: "KSh 9,033.00", p18k: "KSh 7,391.00", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Kenya today in Kenyan Shillings (KES, KSh). Check 24K, 22K & 18K gold rate per gram in Nairobi & Mombasa bullion markets.",
    marketInfo: {
      exchange: "Central Bank of Kenya (CBK) & Nairobi Bullion Market",
      taxNotes: "Precious metals trading is subject to Kenya Revenue Authority (KRA) mining royalties and standard VAT.",
      hallmark: "KEBS (Kenya Bureau of Standards) Certification",
      overviewText: "Nairobi is the primary trading hub for physical gold jewelry and bullion in East Africa, priced in Kenyan Shillings (KES)."
    },
    faqs: [
      {
        question: "Where is gold mostly traded in Kenya?",
        answer: "The jewelry quarter in Nairobi CBD and Biashara Street are the major hubs for retail gold in Kenya."
      }
    ]
  },
  ID: {
    code: "ID",
    name: "Indonesia",
    slug: "indonesia-gold-price",
    title: "Harga Emas Hari Ini di Indonesia (Antam 24K, 22K, 18K) - Live IDR (Rp) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/indonesia-gold-price",
    flag: "🇮🇩",
    currencyCode: "IDR",
    currencySymbol: "Rp ",
    timeZone: "Asia/Jakarta",
    timeZoneLabel: "WIB",
    rates: {
      "24k": 1285000,
      "22k": 1177917,
      "21k": 1124375,
      "18k": 963750,
      silver: 15600,
      changePct: "+0.45%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Jakarta", region: "DKI Jakarta", p24k: "Rp 1,285,000", p22k: "Rp 1,177,900", p18k: "Rp 963,750", trend: "+0.45%" },
      { city: "Surabaya", region: "Jawa Timur", p24k: "Rp 1,285,000", p22k: "Rp 1,177,900", p18k: "Rp 963,750", trend: "+0.45%" },
      { city: "Bandung", region: "Jawa Barat", p24k: "Rp 1,286,000", p22k: "Rp 1,178,800", p18k: "Rp 964,500", trend: "+0.48%" },
      { city: "Medan", region: "Sumatera Utara", p24k: "Rp 1,285,500", p22k: "Rp 1,178,300", p18k: "Rp 964,100", trend: "+0.46%" },
    ],
    metaDescription: "Cek harga emas Antam hari ini di Indonesia (IDR, Rp). Update harga emas 24K, 22K, 18K per gram, per mayam di Jakarta, Surabaya, Bandung & Butik Emas LM.",
    marketInfo: {
      exchange: "PT Aneka Tambang Tbk (Antam Logam Mulia) & Bank Indonesia",
      taxNotes: "Under PMK 48/2023, gold bullion purchases with NPWP are subject to 0.25% PPh 22, while non-NPWP is 0.5%.",
      hallmark: "Antam LBMA CertiEye Fine Gold 999.9",
      overviewText: "Antam Logam Mulia bars are Indonesia's most trusted gold investment vehicle, traded with LBMA-accredited CertiEye authentication."
    },
    faqs: [
      {
        question: "Berapa pajak pembelian emas batangan Antam di Indonesia?",
        answer: "Sesuai PMK 48/2023, pembelian emas batangan dikenakan PPh 22 sebesar 0.25% bagi pemegang NPWP dan 0.5% untuk non-NPWP."
      }
    ]
  },
  MA: {
    code: "MA",
    name: "Morocco",
    slug: "morocco-gold-price",
    title: "Today Gold Price in Morocco (24K, 22K, 18K) - Live MAD Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/morocco-gold-price",
    flag: "🇲🇦",
    currencyCode: "MAD",
    currencySymbol: "MAD ",
    timeZone: "Africa/Casablanca",
    timeZoneLabel: "WEST",
    rates: {
      "24k": 765.00,
      "22k": 701.25,
      "21k": 669.38,
      "18k": 573.75,
      silver: 9.25,
      changePct: "+0.32%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Casablanca", region: "Grand Casablanca", p24k: "MAD 765.00", p22k: "MAD 701.25", p18k: "MAD 573.75", trend: "+0.32%" },
      { city: "Rabat", region: "Rabat-Salé-Kénitra", p24k: "MAD 765.00", p22k: "MAD 701.25", p18k: "MAD 573.75", trend: "+0.32%" },
      { city: "Marrakech", region: "Marrakech-Safi", p24k: "MAD 766.00", p22k: "MAD 702.15", p18k: "MAD 574.50", trend: "+0.35%" },
    ],
    metaDescription: "Live gold price in Morocco today in Moroccan Dirham (MAD). Track 24K, 22K & 18K (750) gold rate per gram in Casablanca, Rabat & Marrakech souks.",
    marketInfo: {
      exchange: "Bank Al-Maghrib & Casablanca Bullion Markets",
      taxNotes: "Precious metals assay and hallmark duties are managed by the Administration des Douanes et Impôts Indirects.",
      hallmark: "Poinçon de Garantie Marocain (18K Tête d'Aigle / 750)",
      overviewText: "18K (750 hallmark) is the standard jewelry grade in Moroccan souks, with trading active in Casablanca's Derb Omar and Marrakech."
    },
    faqs: [
      {
        question: "Which gold karat is most used for jewelry in Morocco?",
        answer: "18 Karat (750 purity) stamped with the official eagle hallmark is the benchmark jewelry karat across Morocco."
      }
    ]
  },
  JO: {
    code: "JO",
    name: "Jordan",
    slug: "jordan-gold-price",
    title: "Today Gold Price in Jordan (24K, 21K, 18K) - Live JOD (JD) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/jordan-gold-price",
    flag: "🇯🇴",
    currencyCode: "JOD",
    currencySymbol: "JD ",
    timeZone: "Asia/Amman",
    timeZoneLabel: "AST",
    rates: {
      "24k": 53.40,
      "22k": 48.95,
      "21k": 46.73,
      "18k": 40.05,
      silver: 0.65,
      changePct: "+0.28%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Amman", region: "Amman", p24k: "JD 53.40", p22k: "JD 48.95", p18k: "JD 40.05", trend: "+0.28%" },
      { city: "Zarqa", region: "Zarqa", p24k: "JD 53.40", p22k: "JD 48.95", p18k: "JD 40.05", trend: "+0.28%" },
      { city: "Irbid", region: "Irbid", p24k: "JD 53.45", p22k: "JD 49.00", p18k: "JD 40.10", trend: "+0.30%" },
    ],
    metaDescription: "Check live gold price in Jordan today in Jordanian Dinar (JOD, JD). Official General Syndicate of Jewellers rates for 24K, 21K & 18K per gram in Amman.",
    marketInfo: {
      exchange: "General Syndicate of Owners of Trade and Jewelry Shops (Jordan)",
      taxNotes: "Daily retail prices are officially declared by the Syndicate in coordination with the Ministry of Industry and Trade.",
      hallmark: "Jordanian Assay Hallmark (21K 875, 24K 999)",
      overviewText: "In Jordan, 21K gold is the primary choice for wedding jewelry, with daily official rates issued twice a day in Amman."
    },
    faqs: [
      {
        question: "How often are gold prices updated in Jordan?",
        answer: "The General Syndicate of Jewellers in Amman updates official pricing twice daily (morning and afternoon bulletins)."
      }
    ]
  },
  ES: {
    code: "ES",
    name: "Spain",
    slug: "spain-gold-price",
    title: "Today Gold Price in Spain (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/spain-gold-price",
    flag: "🇪🇸",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Madrid",
    timeZoneLabel: "CET (Madrid)",
    rates: {
      "24k": 69.45,
      "22k": 63.66,
      "21k": 60.77,
      "18k": 52.09,
      silver: 0.84,
      changePct: "+0.34%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Madrid", region: "Community of Madrid", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.34%" },
      { city: "Barcelona", region: "Catalonia", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.34%" },
      { city: "Valencia", region: "Valencian Community", p24k: "€ 69.50", p22k: "€ 63.70", p18k: "€ 52.12", trend: "+0.36%" },
    ],
    metaDescription: "Live gold price in Spain today in Euros (EUR, €). Check 24K investment bullion bars and 18K jewelry gold rates per gram across Madrid, Barcelona & Valencia.",
    marketInfo: {
      exchange: "Bolsas y Mercados Españoles (BME) & Banco de España",
      taxNotes: "Investment gold bars and qualifying coins are VAT-exempt (IVA 0%) across Spain under Law 37/1992.",
      hallmark: "Laboratorio Oficial de Contraste Español (750, 999)",
      overviewText: "Spain has an active gold investment market with zero VAT on investment bullion bars, and 18K (750) dominating retail jewelry."
    },
    faqs: [
      {
        question: "Is VAT applied on investment gold in Spain?",
        answer: "No, investment gold is exempt from VAT (IVA) under Special Scheme for Investment Gold in Spain."
      }
    ]
  },
  NZ: {
    code: "NZ",
    name: "New Zealand",
    slug: "new-zealand-gold-price",
    title: "Today Gold Price in New Zealand (24K, 22K, 18K) - Live NZD (NZ$) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/new-zealand-gold-price",
    flag: "🇳🇿",
    currencyCode: "NZD",
    currencySymbol: "NZ$ ",
    timeZone: "Pacific/Auckland",
    timeZoneLabel: "NZST",
    rates: {
      "24k": 128.50,
      "22k": 117.79,
      "21k": 112.44,
      "18k": 96.38,
      silver: 1.55,
      changePct: "+0.38%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Auckland", region: "Auckland", p24k: "NZ$ 128.50", p22k: "NZ$ 117.79", p18k: "NZ$ 96.38", trend: "+0.38%" },
      { city: "Wellington", region: "Wellington", p24k: "NZ$ 128.50", p22k: "NZ$ 117.79", p18k: "NZ$ 96.38", trend: "+0.38%" },
      { city: "Christchurch", region: "Canterbury", p24k: "NZ$ 128.60", p22k: "NZ$ 117.88", p18k: "NZ$ 96.45", trend: "+0.40%" },
    ],
    metaDescription: "Live gold price in New Zealand today in NZD ($). View real-time 24K, 22K & 18K gold rate per gram and per troy ounce in Auckland, Wellington & Christchurch.",
    marketInfo: {
      exchange: "New Zealand Mint & Reserve Bank of New Zealand (RBNZ)",
      taxNotes: "Fine gold bars (.995+) and coins are exempt from New Zealand GST (0% GST).",
      hallmark: "New Zealand Assay & Hallmark Standards",
      overviewText: "New Zealand bullion trading is centered around Auckland and Wellington, featuring recognized mint bars and Kiwi bullion coins."
    },
    faqs: [
      {
        question: "Is there GST on bullion gold in New Zealand?",
        answer: "No, investment-grade bullion gold (at least 99.5% pure) is zero-rated for GST in New Zealand."
      }
    ]
  },
  LY: {
    code: "LY",
    name: "Libya",
    slug: "libya-gold-price",
    title: "Today Gold Price in Libya (24K, 21K, 18K) - Live LYD Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/libya-gold-price",
    flag: "🇱🇾",
    currencyCode: "LYD",
    currencySymbol: "LD ",
    timeZone: "Africa/Tripoli",
    timeZoneLabel: "EET",
    rates: {
      "24k": 365.00,
      "22k": 334.58,
      "21k": 319.38,
      "18k": 273.75,
      silver: 4.40,
      changePct: "+0.45%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Tripoli", region: "Tripoli", p24k: "LD 365.00", p22k: "LD 334.58", p18k: "LD 273.75", trend: "+0.45%" },
      { city: "Benghazi", region: "Benghazi", p24k: "LD 365.50", p22k: "LD 335.00", p18k: "LD 274.10", trend: "+0.48%" },
      { city: "Misrata", region: "Misrata", p24k: "LD 365.00", p22k: "LD 334.58", p18k: "LD 273.75", trend: "+0.45%" },
    ],
    metaDescription: "Live gold price in Libya today in Libyan Dinar (LYD). Check real-time 24K, 21K & 18K gold rate per gram in Souk Al-Dahab, Tripoli & Benghazi.",
    marketInfo: {
      exchange: "Central Bank of Libya & Tripoli Gold Souk",
      taxNotes: "Precious metals trading in traditional souks follows spot bullion quotes.",
      hallmark: "Libyan Assay Office (21K, 18K)",
      overviewText: "Libya's gold market operates primarily through traditional gold souks in Tripoli and Benghazi, with high demand for 21K jewelry."
    },
    faqs: [
      {
        question: "What is the most popular gold karat in Libya?",
        answer: "21 Karat gold is the preferred karat for bridal and traditional jewelry in Libyan markets."
      }
    ]
  },
  IT: {
    code: "IT",
    name: "Italy",
    slug: "italy-gold-price",
    title: "Today Gold Price in Italy (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/italy-gold-price",
    flag: "🇮🇹",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Rome",
    timeZoneLabel: "CET (Rome)",
    rates: {
      "24k": 69.48,
      "22k": 63.69,
      "21k": 60.80,
      "18k": 52.11,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Rome", region: "Lazio", p24k: "€ 69.48", p22k: "€ 63.69", p18k: "€ 52.11", trend: "+0.35%" },
      { city: "Milan", region: "Lombardy", p24k: "€ 69.48", p22k: "€ 63.69", p18k: "€ 52.11", trend: "+0.35%" },
      { city: "Vicenza", region: "Veneto", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.38%" },
      { city: "Arezzo", region: "Tuscany", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Italy today in EUR (€). Check real-time 24K investment gold and 18K (750) jewelry rates in Rome, Milan, Vicenza & Arezzo goldsmith hubs.",
    marketInfo: {
      exchange: "Banca d'Italia & Borsa Italiana (Milan)",
      taxNotes: "Oro da investimento (investment gold) is completely exempt from Italian IVA (VAT) under Law 7/2000.",
      hallmark: "Marchio di Identificazione Metalli Preziosi (750, 999)",
      overviewText: "Italy is Europe's premier gold jewelry manufacturing capital, led by historic artisan districts in Vicenza, Arezzo, and Valenza."
    },
    faqs: [
      {
        question: "Is Italian jewelry strictly 18K?",
        answer: "Yes, traditional Italian luxury jewelry is internationally celebrated for its 18K (750/1000) hallmark standard."
      }
    ]
  },
  MX: {
    code: "MX",
    name: "Mexico",
    slug: "mexico-gold-price",
    title: "Today Gold Price in Mexico (24K, 22K, 18K, 14K) - Live MXN Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/mexico-gold-price",
    flag: "🇲🇽",
    currencyCode: "MXN",
    currencySymbol: "Mex$ ",
    timeZone: "America/Mexico_City",
    timeZoneLabel: "CST (Mexico)",
    rates: {
      "24k": 1420.00,
      "22k": 1301.67,
      "21k": 1242.50,
      "18k": 1065.00,
      silver: 17.20,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Mexico City", region: "CDMX", p24k: "Mex$ 1,420.00", p22k: "Mex$ 1,301.60", p18k: "Mex$ 1,065.00", trend: "+0.40%" },
      { city: "Guadalajara", region: "Jalisco", p24k: "Mex$ 1,420.00", p22k: "Mex$ 1,301.60", p18k: "Mex$ 1,065.00", trend: "+0.40%" },
      { city: "Monterrey", region: "Nuevo León", p24k: "Mex$ 1,422.00", p22k: "Mex$ 1,303.50", p18k: "Mex$ 1,066.50", trend: "+0.42%" },
    ],
    metaDescription: "Live gold price in Mexico today in Mexican Pesos (MXN). Check 24K, 22K, 18K & 14K gold rates and Centenario gold coin prices with Banco de México updates.",
    marketInfo: {
      exchange: "Banco de México (Banxico) & Bolsa Mexicana de Valores (BMV)",
      taxNotes: "Investment bullion coins (such as the Centenario and Libertad) are exempt from Mexican IVA.",
      hallmark: "Norma Oficial Mexicana NOM-033-SCFI (585, 750, 999)",
      overviewText: "Mexico is one of the world's greatest precious metal producers, renowned for its legendary 50 Pesos Centenario and Libertad gold coins."
    },
    faqs: [
      {
        question: "What is the Centenario gold coin in Mexico?",
        answer: "The Centenario is Mexico's famous 50 Pesos gold bullion coin containing 37.5 grams (1.20565 troy oz) of pure gold."
      }
    ]
  },
  RU: {
    code: "RU",
    name: "Russia",
    slug: "russia-gold-price",
    title: "Today Gold Price in Russia (24K, 22K, 18K) - Live RUB (₽) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/russia-gold-price",
    flag: "🇷🇺",
    currencyCode: "RUB",
    currencySymbol: "₽",
    timeZone: "Europe/Moscow",
    timeZoneLabel: "MSK",
    rates: {
      "24k": 7150.00,
      "22k": 6554.17,
      "21k": 6256.25,
      "18k": 5362.50,
      silver: 86.50,
      changePct: "+0.55%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Moscow", region: "Moscow", p24k: "₽ 7,150.00", p22k: "₽ 6,554.00", p18k: "₽ 5,362.50", trend: "+0.55%" },
      { city: "Saint Petersburg", region: "North-West", p24k: "₽ 7,150.00", p22k: "₽ 6,554.00", p18k: "₽ 5,362.50", trend: "+0.55%" },
      { city: "Novosibirsk", region: "Siberia", p24k: "₽ 7,155.00", p22k: "₽ 6,558.00", p18k: "₽ 5,366.00", trend: "+0.58%" },
    ],
    metaDescription: "Live gold price in Russia today in Russian Rubles (RUB, ₽). Check 24K, 22K, 585 & 18K gold rate per gram with Bank of Russia & Moscow Exchange (MOEX) rates.",
    marketInfo: {
      exchange: "Moscow Exchange (MOEX) & Central Bank of Russia (CBR)",
      taxNotes: "Physical gold bar purchases by individuals are exempt from 20% VAT (NDS) in Russia.",
      hallmark: "Russian State Assay Chamber Proba (585, 750, 999.9)",
      overviewText: "Russia is the world's second-largest gold producing nation, with the Central Bank of Russia actively managing domestic bullion benchmarks."
    },
    faqs: [
      {
        question: "Is VAT charged on gold bars in Russia?",
        answer: "No, Russia abolished the 20% VAT (NDS) on physical gold bullion bar purchases for private citizens."
      }
    ]
  },
  HK: {
    code: "HK",
    name: "Hong Kong",
    slug: "hong-kong-gold-price",
    title: "Today Gold Price in Hong Kong (24K, 22K, 18K) - Live HKD ($) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/hong-kong-gold-price",
    flag: "🇭🇰",
    currencyCode: "HKD",
    currencySymbol: "HK$ ",
    timeZone: "Asia/Hong_Kong",
    timeZoneLabel: "HKT",
    rates: {
      "24k": 589.50,
      "22k": 540.38,
      "21k": 515.81,
      "18k": 442.13,
      silver: 7.12,
      changePct: "+0.36%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Hong Kong Island", region: "Central", p24k: "HK$ 589.50", p22k: "HK$ 540.38", p18k: "HK$ 442.13", trend: "+0.36%" },
      { city: "Kowloon", region: "Tsim Sha Tsui", p24k: "HK$ 589.50", p22k: "HK$ 540.38", p18k: "HK$ 442.13", trend: "+0.36%" },
      { city: "New Territories", region: "Sha Tin", p24k: "HK$ 589.50", p22k: "HK$ 540.38", p18k: "HK$ 442.13", trend: "+0.36%" },
    ],
    metaDescription: "Live gold price in Hong Kong today in HKD ($). View 24K (Chuk Kam 999.9), 22K & 18K gold rate per tael and per gram with CGSE market updates.",
    marketInfo: {
      exchange: "Chinese Gold and Silver Exchange (CGSE)",
      taxNotes: "Hong Kong has no VAT, GST, or capital gains tax on gold trading (completely tax-free).",
      hallmark: "Chuk Kam (足金 999.9 Fine Gold Hallmark)",
      overviewText: "Hong Kong is Asia's premier gold trading center with zero import duties or sales taxes, benchmarked on the Chinese Gold and Silver Exchange."
    },
    faqs: [
      {
        question: "Is gold tax-free to buy in Hong Kong?",
        answer: "Yes, Hong Kong imposes 0% sales tax, 0% VAT, and 0% duty on gold and precious metals."
      }
    ]
  },
  SE: {
    code: "SE",
    name: "Sweden",
    slug: "sweden-gold-price",
    title: "Today Gold Price in Sweden (24K, 22K, 18K) - Live SEK (kr) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/sweden-gold-price",
    flag: "🇸🇪",
    currencyCode: "SEK",
    currencySymbol: "kr ",
    timeZone: "Europe/Stockholm",
    timeZoneLabel: "CET (Stockholm)",
    rates: {
      "24k": 782.00,
      "22k": 716.83,
      "21k": 684.25,
      "18k": 586.50,
      silver: 9.45,
      changePct: "+0.30%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Stockholm", region: "Stockholm", p24k: "kr 782.00", p22k: "kr 716.83", p18k: "kr 586.50", trend: "+0.30%" },
      { city: "Gothenburg", region: "Västra Götaland", p24k: "kr 782.00", p22k: "kr 716.83", p18k: "kr 586.50", trend: "+0.30%" },
      { city: "Malmö", region: "Skåne", p24k: "kr 782.50", p22k: "kr 717.30", p18k: "kr 586.90", trend: "+0.32%" },
    ],
    metaDescription: "Live gold price in Sweden today in Swedish Krona (SEK, kr). Real-time 24K investment gold and 18K jewelry rates in Stockholm, Gothenburg & Malmö.",
    marketInfo: {
      exchange: "Sveriges Riksbank & Nasdaq Nordic Stockholm",
      taxNotes: "Investment gold bars and qualifying bullion coins are exempt from Swedish Moms (VAT).",
      hallmark: "Kattfoten (Swedish Three Crowns Assay Hallmark)",
      overviewText: "Sweden's gold market operates under EU investment gold directives with zero VAT on investment bars in Stockholm."
    },
    faqs: [
      {
        question: "Is VAT (Moms) charged on investment gold in Sweden?",
        answer: "No, investment gold bars with purity >= 99.5% are exempt from Sweden's 25% VAT."
      }
    ]
  },
  KH: {
    code: "KH",
    name: "Cambodia",
    slug: "cambodia-gold-price",
    title: "Today Gold Price in Cambodia (24K, 22K, 18K) - Live KHR (៛) & USD Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/cambodia-gold-price",
    flag: "🇰🇭",
    currencyCode: "KHR",
    currencySymbol: "៛",
    timeZone: "Asia/Phnom_Penh",
    timeZoneLabel: "ICT",
    rates: {
      "24k": 308000,
      "22k": 282333,
      "21k": 269500,
      "18k": 231000,
      silver: 3720,
      changePct: "+0.42%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Phnom Penh", region: "Phnom Penh", p24k: "៛ 308,000", p22k: "៛ 282,300", p18k: "៛ 231,000", trend: "+0.42%" },
      { city: "Siem Reap", region: "Siem Reap", p24k: "៛ 308,000", p22k: "៛ 282,300", p18k: "៛ 231,000", trend: "+0.42%" },
      { city: "Battambang", region: "Battambang", p24k: "៛ 308,500", p22k: "៛ 282,800", p18k: "៛ 231,400", trend: "+0.45%" },
    ],
    metaDescription: "Live gold price in Cambodia today in Riel (KHR, ៛) & USD. Check 24K, 22K & 18K gold rate per damlung and per chi in Phnom Penh Central Market.",
    marketInfo: {
      exchange: "National Bank of Cambodia & Cambodian Derivatives Exchange",
      taxNotes: "Gold is traditionally traded in US Dollars and Khmer Riel across Phnom Penh markets.",
      hallmark: "Cambodian Assay Hallmark",
      overviewText: "Gold in Cambodia is traded per Damlung (tael = 37.5 grams) or Chi (3.75 grams) centered at Psar Thmey (Central Market)."
    },
    faqs: [
      {
        question: "How is gold measured in Cambodia?",
        answer: "Gold is traditionally measured in Chi (3.75g) and Damlung (37.5g) across Cambodian gold shops."
      }
    ]
  },
  AR: {
    code: "AR",
    name: "Argentina",
    slug: "argentina-gold-price",
    title: "Today Gold Price in Argentina (24K, 22K, 18K) - Live ARS ($) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/argentina-gold-price",
    flag: "🇦🇷",
    currencyCode: "ARS",
    currencySymbol: "ARS$ ",
    timeZone: "America/Argentina/Buenos_Aires",
    timeZoneLabel: "ART",
    rates: {
      "24k": 68500.00,
      "22k": 62791.67,
      "21k": 59937.50,
      "18k": 51375.00,
      silver: 830.00,
      changePct: "+0.60%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Buenos Aires", region: "CABA", p24k: "ARS$ 68,500.00", p22k: "ARS$ 62,790.00", p18k: "ARS$ 51,375.00", trend: "+0.60%" },
      { city: "Córdoba", region: "Córdoba", p24k: "ARS$ 68,500.00", p22k: "ARS$ 62,790.00", p18k: "ARS$ 51,375.00", trend: "+0.60%" },
      { city: "Rosario", region: "Santa Fe", p24k: "ARS$ 68,550.00", p22k: "ARS$ 62,840.00", p18k: "ARS$ 51,410.00", trend: "+0.62%" },
    ],
    metaDescription: "Live gold price in Argentina today in Argentine Pesos (ARS). Track 24K pure bullion and 18K jewelry gold rates in Buenos Aires with Banco Ciudad updates.",
    marketInfo: {
      exchange: "Banco Central de la República Argentina (BCRA) & Banco Ciudad",
      taxNotes: "Investment bullion bars (oro fino) are traded through authorized state banks and exchange houses.",
      hallmark: "Sello de Garantía Ley 750 / 999",
      overviewText: "Gold is widely utilized as an inflation hedge and store of value in Buenos Aires, priced in Argentine Pesos and USD."
    },
    faqs: [
      {
        question: "Where can you buy official gold bars in Argentina?",
        answer: "Banco Ciudad in Buenos Aires is the primary official institution selling certified 999.9 gold bullion bars."
      }
    ]
  },
  LK: {
    code: "LK",
    name: "Sri Lanka",
    slug: "sri-lanka-gold-price",
    title: "Today Gold Price in Sri Lanka (24K, 22K, 18K) - Live LKR (Rs) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/sri-lanka-gold-price",
    flag: "🇱🇰",
    currencyCode: "LKR",
    currencySymbol: "Rs ",
    timeZone: "Asia/Colombo",
    timeZoneLabel: "IST (Sri Lanka)",
    rates: {
      "24k": 22450.00,
      "22k": 20579.17,
      "21k": 19643.75,
      "18k": 16837.50,
      silver: 271.00,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Colombo", region: "Western", p24k: "Rs 22,450.00", p22k: "Rs 20,579.00", p18k: "Rs 16,837.50", trend: "+0.40%" },
      { city: "Kandy", region: "Central", p24k: "Rs 22,450.00", p22k: "Rs 20,579.00", p18k: "Rs 16,837.50", trend: "+0.40%" },
      { city: "Galle", region: "Southern", p24k: "Rs 22,460.00", p22k: "Rs 20,588.00", p18k: "Rs 16,845.00", trend: "+0.42%" },
      { city: "Jaffna", region: "Northern", p24k: "Rs 22,455.00", p22k: "Rs 20,583.00", p18k: "Rs 16,841.00", trend: "+0.41%" },
    ],
    metaDescription: "Live gold price in Sri Lanka today in Sri Lankan Rupees (LKR). View 24K, 22K sovereign (Pound/Pavan) and gram rates in Sea Street, Colombo.",
    marketInfo: {
      exchange: "Central Bank of Sri Lanka (CBSL) & Sea Street Jewellers Guild",
      taxNotes: "Customs duty and VAT apply to imported bullion and jewelry under Sri Lanka Customs regulations.",
      hallmark: "National Gem and Jewellery Authority (NGJA) Hallmark",
      overviewText: "Sea Street in Pettah (Colombo) is Sri Lanka's historic gold hub, with prices quoted per 8g Sovereign (Pavan) and per gram."
    },
    faqs: [
      {
        question: "How much is 1 Gold Sovereign (Pound) in Sri Lanka today?",
        answer: "1 Sovereign (Pavan) equals 8 grams of gold, widely quoted in 22K and 24K on Sea Street, Colombo."
      }
    ]
  },
  FR: {
    code: "FR",
    name: "France",
    slug: "france-gold-price",
    title: "Today Gold Price in France (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/france-gold-price",
    flag: "🇫🇷",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Paris",
    timeZoneLabel: "CET (Paris)",
    rates: {
      "24k": 69.46,
      "22k": 63.67,
      "21k": 60.78,
      "18k": 52.10,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Paris", region: "Île-de-France", p24k: "€ 69.46", p22k: "€ 63.67", p18k: "€ 52.10", trend: "+0.35%" },
      { city: "Lyon", region: "Auvergne-Rhône-Alpes", p24k: "€ 69.46", p22k: "€ 63.67", p18k: "€ 52.10", trend: "+0.35%" },
      { city: "Marseille", region: "Provence-Alpes-Côte d'Azur", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.37%" },
    ],
    metaDescription: "Live gold price in France today in EUR (€). Check 24K bullion bars (Lingot d'or), Napoléon 20 Francs coins, and 18K jewelry rates across Paris & Lyon.",
    marketInfo: {
      exchange: "Banque de France & CPoR Devises / Euronext Paris",
      taxNotes: "Investment gold is VAT-free in France (0% TVA). On resale, investors choose between 11.5% flat tax (TMP) or capital gains tax (TPV).",
      hallmark: "Poinçon de Garantie Tête d'Aigle (18K 750) & Tête de Minerve",
      overviewText: "France features an active bullion market famous for the 20 Francs Napoléon gold coin and 1kg Lingot d'Or priced in Paris."
    },
    faqs: [
      {
        question: "Is gold subject to VAT in France?",
        answer: "No, investment gold (bars >= 99.5% and qualifying coins) is totally exempt from TVA (VAT) in France."
      }
    ]
  },
  MV: {
    code: "MV",
    name: "Maldives",
    slug: "maldives-gold-price",
    title: "Today Gold Price in Maldives (24K, 22K, 18K) - Live MVR (Rf) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/maldives-gold-price",
    flag: "🇲🇻",
    currencyCode: "MVR",
    currencySymbol: "Rf ",
    timeZone: "Indian/Maldives",
    timeZoneLabel: "MVT",
    rates: {
      "24k": 1165.00,
      "22k": 1067.92,
      "21k": 1019.38,
      "18k": 873.75,
      silver: 14.10,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Malé", region: "Kaafu", p24k: "Rf 1,165.00", p22k: "Rf 1,067.90", p18k: "Rf 873.75", trend: "+0.35%" },
      { city: "Hulhumalé", region: "Kaafu", p24k: "Rf 1,165.00", p22k: "Rf 1,067.90", p18k: "Rf 873.75", trend: "+0.35%" },
      { city: "Addu City", region: "Seenu", p24k: "Rf 1,166.00", p22k: "Rf 1,068.80", p18k: "Rf 874.50", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Maldives today in Maldivian Rufiyaa (MVR, Rf). View 24K, 22K & 18K gold rate per gram in Malé and Hulhumalé jewelry shops.",
    marketInfo: {
      exchange: "Maldives Monetary Authority (MMA) & Malé Gold Market",
      taxNotes: "Import duty and Goods and Services Tax (GST) apply as per MIRA guidelines.",
      hallmark: "Maldivian Assay Standards",
      overviewText: "Gold jewelry and bullion in the Maldives are traded in Maldivian Rufiyaa (MVR) and USD, primarily in the capital Malé."
    },
    faqs: [
      {
        question: "What is the primary currency for gold trading in Maldives?",
        answer: "Gold is priced in Maldivian Rufiyaa (MVR / Rf) and frequently transacted in US Dollars."
      }
    ]
  },
  DZ: {
    code: "DZ",
    name: "Algeria",
    slug: "algeria-gold-price",
    title: "Today Gold Price in Algeria (24K, 22K, 18K) - Live DZD (DA) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/algeria-gold-price",
    flag: "🇩🇿",
    currencyCode: "DZD",
    currencySymbol: "DA ",
    timeZone: "Africa/Algiers",
    timeZoneLabel: "CET (Algiers)",
    rates: {
      "24k": 10150.00,
      "22k": 9304.17,
      "21k": 8881.25,
      "18k": 7612.50,
      silver: 122.50,
      changePct: "+0.45%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Algiers", region: "Algiers", p24k: "DA 10,150.00", p22k: "DA 9,304.00", p18k: "DA 7,612.50", trend: "+0.45%" },
      { city: "Oran", region: "Oran", p24k: "DA 10,150.00", p22k: "DA 9,304.00", p18k: "DA 7,612.50", trend: "+0.45%" },
      { city: "Constantine", region: "Constantine", p24k: "DA 10,155.00", p22k: "DA 9,308.00", p18k: "DA 7,616.00", trend: "+0.48%" },
    ],
    metaDescription: "Live gold price in Algeria today in Algerian Dinar (DZD, DA). Check 24K, 22K & 18K gold rate per gram in Algiers, Oran & Constantine gold markets.",
    marketInfo: {
      exchange: "Bank of Algeria & Algiers Bullion Markets",
      taxNotes: "Precious metals assay and guarantee marks are regulated by Algerian customs and tax authorities.",
      hallmark: "Poinçon de Garantie Algérien (18K 750)",
      overviewText: "18K (750 hallmark) is the standard for bridal and traditional jewelry in Algeria, with active trading in Algiers and Oran."
    },
    faqs: [
      {
        question: "Which gold purity is most popular in Algeria?",
        answer: "18 Karat (750 purity) is the standard jewelry grade across all Algerian provinces."
      }
    ]
  },
  RS: {
    code: "RS",
    name: "Serbia",
    slug: "serbia-gold-price",
    title: "Today Gold Price in Serbia (24K, 22K, 18K) - Live RSD (din) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/serbia-gold-price",
    flag: "🇷🇸",
    currencyCode: "RSD",
    currencySymbol: "din ",
    timeZone: "Europe/Belgrade",
    timeZoneLabel: "CET (Belgrade)",
    rates: {
      "24k": 8150.00,
      "22k": 7470.83,
      "21k": 7131.25,
      "18k": 6112.50,
      silver: 98.40,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Belgrade", region: "Belgrade", p24k: "din 8,150.00", p22k: "din 7,470.80", p18k: "din 6,112.50", trend: "+0.35%" },
      { city: "Novi Sad", region: "Vojvodina", p24k: "din 8,150.00", p22k: "din 7,470.80", p18k: "din 6,112.50", trend: "+0.35%" },
      { city: "Niš", region: "Southern Serbia", p24k: "din 8,155.00", p22k: "din 7,475.00", p18k: "din 6,116.00", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Serbia today in Serbian Dinars (RSD). Check 24K investment gold and 14K/18K jewelry rates in Belgrade with National Bank of Serbia benchmarks.",
    marketInfo: {
      exchange: "National Bank of Serbia (NBS) & Belgrade Stock Exchange",
      taxNotes: "Investment gold in bars and coins is exempt from Serbian VAT (PDV 0%) since 2018.",
      hallmark: "Direkcija za Mere i Dragocene Metale (DMDM Hallmark)",
      overviewText: "Serbia offers 0% VAT on investment gold bars and coins, with trading active across Belgrade financial institutions."
    },
    faqs: [
      {
        question: "Is investment gold exempt from VAT in Serbia?",
        answer: "Yes, investment gold is free from PDV (VAT) under Serbian tax regulations."
      }
    ]
  },
  BW: {
    code: "BW",
    name: "Botswana",
    slug: "botswana-gold-price",
    title: "Today Gold Price in Botswana (24K, 22K, 18K) - Live BWP (P) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/botswana-gold-price",
    flag: "🇧🇼",
    currencyCode: "BWP",
    currencySymbol: "P ",
    timeZone: "Africa/Gaborone",
    timeZoneLabel: "CAT",
    rates: {
      "24k": 1025.00,
      "22k": 939.58,
      "21k": 896.88,
      "18k": 768.75,
      silver: 12.40,
      changePct: "+0.38%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Gaborone", region: "South-East", p24k: "P 1,025.00", p22k: "P 939.58", p18k: "P 768.75", trend: "+0.38%" },
      { city: "Francistown", region: "North-East", p24k: "P 1,025.00", p22k: "P 939.58", p18k: "P 768.75", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Botswana today in Botswana Pula (BWP, P). Check 24K, 22K & 18K gold rate per gram in Gaborone & Francistown.",
    marketInfo: {
      exchange: "Bank of Botswana & Botswana Stock Exchange (BSE)",
      taxNotes: "Precious metals trading is regulated by the Ministry of Minerals and Energy and BURS.",
      hallmark: "Botswana Bureau of Standards (BOBS)",
      overviewText: "Botswana's gold market is priced in Pula (BWP) with bullion trading concentrated in Gaborone."
    },
    faqs: [
      {
        question: "Where is gold primarily traded in Botswana?",
        answer: "Gaborone and Francistown are the main trading centers for retail jewelry and bullion in Botswana."
      }
    ]
  },
  ZW: {
    code: "ZW",
    name: "Zimbabwe",
    slug: "zimbabwe-gold-price",
    title: "Today Gold Price in Zimbabwe (24K, 22K, 18K) - Live USD Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/zimbabwe-gold-price",
    flag: "🇿🇼",
    currencyCode: "USD",
    currencySymbol: "$",
    timeZone: "Africa/Harare",
    timeZoneLabel: "CAT",
    rates: {
      "24k": 75.35,
      "22k": 69.07,
      "21k": 65.93,
      "18k": 56.51,
      silver: 0.91,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Harare", region: "Harare", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.40%" },
      { city: "Bulawayo", region: "Bulawayo", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.40%" },
    ],
    metaDescription: "Live gold price in Zimbabwe today in USD. View 24K, 22K & 18K gold rates per gram, Mosi-oa-Tunya gold coin prices and Fidelity Gold Refinery updates.",
    marketInfo: {
      exchange: "Fidelity Gold Refinery & Reserve Bank of Zimbabwe (RBZ)",
      taxNotes: "Physical gold and Mosi-oa-Tunya bullion coins are official legal tender stores of value in Zimbabwe.",
      hallmark: "Fidelity Gold Refinery Certified Assays",
      overviewText: "Zimbabwe is a prominent African gold producer, famous for the Reserve Bank's Mosi-oa-Tunya 1oz gold coins."
    },
    faqs: [
      {
        question: "What is Zimbabwe's official gold bullion coin?",
        answer: "The Mosi-oa-Tunya (Smoke That Thunders) is Zimbabwe's official gold coin introduced by the Reserve Bank of Zimbabwe."
      }
    ]
  },
  NL: {
    code: "NL",
    name: "Netherlands",
    slug: "netherlands-gold-price",
    title: "Today Gold Price in Netherlands (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/netherlands-gold-price",
    flag: "🇳🇱",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Amsterdam",
    timeZoneLabel: "CET (Amsterdam)",
    rates: {
      "24k": 69.45,
      "22k": 63.66,
      "21k": 60.77,
      "18k": 52.09,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Amsterdam", region: "North Holland", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.35%" },
      { city: "Rotterdam", region: "South Holland", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.35%" },
      { city: "The Hague", region: "South Holland", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.35%" },
      { city: "Utrecht", region: "Utrecht", p24k: "€ 69.50", p22k: "€ 63.70", p18k: "€ 52.12", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in the Netherlands today in EUR (€). Check 24K investment gold bars (beleggingsgoud), Gouden Tientje coins, and 18K/14K jewelry rates in Amsterdam.",
    marketInfo: {
      exchange: "De Nederlandsche Bank (DNB) & Euronext Amsterdam",
      taxNotes: "Investment gold bars and Gouden Tientje coins are completely exempt from BTW (0% VAT).",
      hallmark: "WaarborgHolland (Gouda Assay Office Hallmark 585, 750, 999)",
      overviewText: "The Netherlands is a major European bullion trading center with 0% BTW on investment-grade gold bars and classic Gouden Tientjes."
    },
    faqs: [
      {
        question: "Is gold subject to BTW (VAT) in the Netherlands?",
        answer: "No, investment gold bars (.995+) and recognized bullion coins are 0% BTW (VAT-free) in the Netherlands."
      }
    ]
  },
  LU: {
    code: "LU",
    name: "Luxembourg",
    slug: "luxembourg-gold-price",
    title: "Today Gold Price in Luxembourg (24K, 22K, 18K) - Live EUR (€) | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/luxembourg-gold-price",
    flag: "🇱🇺",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Luxembourg",
    timeZoneLabel: "CET (Luxembourg)",
    rates: {
      "24k": 69.45,
      "22k": 63.66,
      "21k": 60.77,
      "18k": 52.09,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Luxembourg City", region: "Luxembourg", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.35%" },
      { city: "Esch-sur-Alzette", region: "Esch", p24k: "€ 69.45", p22k: "€ 63.66", p18k: "€ 52.09", trend: "+0.35%" },
    ],
    metaDescription: "Live gold price in Luxembourg today in EUR (€). View real-time 24K investment gold bars and 18K jewelry rates in Luxembourg financial district.",
    marketInfo: {
      exchange: "Banque Centrale du Luxembourg & Luxembourg Stock Exchange",
      taxNotes: "Investment gold bars and coins are exempt from TVA (0% VAT) in Luxembourg.",
      hallmark: "Bureau de Garantie du Luxembourg",
      overviewText: "Luxembourg is an international private banking hub with extensive secure vaulting services and tax-free investment gold trading."
    },
    faqs: [
      {
        question: "Is gold tax-free in Luxembourg?",
        answer: "Yes, investment gold is exempt from VAT (TVA) across Luxembourg financial institutions."
      }
    ]
  },
  LB: {
    code: "LB",
    name: "Lebanon",
    slug: "lebanon-gold-price",
    title: "Today Gold Price in Lebanon (24K, 21K, 18K) - Live USD & LBP Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/lebanon-gold-price",
    flag: "🇱🇧",
    currencyCode: "USD",
    currencySymbol: "$",
    timeZone: "Asia/Beirut",
    timeZoneLabel: "EET",
    rates: {
      "24k": 75.35,
      "22k": 69.07,
      "21k": 65.93,
      "18k": 56.51,
      silver: 0.91,
      changePct: "+0.38%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Beirut", region: "Beirut", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.38%" },
      { city: "Tripoli", region: "North", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.38%" },
      { city: "Sidon", region: "South", p24k: "$75.40", p22k: "$69.12", p18k: "$56.55", trend: "+0.40%" },
    ],
    metaDescription: "Live gold price in Lebanon today in USD & LBP. Real-time 24K, 21K & 18K jewelry gold rates in Beirut Gold Souk (Burj Hammoud) and Tripoli.",
    marketInfo: {
      exchange: "Banque du Liban (BDL) & Beirut Gold Souk",
      taxNotes: "Gold in Lebanon is primarily priced and transacted in USD in retail souks.",
      hallmark: "Lebanese Assay Office Hallmark (750, 875)",
      overviewText: "Beirut and Burj Hammoud are legendary Middle Eastern jewelry crafting centers, with 18K and 21K gold priced in US Dollars."
    },
    faqs: [
      {
        question: "What currency is used for gold purchases in Lebanon?",
        answer: "Due to local market conventions, gold bullion and jewelry in Lebanon are priced and traded primarily in US Dollars ($)."
      }
    ]
  },
  PE: {
    code: "PE",
    name: "Peru",
    slug: "peru-gold-price",
    title: "Today Gold Price in Peru (24K, 22K, 18K) - Live PEN (S/.) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/peru-gold-price",
    flag: "🇵🇪",
    currencyCode: "PEN",
    currencySymbol: "S/. ",
    timeZone: "America/Lima",
    timeZoneLabel: "PET",
    rates: {
      "24k": 284.50,
      "22k": 260.79,
      "21k": 248.94,
      "18k": 213.38,
      silver: 3.45,
      changePct: "+0.40%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Lima", region: "Lima", p24k: "S/. 284.50", p22k: "S/. 260.79", p18k: "S/. 213.38", trend: "+0.40%" },
      { city: "Arequipa", region: "Arequipa", p24k: "S/. 284.50", p22k: "S/. 260.79", p18k: "S/. 213.38", trend: "+0.40%" },
      { city: "Cusco", region: "Cusco", p24k: "S/. 285.00", p22k: "S/. 261.25", p18k: "S/. 213.75", trend: "+0.42%" },
    ],
    metaDescription: "Live gold price in Peru today in Peruvian Soles (PEN, S/.). Check 24K, 22K & 18K gold rate per gram in Lima, Arequipa & Cusco jewelry markets.",
    marketInfo: {
      exchange: "Banco Central de Reserva del Perú (BCRP) & Bolsa de Valores de Lima (BVL)",
      taxNotes: "Precious metals mining and trading are governed by SUNAT tax regulations.",
      hallmark: "Sello de Garantía Ley 750 / 999 Perú",
      overviewText: "Peru is South America's largest gold producer with rich ancient metallurgical heritage and active bullion trading in Lima."
    },
    faqs: [
      {
        question: "Is Peru a major producer of gold?",
        answer: "Yes, Peru is the leading gold-producing nation in Latin America and ranked among the top 10 globally."
      }
    ]
  },
  IE: {
    code: "IE",
    name: "Ireland",
    slug: "ireland-gold-price",
    title: "Today Gold Price in Ireland (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/ireland-gold-price",
    flag: "🇮🇪",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Europe/Dublin",
    timeZoneLabel: "IST / GMT (Dublin)",
    rates: {
      "24k": 69.46,
      "22k": 63.67,
      "21k": 60.78,
      "18k": 52.10,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Dublin", region: "Leinster", p24k: "€ 69.46", p22k: "€ 63.67", p18k: "€ 52.10", trend: "+0.35%" },
      { city: "Cork", region: "Munster", p24k: "€ 69.46", p22k: "€ 63.67", p18k: "€ 52.10", trend: "+0.35%" },
      { city: "Galway", region: "Connacht", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.37%" },
    ],
    metaDescription: "Live gold price in Ireland today in EUR (€). Check 24K investment gold bars and 18K/14K Claddagh jewelry rates in Dublin & Cork with Dublin Assay Office standards.",
    marketInfo: {
      exchange: "Central Bank of Ireland & Dublin Assay Office",
      taxNotes: "Investment gold bars and qualifying bullion coins are exempt from Irish VAT (0% VAT).",
      hallmark: "Dublin Assay Office Hallmark (Hibernia Mark 750, 999)",
      overviewText: "Ireland's bullion trade is centered in Dublin, with legal gold hallmark certification provided by the historic Dublin Assay Office established in 1637."
    },
    faqs: [
      {
        question: "Is VAT payable on gold bullion in Ireland?",
        answer: "No, investment gold is exempt from Irish VAT under EU Council Directive 98/80/EC."
      }
    ]
  },
  IL: {
    code: "IL",
    name: "Israel",
    slug: "israel-gold-price",
    title: "Today Gold Price in Israel (24K, 22K, 18K) - Live ILS (₪) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/israel-gold-price",
    flag: "🇮🇱",
    currencyCode: "ILS",
    currencySymbol: "₪",
    timeZone: "Asia/Jerusalem",
    timeZoneLabel: "IST (Jerusalem)",
    rates: {
      "24k": 278.00,
      "22k": 254.83,
      "21k": 243.25,
      "18k": 208.50,
      silver: 3.38,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Tel Aviv", region: "Tel Aviv", p24k: "₪ 278.00", p22k: "₪ 254.83", p18k: "₪ 208.50", trend: "+0.35%" },
      { city: "Jerusalem", region: "Jerusalem", p24k: "₪ 278.00", p22k: "₪ 254.83", p18k: "₪ 208.50", trend: "+0.35%" },
      { city: "Haifa", region: "Haifa", p24k: "₪ 278.50", p22k: "₪ 255.30", p18k: "₪ 208.90", trend: "+0.38%" },
    ],
    metaDescription: "Live gold price in Israel today in Israeli Shekels (ILS, ₪). Check 24K investment gold and 18K/14K jewelry rates in Tel Aviv & Jerusalem with Standards Institution of Israel marks.",
    marketInfo: {
      exchange: "Bank of Israel & Tel Aviv Stock Exchange (TASE)",
      taxNotes: "Precious metals trade is regulated by the Standards Institution of Israel (SII).",
      hallmark: "Standards Institution of Israel (SII) Hallmark (Kinnor / Harp Mark 585, 750)",
      overviewText: "Israel features a sophisticated precious metal and jewelry exchange district centered in the Tel Aviv Diamond Exchange area."
    },
    faqs: [
      {
        question: "What is the official hallmark on gold in Israel?",
        answer: "Gold jewelry in Israel must bear the official Harp (Kinnor) hallmark from the Standards Institution of Israel."
      }
    ]
  },
  SO: {
    code: "SO",
    name: "Somalia",
    slug: "somalia-gold-price",
    title: "Today Gold Price in Somalia (24K, 22K, 18K) - Live USD & SOS Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/somalia-gold-price",
    flag: "🇸🇴",
    currencyCode: "USD",
    currencySymbol: "$",
    timeZone: "Africa/Mogadishu",
    timeZoneLabel: "EAT",
    rates: {
      "24k": 75.35,
      "22k": 69.07,
      "21k": 65.93,
      "18k": 56.51,
      silver: 0.91,
      changePct: "+0.38%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Mogadishu", region: "Banaadir", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.38%" },
      { city: "Hargeisa", region: "Woqooyi Galbeed", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.38%" },
      { city: "Bosaso", region: "Bari", p24k: "$75.40", p22k: "$69.12", p18k: "$56.55", trend: "+0.40%" },
    ],
    metaDescription: "Live gold price in Somalia today in USD & Somali Shillings. Real-time 24K, 22K & 21K gold rates in Mogadishu Gold Market (Suuqa Dahabka).",
    marketInfo: {
      exchange: "Central Bank of Somalia & Mogadishu Gold Market (Suuqa Dahabka)",
      taxNotes: "Physical gold in Somalia is priced and transacted predominantly in US Dollars.",
      hallmark: "Traditional Assay Marks (21K, 22K)",
      overviewText: "Gold trading in Somalia is vibrant across Suuqa Dahabka in Mogadishu and Hargeisa, with strong cultural preference for 21K and 22K gold."
    },
    faqs: [
      {
        question: "How is gold transacted in Somalia?",
        answer: "Gold is quoted in grams and tolas, primarily traded in US Dollars across Somali jewelry souks."
      }
    ]
  },
  EC: {
    code: "EC",
    name: "Ecuador",
    slug: "ecuador-gold-price",
    title: "Today Gold Price in Ecuador (24K, 22K, 18K) - Live USD ($) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/ecuador-gold-price",
    flag: "🇪🇨",
    currencyCode: "USD",
    currencySymbol: "$",
    timeZone: "America/Guayaquil",
    timeZoneLabel: "ECT",
    rates: {
      "24k": 75.35,
      "22k": 69.07,
      "21k": 65.93,
      "18k": 56.51,
      silver: 0.91,
      changePct: "+0.38%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Quito", region: "Pichincha", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.38%" },
      { city: "Guayaquil", region: "Guayas", p24k: "$75.35", p22k: "$69.07", p18k: "$56.51", trend: "+0.38%" },
      { city: "Cuenca", region: "Azuay", p24k: "$75.40", p22k: "$69.12", p18k: "$56.55", trend: "+0.40%" },
    ],
    metaDescription: "Live gold price in Ecuador today in USD ($). Check 24K pure bullion and 18K filigree jewelry rates in Quito, Guayaquil & Cuenca.",
    marketInfo: {
      exchange: "Banco Central del Ecuador (BCE)",
      taxNotes: "Ecuador uses the US Dollar as official legal tender, simplifying bullion transactions.",
      hallmark: "Sello de Garantía Ecuatoriano 18K (750)",
      overviewText: "Ecuador's gold market operates in US Dollars, with Cuenca renowned for historic gold filigree craftsmanship."
    },
    faqs: [
      {
        question: "What currency is gold priced in Ecuador?",
        answer: "Ecuador utilizes the US Dollar ($) as official currency for all gold pricing and retail trade."
      }
    ]
  },
  NO: {
    code: "NO",
    name: "Norway",
    slug: "norway-gold-price",
    title: "Today Gold Price in Norway (24K, 22K, 18K) - Live NOK (kr) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/norway-gold-price",
    flag: "🇳🇴",
    currencyCode: "NOK",
    currencySymbol: "kr ",
    timeZone: "Europe/Oslo",
    timeZoneLabel: "CET (Oslo)",
    rates: {
      "24k": 825.00,
      "22k": 756.25,
      "21k": 721.88,
      "18k": 618.75,
      silver: 9.95,
      changePct: "+0.32%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Oslo", region: "Oslo", p24k: "kr 825.00", p22k: "kr 756.25", p18k: "kr 618.75", trend: "+0.32%" },
      { city: "Bergen", region: "Vestland", p24k: "kr 825.00", p22k: "kr 756.25", p18k: "kr 618.75", trend: "+0.32%" },
      { city: "Trondheim", region: "Trøndelag", p24k: "kr 825.50", p22k: "kr 756.70", p18k: "kr 619.10", trend: "+0.35%" },
    ],
    metaDescription: "Live gold price in Norway today in Norwegian Krone (NOK, kr). Check 24K investment gold bars and 14K/18K jewelry rates in Oslo & Bergen with Norges Bank benchmarks.",
    marketInfo: {
      exchange: "Norges Bank & Oslo Børs",
      taxNotes: "Investment gold bars and qualifying bullion coins are exempt from Norwegian MVA (VAT).",
      hallmark: "Norsk Edelmetallkontroll (585, 750, 999)",
      overviewText: "Norway features high investment gold demand in Oslo with 0% MVA (VAT) on investment bullion."
    },
    faqs: [
      {
        question: "Is investment gold exempt from MVA (VAT) in Norway?",
        answer: "Yes, investment gold bars and recognized gold coins are exempt from Norwegian 25% MVA."
      }
    ]
  },
  CY: {
    code: "CY",
    name: "Cyprus",
    slug: "cyprus-gold-price",
    title: "Today Gold Price in Cyprus (24K, 22K, 18K) - Live EUR (€) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/cyprus-gold-price",
    flag: "🇨🇾",
    currencyCode: "EUR",
    currencySymbol: "€",
    timeZone: "Asia/Nicosia",
    timeZoneLabel: "EET (Nicosia)",
    rates: {
      "24k": 69.46,
      "22k": 63.67,
      "21k": 60.78,
      "18k": 52.10,
      silver: 0.84,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Nicosia", region: "Nicosia", p24k: "€ 69.46", p22k: "€ 63.67", p18k: "€ 52.10", trend: "+0.35%" },
      { city: "Limassol", region: "Limassol", p24k: "€ 69.46", p22k: "€ 63.67", p18k: "€ 52.10", trend: "+0.35%" },
      { city: "Larnaca", region: "Larnaca", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.37%" },
      { city: "Paphos", region: "Paphos", p24k: "€ 69.50", p22k: "€ 63.71", p18k: "€ 52.13", trend: "+0.37%" },
    ],
    metaDescription: "Live gold price in Cyprus today in EUR (€). Check 24K bullion and 18K jewelry rates in Nicosia, Limassol & Larnaca with Cyprus Assay Office standards.",
    marketInfo: {
      exchange: "Central Bank of Cyprus & Cyprus Stock Exchange",
      taxNotes: "Investment gold bars and qualifying coins are VAT-exempt (0% VAT) under Cyprus VAT law.",
      hallmark: "Cyprus Assay Office Hallmark (750, 916, 999)",
      overviewText: "Cyprus is an active Mediterranean gold trading crossroads with rigorous assay standards provided by the Cyprus Assay Office."
    },
    faqs: [
      {
        question: "Is gold trading VAT-free in Cyprus?",
        answer: "Yes, investment gold is exempt from VAT in Cyprus pursuant to EU investment gold harmonisation rules."
      }
    ]
  },
  NA: {
    code: "NA",
    name: "Namibia",
    slug: "namibia-gold-price",
    title: "Today Gold Price in Namibia (24K, 22K, 18K) - Live NAD (N$) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/namibia-gold-price",
    flag: "🇳🇦",
    currencyCode: "NAD",
    currencySymbol: "N$ ",
    timeZone: "Africa/Windhoek",
    timeZoneLabel: "CAT",
    rates: {
      "24k": 1395.50,
      "22k": 1279.21,
      "21k": 1221.06,
      "18k": 1046.63,
      silver: 16.85,
      changePct: "+0.42%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Windhoek", region: "Khomas", p24k: "N$ 1,395.50", p22k: "N$ 1,279.20", p18k: "N$ 1,046.60", trend: "+0.42%" },
      { city: "Walvis Bay", region: "Erongo", p24k: "N$ 1,395.50", p22k: "N$ 1,279.20", p18k: "N$ 1,046.60", trend: "+0.42%" },
      { city: "Swakopmund", region: "Erongo", p24k: "N$ 1,396.00", p22k: "N$ 1,279.60", p18k: "N$ 1,047.00", trend: "+0.45%" },
    ],
    metaDescription: "Live gold price in Namibia today in Namibian Dollars (NAD, N$). View 24K, 22K & 18K gold rate per gram in Windhoek & Walvis Bay with Bank of Namibia rates.",
    marketInfo: {
      exchange: "Bank of Namibia & Namibian Stock Exchange (NSX)",
      taxNotes: "The Namibian Dollar is pegged 1:1 with the South African Rand.",
      hallmark: "Namibian Standards Institution (NSI)",
      overviewText: "Namibia's gold prices are pegged to the South African Rand / JSE bullion benchmark and traded in Windhoek."
    },
    faqs: [
      {
        question: "Is the Namibian gold rate tied to South Africa?",
        answer: "Yes, because the Namibian Dollar (NAD) is pegged 1:1 to the South African Rand (ZAR), gold prices mirror JSE quotes."
      }
    ]
  },
  CZ: {
    code: "CZ",
    name: "Czechia",
    slug: "czechia-gold-price",
    title: "Today Gold Price in Czechia (24K, 22K, 18K) - Live CZK (Kč) Rates | GoldMonitor",
    canonicalUrl: "https://goldmonitor.org/czechia-gold-price",
    flag: "🇨🇿",
    currencyCode: "CZK",
    currencySymbol: "Kč ",
    timeZone: "Europe/Prague",
    timeZoneLabel: "CET (Prague)",
    rates: {
      "24k": 1780.00,
      "22k": 1631.67,
      "21k": 1557.50,
      "18k": 1335.00,
      silver: 21.60,
      changePct: "+0.35%",
      isUp: true,
    },
    hasCities: true,
    cities: [
      { city: "Prague", region: "Prague", p24k: "Kč 1,780.00", p22k: "Kč 1,631.60", p18k: "Kč 1,335.00", trend: "+0.35%" },
      { city: "Brno", region: "South Moravia", p24k: "Kč 1,780.00", p22k: "Kč 1,631.60", p18k: "Kč 1,335.00", trend: "+0.35%" },
      { city: "Ostrava", region: "Moravia-Silesia", p24k: "Kč 1,782.00", p22k: "Kč 1,633.50", p18k: "Kč 1,336.50", trend: "+0.38%" },
      { city: "Plzeň", region: "Plzeň", p24k: "Kč 1,780.00", p22k: "Kč 1,631.60", p18k: "Kč 1,335.00", trend: "+0.35%" },
    ],
    metaDescription: "Live gold price in Czechia (Czech Republic) today in Czech Koruna (CZK, Kč). View 24K investment gold (investiční zlato) and 14K/18K jewelry rates in Prague with Czech Mint benchmarks.",
    marketInfo: {
      exchange: "Czech National Bank (ČNB) & Prague Stock Exchange (BCPP)",
      taxNotes: "Investment gold bars and legal tender coins are exempt from Czech DPH (0% VAT) under § 92 of the VAT Act.",
      hallmark: "Puncovní Úřad Praha (Czech Assay Office Hallmark 585, 750, 999)",
      overviewText: "Czechia features an active investment gold market centered in Prague, with 0% DPH (VAT) on investment bars and official Czech Mint coins."
    },
    faqs: [
      {
        question: "Is investment gold exempt from DPH (VAT) in Czechia?",
        answer: "Yes, investment gold bars (.995+) and recognized coins are exempt from Czech DPH (0% VAT)."
      }
    ]
  }
};
