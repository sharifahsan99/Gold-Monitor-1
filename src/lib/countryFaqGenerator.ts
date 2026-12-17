export function getDynamicCountryFaqs(
  countryCode: string,
  countryName: string,
  _currencyCode: string,
  symbol: string,
  _timeZone: string,
  rates: Record<string, number>
): { question: string; answer: string }[] {
  const p24k = rates["24k"] || rates["24K"] || 80;
  const p22k = rates["22k"] || rates["22K"] || p24k * (22 / 24);
  const p21k = rates["21k"] || rates["21K"] || p24k * (21 / 24);
  const p18k = rates["18k"] || rates["18K"] || p24k * (18 / 24);
  const p14k = rates["14k"] || rates["14K"] || p24k * (14 / 24);
  const p9k = rates["9k"] || rates["9K"] || p24k * (9 / 24);

  // Helper to format currency string
  const fmt = (num: number, decimals: number = 2) => {
    return num.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  const code = (countryCode || "").toUpperCase();

  // 0. BANGLADESH (BD) - Top Bengali & Bilingual Voice and Text Queries
  if (code === "BD") {
    const p22k_vori = fmt(p22k * 11.6638038, 0);
    const p22k_1g = fmt(p22k, 0);
    const p21k_vori = fmt(p21k * 11.6638038, 0);
    const p18k_vori = fmt(p18k * 11.6638038, 0);
    const p14k_vori = fmt(p14k * 11.6638038, 0);
    const p22k_aana = fmt((p22k * 11.6638038) / 16, 0);

    return [
      {
        question: "সোনার দাম কত আজকে 2026 বাংলাদেশ? (Gold Price in Bangladesh Today - আজকের সোনার দাম)",
        answer: `বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) এর সর্বশেষ নির্ধারিত রেট অনুযায়ী, বাংলাদেশে ২২ ক্যারেট সোনার দাম (22k gold price in bangladesh) প্রতি গ্রাম ৳ ${p22k_1g} এবং প্রতি ভরি ৳ ${p22k_vori}। আজকের সোনার দাম ও লাইভ bajus gold price চার্ট এবং আপডেট প্রতিনিয়ত আন্তর্জাতিক স্পট মার্কেটের সাথে মিল রেখে রিফ্রেশ হয়।`
      },
      {
        question: "22 ক্যারেট স্বর্ণের দাম কত today 2026 বাংলাদেশ? (22 Carat Gold Price in Bangladesh)",
        answer: `আজকের বাজার দর অনুযায়ী ২২ ক্যারেট স্বর্ণের দাম (22 carat gold price in bangladesh) প্রতি গ্রাম ৳ ${p22k_1g}, প্রতি ভরি ৳ ${p22k_vori} এবং প্রতি আনা সোনার দাম প্রায় ৳ ${p22k_aana}। বাজুস অনুমোদিত ৯১৬ ক্যাডমিয়াম হলমার্কযুক্ত ২২ ক্যারেট স্বর্ণ অলংকার তৈরির জন্য সারা দেশে সবচেয়ে জনপ্রিয় ও নির্ভরযোগ্য মান।`
      },
      {
        question: "আজকের স্বর্ণের দাম অনুযায়ী স্বর্ণের দাম ভরি ও আনা কীভাবে হিসাব করা হয়?",
        answer: `বাংলাদেশে প্রচলিত বাজুস নিয়ম অনুসারে: ১ ভরি = ১৬ আনা = ৯৬ রতি = ঠিক ১১.৬৬৪ গ্রাম (11.6638038 grams)। যেকোনো ক্যারেটের আজকের স্বর্ণের দাম প্রতি গ্রামকে ১১.৬৬৪ দিয়ে গুণ করলে আপনি স্বর্ণের দাম ভরি পেয়ে যাবেন এবং ভরিকে ১৬ দিয়ে ভাগ করলে প্রতি আনা সোনার দাম হিসাব করা যায়।`
      },
      {
        question: "আজকে ২১ ক্যারেট, ১৮ ক্যারেট ও সনাতন সোনার দাম কত ভরি?",
        answer: `আজকের বাজুস নির্ধারিত রেট অনুযায়ী বাংলাদেশে ২১ ক্যারেট ক্যাডমিয়াম সোনার ভরি ৳ ${p21k_vori} (প্রতি গ্রাম ৳ ${fmt(p21k, 0)}), ১৮ ক্যারেট সোনার ভরি ৳ ${p18k_vori} (প্রতি গ্রাম ৳ ${fmt(p18k, 0)}) এবং সনাতন পদ্ধতির সোনার ভরি ৳ ${p14k_vori} (প্রতি গ্রাম ৳ ${fmt(p14k, 0)})।`
      },
      {
        question: "বাজুস (BAJUS Gold Price) স্বর্ণের দাম কীভাবে নির্ধারণ করে এবং কেনার সময় ভ্যাট ও মজুরি কত?",
        answer: `বাংলাদেশ জুয়েলার্স অ্যাসোসিয়েশন (BAJUS) আন্তর্জাতিক বুলিয়ন মার্কেট, মার্কিন ডলারের বিপরীতে টাকার রেট এবং স্থানীয় সরবরাহ পর্যালোচনার পর বাজুস গোল্ড প্রাইস (bajus gold price) ঘোষণা করে। গহনা কেনার ক্ষেত্রে সরকার নির্ধারিত ভ্যাট (ভরি প্রতি ২,৫০০ টাকা ফিক্সড) এবং দোকানভেদে প্রতি গ্রামে ৩০০ থেকে ৫০০ টাকা কারিগর মজুরি বা মেকিং চার্জ যোগ হয়।`
      }
    ];
  }

  // 1. INDIA (IN) - Enhanced with 10g, Sovereign, GST & 916 Hallmark Keywords
  if (code === "IN") {
    const p22k_10g = fmt(p22k * 10, 0);
    const p22k_1g = fmt(p22k, 0);
    const p22k_5g = fmt(p22k * 5, 0);
    const p22k_8g = fmt(p22k * 8, 0);
    const p22k_1kg = fmt(p22k * 1000, 0);
    const p24k_10g = fmt(p24k * 10, 0);
    const p24k_1g = fmt(p24k, 0);
    const p24k_5g = fmt(p24k * 5, 0);
    const p24k_1kg = fmt(p24k * 1000, 0);
    const p20k_10g = fmt(p24k * (20 / 24) * 10, 0);
    const p20k_1g = fmt(p24k * (20 / 24), 0);
    const p18k_10g = fmt(p18k * 10, 0);
    const p22k_10g_gst = fmt(p22k * 10 * 1.03, 0);

    return [
      {
        question: "Aaj ka gold ka bhav kya hai? Sona kya rate hai India mein aaj? (Gold Rate in India)",
        answer: `Today's live gold rate in India (aaj ka gold ka bhav / sone ka bhav) for 24ct gold price today is ${symbol}${p24k_10g} per 10 grams (${symbol}${p24k_1g} per 1 gm gold price). The gold price today 22k (BIS 916 Hallmark) is ${symbol}${p22k_10g} per 10 grams and ${symbol}${p22k_1g} per 1 gm. Sona kya rate hai inquiries are updated in real time matching MCX futures and IBJA opening/closing rates.`
      },
      {
        question: "What is today 22K gold rate in India per 10 grams and 1 gm? (Gold Price Today 22K)",
        answer: `Today the gold price today 22k (BIS 916 Hallmarked) in India is ${symbol}${p22k_10g} per 10 grams and ${symbol}${p22k_1g} for 1 gm gold price. With mandatory 3% GST on gold, 10 grams of 22K gold costs approximately ${symbol}${p22k_10g_gst} before jeweler making charges.`
      },
      {
        question: "What is the 1kg gold price in India today? (1 Kilogram 24K Bullion Bar)",
        answer: `Today, the 1kg gold price in India for 24K (999 pure fine bullion bar) is ${symbol}${p24k_1kg}. For 22K jewelry grade gold, the 1kg gold price stands at ${symbol}${p22k_1kg}. 1kg bullion bars are widely traded by institutional investors, banks, and major bullion dealers across Mumbai Zaveri Bazaar and Delhi Karol Bagh.`
      },
      {
        question: "What is the 20 carat gold rate in India today per 1 gm & 10 grams?",
        answer: `The 20 carat gold rate (83.3% purity / 833 fineness) in India today is ${symbol}${p20k_1g} for 1 gm gold price and ${symbol}${p20k_10g} per 10 grams. While 22K and 18K are most common for modern jewelry, 20 carat gold rate is closely followed for traditional temple jewelry and antique ornaments.`
      },
      {
        question: "What is the 5 gram gold price in India today for 22K and 24K?",
        answer: `Today the 5 gram gold price in India is ${symbol}${p22k_5g} for 22K (916 Hallmark) gold, and ${symbol}${p24k_5g} for 24ct gold price today (999 Pure). 5 gram coins and bars are one of the highest-selling denominations for gifting and small monthly savings.`
      },
      {
        question: "What is the GST on gold in India and how is the gold GST rate calculated?",
        answer: `In India, statutory GST on gold is levied at a standardized 3% gold GST rate on the pure metal value. In addition, a 5% GST applies specifically to making charges. The exact retail billing formula is: Final Price = (Weight in grams × 1 gm gold price) + Making Charges + 3% GST on gold + 5% GST on making charges.`
      },
      {
        question: "What is the price of 1 Sovereign (8g Pavan) 22K gold in India today?",
        answer: `Today, 1 Sovereign (8 grams / Pavan) of 22K BIS Hallmarked gold in India is priced at ${symbol}${p22k_8g}. 18K gold rate is ${symbol}${p18k_10g} per 10 grams.`
      }
    ];
  }

  // 2. UNITED STATES (US)
  if (code === "US") {
    const p24k_oz = fmt(p24k * 31.1035, 2);
    const p24k_1g = fmt(p24k, 2);
    const p14k_1g = fmt(p14k, 2);
    const p22k_1g = fmt(p22k, 2);
    const p22k_oz = fmt(p22k * 31.1035, 2);

    return [
      {
        question: "What is the live 24K spot gold price per ounce in the USA today?",
        answer: `Today, the live 24K spot gold price in the United States is $${p24k_oz} per troy ounce ($${p24k_1g}/gram).`
      },
      {
        question: "What is the 14K gold price per gram in the USA today?",
        answer: `Today, 14K gold (58.5% pure)—the most popular gold alloy for American jewelry and rings—is priced at $${p14k_1g} per gram in the United States.`
      },
      {
        question: "What is the 22K gold price per gram in the USA today?",
        answer: `According to live US market updates, the price of 22K gold today is $${p22k_1g} per gram ($${p22k_oz} per troy ounce).`
      },
      {
        question: "How often do US spot gold market prices update?",
        answer: `US spot gold prices fluctuate continuously 24 hours a day during active global trading sessions on COMEX, London Bullion Market Association (LBMA), and real-time dealer feeds.`
      }
    ];
  }

  // 3. UAE (AE) - DUBAI
  if (code === "AE") {
    const p24k_1g = fmt(p24k, 2);
    const p22k_1g = fmt(p22k, 2);
    const p21k_1g = fmt(p21k, 2);
    const p18k_1g = fmt(p18k, 2);
    const p22k_10g = fmt(p22k * 10, 2);
    const p22k_tola = fmt(p22k * 11.6638038, 2);
    const p24k_10g = fmt(p24k * 10, 2);
    const p24k_tola = fmt(p24k * 11.6638038, 2);
    const p24k_oz = fmt(p24k * 31.1034768, 2);

    return [
      {
        question: "What is the gold rate in Dubai today?",
        answer: `Today in Dubai and the UAE, the live gold rate is AED ${p24k_1g} per gram for 24K gold, AED ${p22k_1g} per gram for 22K gold, AED ${p21k_1g} per gram for 21K gold, and AED ${p18k_1g} per gram for 18K gold. Dubai gold prices are quoted in UAE dirhams (AED) and update dynamically in real time matching international bullion spot markets and Dubai Gold & Jewellery Group benchmark announcements.`
      },
      {
        question: "What is the 22K gold rate in Dubai today?",
        answer: `Today, the 22K gold rate in Dubai is AED ${p22k_1g} per gram (AED ${p22k_10g} per 10 grams and AED ${p22k_tola} per tola). 22K gold (91.6% purity / 916 Hallmark) is the standard grade used for crafting jewelry across Dubai's Deira Gold Souk, Meena Bazaar, and retailers across the Emirates.`
      },
      {
        question: "What is the 24K gold price in Dubai?",
        answer: `The 24K gold price in Dubai today is AED ${p24k_1g} per gram, AED ${p24k_10g} per 10 grams, AED ${p24k_tola} per tola, and AED ${p24k_oz} per troy ounce. 24K gold represents 99.9% fine purity, making it the preferred choice for investment bars and mint bullion coins in the UAE.`
      },
      {
        question: "Why Is Dubai Called the City of Gold?",
        answer: `Dubai has long been recognized for its gold trading, jewelry and large retail markets. Dubai’s well-known gold souks and large jewelry industry have made it a major destination for gold buyers and visitors.`
      }
    ];
  }

  // 4. SAUDI ARABIA (SA)
  if (code === "SA") {
    const p21k_1g = fmt(p21k, 2);
    const p24k_1g = fmt(p24k, 2);
    const p22k_1g = fmt(p22k, 2);

    return [
      {
        question: "What is the 21K gold price per gram in Saudi Arabia today?",
        answer: `Today, 21K gold—the most in-demand purity level in Saudi Arabia—is priced at SAR ${p21k_1g} per gram.`
      },
      {
        question: "What is the 24K gold rate per gram in Saudi Arabia today?",
        answer: `According to Saudi bullion market updates, 24K pure gold today costs SAR ${p24k_1g} per gram.`
      },
      {
        question: "What is the 22K gold price per gram in Saudi Arabia today?",
        answer: `Today, the price of 22K gold in Saudi Arabia is SAR ${p22k_1g} per gram.`
      },
      {
        question: "Does Saudi Arabia apply VAT on gold purchases?",
        answer: `Investment gold bars and coins of 99% purity and above are zero-rated for VAT in Saudi Arabia, whereas retail jewelry purchases carry standard 15% VAT.`
      }
    ];
  }

  // 5. PAKISTAN (PK)
  if (code === "PK") {
    const p24k_tola = fmt(p24k * 11.6638, 0);
    const p22k_tola = fmt(p22k * 11.6638, 0);
    const p24k_10g = fmt(p24k * 10, 0);

    return [
      {
        question: "What is the 24K gold price per tola in Pakistan today?",
        answer: `According to All-Pakistan Sarafa Association updates, the price of 24K gold in Pakistan today is PKR ${p24k_tola} per tola.`
      },
      {
        question: "What is the 22K gold price per tola in Pakistan today?",
        answer: `Today, the rate for 22K gold in Pakistan is PKR ${p22k_tola} per tola (PKR ${p24k_10g} per 10 grams for 24K).`
      },
      {
        question: "What is the 24K gold rate per 10 grams in Pakistan today?",
        answer: `Today, 24K gold per 10 grams in Pakistan costs PKR ${p24k_10g}.`
      },
      {
        question: "How are Sarafa market gold rates determined in Pakistan?",
        answer: `Daily gold rates in Pakistan are issued by regional Sarafa Associations based on international spot bullion rates, interbank USD/PKR exchange rates, and local market demand.`
      }
    ];
  }

  // 6. UNITED KINGDOM (GB)
  if (code === "GB") {
    const p24k_oz = fmt(p24k * 31.1035, 2);
    const p24k_1g = fmt(p24k, 2);
    const p22k_1g = fmt(p22k, 2);
    const p9k_1g = fmt(p9k, 2);

    return [
      {
        question: "What is the 24K gold price per troy ounce in the UK today?",
        answer: `Today, the live 24K spot gold price in the United Kingdom is £${p24k_oz} per troy ounce (£${p24k_1g}/gram).`
      },
      {
        question: "What is the 22K gold price per gram in the UK today?",
        answer: `According to UK market updates, 22K gold today is priced at £${p22k_1g} per gram.`
      },
      {
        question: "What is the 9K gold price per gram in the UK today?",
        answer: `Today, 9K gold (37.5% pure)—a traditional British hallmark jewelry standard—is priced at £${p9k_1g} per gram in the UK.`
      },
      {
        question: "Are Royal Mint gold coins exempt from Capital Gains Tax (CGT)?",
        answer: `Yes, official UK legal tender gold bullion coins issued by The Royal Mint (such as Sovereigns and Britannias) are exempt from Capital Gains Tax for UK tax residents.`
      }
    ];
  }

  // 7. CANADA (CA)
  if (code === "CA") {
    const p24k_oz = fmt(p24k * 31.1035, 2);
    const p24k_1g = fmt(p24k, 2);
    const p14k_1g = fmt(p14k, 2);
    const p22k_1g = fmt(p22k, 2);

    return [
      {
        question: "What is the 24K gold price per ounce in Canada today?",
        answer: `Today, 24K pure gold in Canada is priced at CAD $${p24k_oz} per troy ounce (CAD $${p24k_1g}/gram).`
      },
      {
        question: "What is the 14K gold price per gram in Canada today?",
        answer: `Today, 14K gold—widely crafted for Canadian jewelry—is priced at CAD $${p14k_1g} per gram.`
      },
      {
        question: "What is the 22K gold price per gram in Canada today?",
        answer: `According to Canadian bullion market updates, 22K gold today costs CAD $${p22k_1g} per gram.`
      },
      {
        question: "Is investment gold tax-free in Canada?",
        answer: `Yes, pure investment gold bullion bars and coins (99.5%+ purity) are exempt from GST/HST across all Canadian provinces.`
      }
    ];
  }

  // 8. GULF COUNTRIES (KW, QA, OM, BH)
  if (["KW", "QA", "OM", "BH"].includes(code)) {
    const p21k_1g = fmt(p21k, 2);
    const p24k_1g = fmt(p24k, 2);
    const p22k_1g = fmt(p22k, 2);
    const p18k_1g = fmt(p18k, 2);

    return [
      {
        question: `What is the 21K gold price per gram in ${countryName} today?`,
        answer: `Today, 21K gold—the most popular purity in ${countryName}—is priced at ${symbol} ${p21k_1g} per gram.`
      },
      {
        question: `What is the 24K gold price per gram in ${countryName} today?`,
        answer: `According to live market updates, 24K pure gold today in ${countryName} is ${symbol} ${p24k_1g} per gram.`
      },
      {
        question: `What is the 22K gold rate per gram in ${countryName} today?`,
        answer: `Today, the price of 22K gold in ${countryName} is ${symbol} ${p22k_1g} per gram (${symbol} ${fmt(p22k * 10, 2)} per 10 grams).`
      },
      {
        question: `What is the 18K gold price per gram in ${countryName} today?`,
        answer: `Today, 18K gold (75% purity) in ${countryName} is priced at ${symbol} ${p18k_1g} per gram.`
      }
    ];
  }

  // 9. THAILAND (TH)
  if (code === "TH") {
    const p24k_1g = fmt(p24k, 0);
    const pBahtWeight = fmt(p24k * 15.244, 0);
    const p22k_1g = fmt(p22k, 0);

    return [
      {
        question: "What is the gold price per Baht weight in Thailand today?",
        answer: `According to Gold Traders Association updates, 1 Baht weight (15.244 grams) of gold in Thailand today costs THB ฿${pBahtWeight}.`
      },
      {
        question: "What is the 24K gold rate per gram in Thailand today?",
        answer: `Today, 24K pure gold in Thailand is THB ฿${p24k_1g} per gram.`
      },
      {
        question: "What is the 22K gold price per gram in Thailand today?",
        answer: `Today, 22K gold in Thailand is priced at THB ฿${p22k_1g} per gram.`
      },
      {
        question: "What is Thai Gold standard purity?",
        answer: `Traditional Thai Gold ornament bars and jewelry are standard 96.5% purity (equivalent to ~23K), regulated by the Gold Traders Association of Thailand.`
      }
    ];
  }

  // DEFAULT FALLBACK FOR ALL OTHER COUNTRIES
  const p24k_1g = fmt(p24k, 2);
  const p24k_oz = fmt(p24k * 31.1035, 2);
  const p22k_1g = fmt(p22k, 2);
  const p22k_10g = fmt(p22k * 10, 2);
  const p18k_1g = fmt(p18k, 2);

  return [
    {
      question: `What is the 24K gold rate in ${countryName} today?`,
      answer: `According to live market updates, the price of 24K pure gold today in ${countryName} is ${symbol} ${p24k_1g} per gram (${symbol} ${p24k_oz} per troy ounce).`
    },
    {
      question: `What is the 22K gold price per gram in ${countryName} today?`,
      answer: `Today, 22K gold in ${countryName} is priced at ${symbol} ${p22k_1g} per gram (${symbol} ${p22k_10g} per 10 grams).`
    },
    {
      question: `What is the 18K gold price per gram in ${countryName} today?`,
      answer: `Today, 18K gold (75% purity) in ${countryName} is priced at ${symbol} ${p18k_1g} per gram.`
    },
    {
      question: `How are live gold prices calculated in ${countryName}?`,
      answer: `Gold prices in ${countryName} are calculated based on real-time global spot bullion trading, foreign exchange rates against the US Dollar, local import tariffs, taxes, and market demand.`
    }
  ];
}
