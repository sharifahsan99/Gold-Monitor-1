import React from "react";

export interface CountryHighlightsContentProps {
  code: string;
  countryName: string;
  currencyCode: string;
  currencySymbol: string;
  localDateFormatted: string;
  activeRates: {
    "24k": number;
    "22k": number;
    "21k": number;
    "18k": number;
    silver: number;
    changePct: string;
    isUp: boolean;
  };
  spotGoldOunce: number;
  spotGoldOunceChange: number;
  yesterdayOunceRate: number;
  pctNum: number;
  displayPrice: (val: number, decimals?: number) => string;
  marketInfo?: {
    exchange?: string;
    taxNotes?: string;
    hallmark?: string;
    overviewText?: string;
  };
  isExpanded: boolean;
}

export default function CountryHighlightsContent({
  code,
  countryName,
  currencyCode,
  currencySymbol,
  localDateFormatted,
  activeRates,
  spotGoldOunce,
  spotGoldOunceChange,
  yesterdayOunceRate,
  pctNum,
  displayPrice,
  marketInfo,
  isExpanded,
}: CountryHighlightsContentProps) {
  const pCls = !isExpanded ? "mb-1.5" : "";

  // Common calculations
  const price1g24k = activeRates["24k"];
  const price1g22k = activeRates["22k"];
  const price1g21k = activeRates["21k"];
  const price1g18k = activeRates["18k"];
  const price10g24k = price1g24k * 10;
  const price10g22k = price1g22k * 10;
  const price10g21k = price1g21k * 10;
  const price1Tola24k = price1g24k * 11.6638038;
  const price1Tola22k = price1g22k * 11.6638038;
  const price1Tola21k = price1g21k * 11.6638038;
  const price1Kg24k = price1g24k * 1000;
  const spotSilverOunce = activeRates.silver * 31.1034768;

  const trendWord = activeRates.isUp ? "strengthened" : "softened";
  const directionWord = activeRates.isUp ? "up" : "down";

  // 1. SAUDI ARABIA (SA)
  if (code === "SA") {
    return (
      <>
        <p className={pCls}>
          The authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in saudi arabia today</strong>, {localDateFormatted}, has {trendWord} across major bullion hubs in Riyadh, Jeddah, Dammam, and Makkah. The benchmark 24K pure bullion ounce is currently trading at {displayPrice(spotGoldOunce, 2)}, {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) compared to yesterday’s close of {displayPrice(yesterdayOunceRate, 2)}. Investors tracking the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in saudi arabia</strong> will find 1 gram at {displayPrice(price1g24k, 2)}, 10 grams at {displayPrice(price10g24k, 2)}, and a standard 10 tola TT bar benchmark at {displayPrice(price1Tola24k * 10, 2)}.
        </p>
        <p className={pCls}>
          In the Saudi retail and bridal markets, 21 Karat gold remains the undisputed jewel of choice. The widely monitored <strong className="font-semibold text-slate-800 dark:text-zinc-200">21k gold rate in saudi arabia</strong> stands at {displayPrice(price1g21k, 2)} per gram ({displayPrice(price10g21k, 2)} for 10 grams and {displayPrice(price1Tola21k, 2)} per tola). For premium export-grade craftsmanship, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k gold rate in saudi arabia</strong> is {displayPrice(price1g22k, 2)} per gram, while stylish 18K Italian-cut jewelry trades at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Whether browsing the bustling Batha Gold Market in Riyadh, historic Al-Balad souqs in Jeddah, or premier jeweler showrooms such as L’azurde, Malabar Gold, and Joyalukkas, buyers enjoy exceptional hallmark integrity. Retail purchases of finished jewelry in the Kingdom are subject to the standard 15% Value Added Tax (VAT) on fabrication and metal value, whereas qualifying pure investment bullion bars (99% pure or higher) are treated with specific tax incentives.
        </p>
        <p>
          Spot silver has also registered active trading, with 1 ounce priced at {displayPrice(spotSilverOunce, 2)} ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for real-time updates on <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> across the Kingdom of Saudi Arabia.
        </p>
      </>
    );
  }

  // 2. UNITED KINGDOM (GB)
  if (code === "GB") {
    const price9k = price1g24k * (9 / 24);
    const sovereignCoinPrice = price1g22k * 7.988; // 22K Sovereign coin (7.988g gross)
    return (
      <>
        <p className={pCls}>
          The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in uk today</strong>, {localDateFormatted}, is quoted at {displayPrice(spotGoldOunce, 2)} per troy ounce in British Pounds (GBP), moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) alongside the London Bullion Market Association (LBMA) morning benchmarks. For private investors tracking the spot <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in uk today per gram</strong>, pure 24K fine bullion stands at {displayPrice(price1g24k, 2)}, with 10 grams priced at {displayPrice(price10g24k, 2)} and 1 kilogram investment bars at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          Across the British jewellery trade—from London’s historic Hatton Garden to Birmingham’s world-renowned Jewellery Quarter—hallmark standards reflect distinctive buying habits. The <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k gold price uk</strong> favored by the South Asian diaspora and high-karat collectors is currently {displayPrice(price1g22k, 2)} per gram ({displayPrice(price10g22k, 2)} for 10g). Contemporary British luxury jewellery commonly features 18K gold at {displayPrice(price1g18k, 2)} per gram, alongside heritage 9K gold (37.5% purity) at {displayPrice(price9k, 2)} per gram.
        </p>
        <p className={pCls}>
          One of the greatest advantages for precious metal investors in Great Britain is the tax environment: under HM Revenue &amp; Customs regulations, all investment-grade gold bars (99.5%+ purity) are 100% exempt from VAT (0% VAT). Furthermore, official Royal Mint legal tender coins such as the Gold Sovereign (currently valued around {displayPrice(sovereignCoinPrice, 2)}) and Gold Britannia enjoy complete Capital Gains Tax (CGT) exemption for UK tax residents.
        </p>
        <p>
          White metal bullion has maintained steady volume, with spot silver trading at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for continuous live LBMA tracking and dependable <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> across England, Scotland, Wales, and Northern Ireland.
        </p>
      </>
    );
  }

  // 3. CANADA (CA)
  if (code === "CA") {
    const price14k = price1g24k * (14 / 24);
    const price10k = price1g24k * (10 / 24);
    return (
      <>
        <p className={pCls}>
          The benchmark <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in canada today</strong>, {localDateFormatted}, stands at {displayPrice(spotGoldOunce, 2)} per troy ounce in Canadian Dollars (CAD), {activeRates.isUp ? "up" : "down"} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) compared to the previous trading session. For bullion enthusiasts tracking the <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price per gram canada</strong>, 24K four-nines fine gold is currently {displayPrice(price1g24k, 2)} per gram, while 100-gram minted bars trade at {displayPrice(price1g24k * 100, 2)} and 1-kilogram institutional bars stand at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          In Canadian retail jewellery stores from Toronto and Montreal to Vancouver and Calgary, karat preferences vary broadly by community. The popular <strong className="font-semibold text-slate-800 dark:text-zinc-200">14k gold price per gram</strong> is {displayPrice(price14k, 2)}, representing the durable workhorse standard for engagement rings and wedding bands. Fine luxury pieces feature 18K gold at {displayPrice(price1g18k, 2)} per gram, whereas budget-friendly 10K gold trades at {displayPrice(price10k, 2)} per gram, and traditional 22K cultural jewellery stands at {displayPrice(price1g22k, 2)} per gram.
        </p>
        <p className={pCls}>
          Canada boasts one of the world’s most respected minting authorities, the Royal Canadian Mint (RCM) in Ottawa, celebrated for its 99.99% pure Gold Maple Leaf bullion coins. Under Canada Revenue Agency (CRA) tax regulations, investment-grade precious metals bars and coins with a purity of 99.5% or higher are classified as financial instruments and zero-rated, meaning investors pay no GST or HST on qualifying bullion purchases.
        </p>
        <p>
          Physical spot silver is also trading actively at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Save this resource to your favorites for uninterrupted real-time monitoring of <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> across Canada.
        </p>
      </>
    );
  }

  // 4. AUSTRALIA (AU)
  if (code === "AU") {
    const price9k = price1g24k * (9 / 24);
    return (
      <>
        <p className={pCls}>
          The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in australia today</strong>, {localDateFormatted}, is trading at {displayPrice(spotGoldOunce, 2)} per troy ounce in Australian Dollars (AUD), moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) against currency and commodities desk movements. When evaluating the live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in australia today per gram</strong>, pure 24K gold stands at {displayPrice(price1g24k, 2)}, with 10 grams priced at {displayPrice(price10g24k, 2)} and 1-kilogram cast bullion bars at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          As the home of the world-famous Perth Mint in Western Australia, the country holds a premier position in global precious metals refining. Bullion investors actively seek out the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price australia</strong> benchmark for Australian Kangaroo, Lunar, and Koala coins. In retail jewellery stores across Sydney, Melbourne, Brisbane, and Perth, 18K gold is quoted at {displayPrice(price1g18k, 2)} per gram, 9K gold (the traditional Australian high-street hallmark) trades at {displayPrice(price9k, 2)} per gram, and 22K Asian bridal ornaments stand at {displayPrice(price1g22k, 2)} per gram.
        </p>
        <p className={pCls}>
          Australian tax laws provide substantial benefits for bullion accumulators: under Australian Taxation Office (ATO) rulings, precious metals with an investment purity of 99.5% or greater are classified as GST-free, sparing investors from the standard 10% Goods and Services Tax on qualifying bars and legal tender coins.
        </p>
        <p>
          Spot silver trading alongside gold stands at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for accurate, continuous spot pricing and technical performance metrics for gold in Australia.
        </p>
      </>
    );
  }

  // 5. SINGAPORE (SG)
  if (code === "SG") {
    return (
      <>
        <p className={pCls}>
          The spot <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in singapore today</strong>, {localDateFormatted}, has {trendWord} to trade at {displayPrice(spotGoldOunce, 2)} per ounce in Singapore Dollars (SGD), {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) from yesterday’s close of {displayPrice(yesterdayOunceRate, 2)}. For local buyers monitoring the <strong className="font-semibold text-slate-800 dark:text-zinc-200">today gold rate in singapore</strong>, 1 gram of 24K (999 pure gold) is quoted at {displayPrice(price1g24k, 2)}, with 10 grams at {displayPrice(price10g24k, 2)} and 1 tael (approx. 37.8g) at {displayPrice(price1g24k * 37.799, 2)}.
        </p>
        <p className={pCls}>
          In Singapore’s vibrant gold retail districts—including Serangoon Road’s renowned Little India jewelry quarter and Chinatown’s heritage goldsmiths—the <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k 916 gold price singapore</strong> is the primary benchmark for bridal bangles, chains, and rings, currently trading at {displayPrice(price1g22k, 2)} per gram. Pure <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k 999 gold price singapore</strong> ornaments and wafers stand at {displayPrice(price1g24k, 2)}, while 18K (750) contemporary designs trade at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Singapore is internationally renowned as Asia’s most secure bullion storage hub, supported by the Singapore Bullion Market Association (SBMA) and state-of-the-art facilities like Le Freeport at Changi. Crucially, qualifying Investment Precious Metals (IPM) are 100% exempt from Singapore’s 9% Goods and Services Tax (GST), ensuring zero tax drag when buying or selling institutional-grade bullion.
        </p>
        <p>
          Fine silver spot has also registered robust turnover at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Check this page daily for authoritative, live rates on <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in the Lion City.
        </p>
      </>
    );
  }

  // 6. MALAYSIA (MY)
  if (code === "MY") {
    const priceMayam = price1g22k * 3.37; // 1 Mayam ~ 3.37g
    return (
      <>
        <p className={pCls}>
          The authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in malaysia today</strong> (harga emas hari ini malaysia), {localDateFormatted}, is quoted at {displayPrice(spotGoldOunce, 2)} per troy ounce in Malaysian Ringgit (MYR), moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) compared to the previous trading session. For investors evaluating the live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price per gram</strong>, 24K Emas 999 stands at {displayPrice(price1g24k, 2)}, with 10 grams trading at {displayPrice(price10g24k, 2)} and a 1-kilogram investment bullion bar at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          Throughout Malaysia’s premier jewellery chains—such as Poh Kong, Habib Jewels, Tomei, and Wah Chan—as well as the vibrant gold hubs of Jalan Masjid India and Lebuh Ampang in Kuala Lumpur, Emas 916 remains the national favorite. The widely checked <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k 916 gold price malaysia</strong> (harga emas 916 hari ini) stands at {displayPrice(price1g22k, 2)} per gram ({displayPrice(price10g22k, 2)} per 10 grams, or approximately {displayPrice(priceMayam, 2)} per mayam). Meanwhile, 18K Emas 750 trades at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Federation of Goldsmiths and Jewellers Associations of Malaysia (FGJAM) standards ensure rigorous assaying and hallmarking transparency across the country. Actual retail counter quotes will include jeweler craftsmanship fees (upah tukang) and dealer spreads. Malaysian investors also frequently purchase Shariah-compliant Islamic gold dinars and minted wafers as a dependable store of long-term value.
        </p>
        <p>
          Physical silver trading alongside gold is currently priced at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for continuous, live tracking of <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Malaysia.
        </p>
      </>
    );
  }

  // 7. PAKISTAN (PK)
  if (code === "PK") {
    return (
      <>
        <p className={pCls}>
          The authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in pakistan today</strong> (sonay ka rate), {localDateFormatted}, has {trendWord} in line with international bullion market fluctuations and interbank USD to PKR exchange movements. Pure 24K Tezab gold stands at {displayPrice(price1Tola24k, 2)} per tola (11.664 grams) and {displayPrice(price10g24k, 2)} per 10 grams, with the 1-troy-ounce international benchmark trading at {displayPrice(spotGoldOunce, 2)}, {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) from yesterday’s rate of {displayPrice(yesterdayOunceRate, 2)}.
        </p>
        <p className={pCls}>
          For wedding jewellery and bridal shopping across Karachi Sarafa Bazaar, Lahore Anarkali and Suha Bazaar, Rawalpindi, and Peshawar, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k gold rate in pakistan</strong> is the standard calculation. Today, 22K gold is priced at {displayPrice(price1Tola22k, 2)} per tola, {displayPrice(price10g22k, 2)} per 10 grams, and {displayPrice(price1g22k, 2)} per gram. Furthermore, 21K gold stands at {displayPrice(price1Tola21k, 2)} per tola, and 18K jewellery trades at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Rates are aligned with daily bulletins compiled by the All Pakistan Sarafa Gems and Jewellers Association (APSGJA). When purchasing finished bridal sets or ornaments from registered goldsmiths, retail buyers should also account for making charges (karigari / mazdoori) per tola, which typically ranges depending on design intricacy.
        </p>
        <p>
          Chandi (silver) rate in Pakistan is quoted at {displayPrice(spotSilverOunce, 2)} per troy ounce ({displayPrice(activeRates.silver, 2)} per gram). Visit this page regularly for reliable, updated figures on the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in pakistan</strong> and 22K sarafa rates.
        </p>
      </>
    );
  }

  // 8. QATAR (QA)
  if (code === "QA") {
    return (
      <>
        <p className={pCls}>
          The official <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in qatar today</strong>, {localDateFormatted}, is quoted at {displayPrice(spotGoldOunce, 2)} per ounce in Qatari Riyals (QAR), registering a movement of {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) against yesterday’s closing level. Bullion investors tracking the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in qatar</strong> will find 1 gram trading at {displayPrice(price1g24k, 2)}, 10 grams at {displayPrice(price10g24k, 2)}, 1 tola at {displayPrice(price1Tola24k, 2)}, and 1 kilogram at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          In the historic Gold Souq located just off Souq Waqif and Grand Hamad Street in Doha, 21 Karat gold remains the prime favourite for traditional Arabian bridal ornaments. The benchmark <strong className="font-semibold text-slate-800 dark:text-zinc-200">21k gold price in qatar</strong> is currently {displayPrice(price1g21k, 2)} per gram ({displayPrice(price10g21k, 2)} for 10 grams and {displayPrice(price1Tola21k, 2)} per tola). Meanwhile, 22K jewellery stands at {displayPrice(price1g22k, 2)} per gram, and 18K modern European designs trade at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Qatar boasts an exceptionally attractive retail bullion market characterized by zero value-added tax (0% VAT), guaranteeing competitive prices without tax surcharge. Every gold item offered in registered jewelry stores is certified and monitored under Qatar Ministry of Commerce and Industry hallmarking guidelines.
        </p>
        <p>
          Fine spot silver in Qatar trades at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Save this page for live, daily updates on <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Qatar.
        </p>
      </>
    );
  }

  // 9. KUWAIT (KW)
  if (code === "KW") {
    return (
      <>
        <p className={pCls}>
          The authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in kuwait today</strong>, {localDateFormatted}, stands at {displayPrice(spotGoldOunce, 2)} per troy ounce in Kuwaiti Dinars (KWD), moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) compared to yesterday’s benchmark rate. For bullion accumulators checking the live <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in kuwait</strong>, 1 gram of 99.9% fine gold is priced at {displayPrice(price1g24k, 2)}, with 10 grams at {displayPrice(price10g24k, 2)} and 1 tola at {displayPrice(price1Tola24k, 2)}.
        </p>
        <p className={pCls}>
          Across Kuwait’s bustling jewellery markets—including the historic Souk Al-Mubarakiya in Kuwait City, Hawally, and Salmiya—21 Karat gold holds prime distinction for bridal trousseaus and classic Arabian ornaments. The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">21k gold price in kuwait</strong> stands at {displayPrice(price1g21k, 2)} per gram ({displayPrice(price10g21k, 2)} per 10 grams). Expatriate shoppers favoring 22K jewellery can buy at {displayPrice(price1g22k, 2)} per gram, while 18K luxury gold trades at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          All gold pieces sold in the State of Kuwait are stringently inspected and hallmarked by the Ministry of Commerce &amp; Industry (MOCI) Precious Metals Assay Department. With zero VAT (0% sales tax) on gold metal, Kuwait remains one of the world’s most cost-effective centers for bullion acquisition.
        </p>
        <p>
          Spot silver is priced at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this portal for ongoing, official updates on <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Kuwait.
        </p>
      </>
    );
  }

  // 10. OMAN (OM)
  if (code === "OM") {
    return (
      <>
        <p className={pCls}>
          The official <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in oman today</strong>, {localDateFormatted}, is quoted at {displayPrice(spotGoldOunce, 2)} per ounce in Omani Rials (OMR), shifting {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) alongside international precious metals indices. Bullion buyers evaluating the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in oman</strong> will find 1 gram at {displayPrice(price1g24k, 2)}, 10 grams at {displayPrice(price10g24k, 2)}, 1 tola at {displayPrice(price1Tola24k, 2)}, and 1 kilogram at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          Across the Sultanate’s traditional markets—such as the historic Muttrah Souq in Muscat, Ruwi High Street, and Salalah gold souqs—21 Karat gold is the cherished choice for traditional Omani wedding bangles and necklaces. The popular <strong className="font-semibold text-slate-800 dark:text-zinc-200">21k gold price in oman</strong> stands at {displayPrice(price1g21k, 2)} per gram ({displayPrice(price10g21k, 2)} for 10 grams). Meanwhile, 22K jewellery trades at {displayPrice(price1g22k, 2)} per gram, and 18K gold is available at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Retail jewellery purchases in Oman are subject to a modest 5% Value Added Tax (VAT), regulated under Ministry of Commerce, Industry and Investment Promotion (MOCIIP) standards to ensure consumer protection and hallmark authenticity.
        </p>
        <p>
          Fine spot silver in Oman trades at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Keep this page saved for up-to-the-minute tracking of <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> across the Sultanate of Oman.
        </p>
      </>
    );
  }

  // 11. BAHRAIN (BH)
  if (code === "BH") {
    return (
      <>
        <p className={pCls}>
          The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in bahrain today</strong>, {localDateFormatted}, is trading at {displayPrice(spotGoldOunce, 2)} per troy ounce in Bahraini Dinars (BHD), having moved {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) from yesterday’s benchmark rate. For bullion investors checking the live <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in bahrain</strong>, 1 gram of 99.9% fine gold stands at {displayPrice(price1g24k, 2)}, with 10 grams at {displayPrice(price10g24k, 2)} and 1 tola at {displayPrice(price1Tola24k, 2)}.
        </p>
        <p className={pCls}>
          In the historic Manama Gold Souq near Bab Al Bahrain and Gold City, local artisans are celebrated for crafting high-karat Arabian jewellery. The widely tracked <strong className="font-semibold text-slate-800 dark:text-zinc-200">21k gold price in bahrain</strong> is currently {displayPrice(price1g21k, 2)} per gram ({displayPrice(price10g21k, 2)} for 10g). For South Asian expatriates, 22K gold is quoted at {displayPrice(price1g22k, 2)} per gram, while 18K contemporary jewellery trades at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          All gold pieces sold in the Kingdom of Bahrain undergo rigorous assay testing and hallmarking through the Ministry of Industry and Commerce Directorate of Precious Metals &amp; Gemstones. Retail jewellery is subject to 10% VAT, while investment bullion bars of high purity are treated with specific exemptions.
        </p>
        <p>
          Silver bullion in Bahrain is priced at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Check back frequently for verified, real-time <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Bahrain.
        </p>
      </>
    );
  }

  // 12. JAPAN (JP)
  if (code === "JP") {
    return (
      <>
        <p className={pCls}>
          The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in japan today</strong> (kin kakaku), {localDateFormatted}, is trading at {displayPrice(spotGoldOunce, 2)} per troy ounce in Japanese Yen (JPY), moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) in accordance with Tokyo Commodity Exchange (TOCOM) and international spot trends. For bullion accumulators monitoring the <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in japan</strong>, 1 gram of K24 fine gold is {displayPrice(price1g24k, 2)}, with 100-gram minted bars at {displayPrice(price1g24k * 100, 2)} and 1-kilogram institutional bars at {displayPrice(price1Kg24k, 2)}.
        </p>
        <p className={pCls}>
          In Japan’s domestic jewellery industry—led by Tanaka Kikinzoku and Ginza jewelers—K18 (18 Karat gold) is the dominant national standard for rings, necklaces, and luxury watches. The live <strong className="font-semibold text-slate-800 dark:text-zinc-200">18k gold price in japan</strong> stands at {displayPrice(price1g18k, 2)} per gram ({displayPrice(price10g24k * (18 / 24), 2)} per 10 grams), while traditional 22K gold trades at {displayPrice(price1g22k, 2)} per gram.
        </p>
        <p className={pCls}>
          Domestic purchases of physical gold in Japan are subject to the standard 10% Japanese Consumption Tax (JCT). However, eligible foreign tourists visiting Japan can take advantage of tax-free shopping exemptions at authorized department stores and duty-free jewelers across Tokyo, Osaka, and Kyoto.
        </p>
        <p>
          Spot silver trading alongside gold stands at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for continuous, live tracking of <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Japan.
        </p>
      </>
    );
  }

  // 13. TURKEY (TR)
  if (code === "TR") {
    const ceyrekPrice = price1g22k * 1.754; // Ceyrek Altin = 1.754g of 22K
    const cumhuriyetPrice = price1g22k * 7.216; // Cumhuriyet Altini = 7.216g of 22K
    return (
      <>
        <p className={pCls}>
          The authoritative <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in turkey today</strong> (altın fiyatları bugün), {localDateFormatted}, has {trendWord} to trade at {displayPrice(spotGoldOunce, 2)} per ounce in Turkish Lira (TRY), moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) compared to yesterday’s benchmark rate. For retail buyers checking the live <strong className="font-semibold text-slate-800 dark:text-zinc-200">gram altın fiyatı</strong> (24K gold price per gram), pure gold stands at {displayPrice(price1g24k, 2)}, with 10 grams at {displayPrice(price10g24k, 2)}.
        </p>
        <p className={pCls}>
          In Istanbul’s historic Grand Bazaar (Kapalıçarşı) and across Borsa Istanbul (BIST) bullion desks, physical gold coins remain Turkey’s traditional savings anchor. The widely purchased Çeyrek Altın (quarter gold coin) is currently trading at approximately {displayPrice(ceyrekPrice, 2)}, while the prestigious Cumhuriyet Altını is priced around {displayPrice(cumhuriyetPrice, 2)}. For bridal jewellery, the <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k gold price in turkey</strong> (22 ayar altın) stands at {displayPrice(price1g22k, 2)} per gram, with 18K gold at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Gold holds an indispensable cultural and economic role in Turkish households as a premier hedge against inflation and currency depreciation. State Mint (Darphane) coins provide guaranteed purity and liquidity throughout the country.
        </p>
        <p>
          Spot silver in Turkey is trading at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Save this resource for real-time tracking of <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Turkey.
        </p>
      </>
    );
  }

  // 14. THAILAND (TH)
  if (code === "TH") {
    const bahtGoldPrice = price1g24k * 0.965 * 15.244; // 1 Baht weight = 15.244g of 96.5% gold
    return (
      <>
        <p className={pCls}>
          The official <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price in thailand today</strong> (ราคาทองวันนี้), {localDateFormatted}, is quoted at {displayPrice(spotGoldOunce, 2)} per ounce in Thai Baht (THB), {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) from yesterday’s level. In Bangkok’s world-renowned Yaowarat Chinatown gold quarter, trading follows the Gold Traders Association (GTA) official announcements.
        </p>
        <p className={pCls}>
          Thailand features a unique domestic bullion purity standard of 96.5% gold (equivalent to 23.16 karats). The benchmark 1 Baht weight of 96.5% gold (weighing 15.244 grams for bullion bars) is currently trading around {displayPrice(bahtGoldPrice, 2)}. Meanwhile, pure <strong className="font-semibold text-slate-800 dark:text-zinc-200">24k gold price in thailand</strong> is {displayPrice(price1g24k, 2)} per gram, 22K stands at {displayPrice(price1g22k, 2)} per gram, and 18K jewellery trades at {displayPrice(price1g18k, 2)} per gram.
        </p>
        <p className={pCls}>
          Leading Yaowarat goldsmiths such as Hua Seng Heng and Chin Hua Heng provide high liquidity with minimal buy-back spreads on 96.5% gold ornaments and bars.
        </p>
        <p>
          Fine spot silver in Thailand trades at {displayPrice(spotSilverOunce, 2)} per ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for daily, authentic updates on <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in Thailand.
        </p>
      </>
    );
  }

  // 15. GENERAL / CONTEXTUAL FALLBACK FOR ANY OTHER COUNTRY (Comprehensive, Natural, Human Tone & SEO-Optimized)
  return (
    <>
      <p className={pCls}>
        The spot <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold rate in {countryName} today</strong>, {localDateFormatted}, has {trendWord} to trade at {displayPrice(spotGoldOunce, 2)} per troy ounce in {currencyCode}, moving {directionWord} by {displayPrice(spotGoldOunceChange, 2)} ({pctNum.toFixed(2)}%) compared to yesterday’s benchmark rate of {displayPrice(yesterdayOunceRate, 2)}. For private investors and bullion buyers monitoring the spot <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold price per gram</strong>, pure 24K fine bullion stands at {displayPrice(price1g24k, 2)}, with 10 grams priced at {displayPrice(price10g24k, 2)}, 1 tola at {displayPrice(price1Tola24k, 2)}, and a 1-kilogram investment bar at {displayPrice(price1Kg24k, 2)}.
      </p>
      <p className={pCls}>
        In the retail and bridal jewelry sector across {countryName}, karat demand reflects both international standards and regional cultural preferences. The widely monitored <strong className="font-semibold text-slate-800 dark:text-zinc-200">22k gold rate in {countryName}</strong> stands at {displayPrice(price1g22k, 2)} per gram ({displayPrice(price10g22k, 2)} for 10 grams). In addition, 21 Karat gold is priced at {displayPrice(price1g21k, 2)} per gram, popular 18K fine jewelry stands at {displayPrice(price1g18k, 2)} per gram, and 14K durable everyday jewelry is quoted at {displayPrice(price1g24k * (14 / 24), 2)} per gram.
      </p>
      <p className={pCls}>
        Live bullion trading in {countryName} closely mirrors global macroeconomic indicators, central bank monetary policy, US Dollar movements, and regional precious metal supply. {marketInfo?.exchange ? `Domestic quotes align closely with benchmarks from the ${marketInfo.exchange}.` : `Local gold trading aligns seamlessly with international spot exchanges.`} {marketInfo?.taxNotes ? marketInfo.taxNotes : `When purchasing retail gold jewelry, buyers should factor in local jeweler craftsmanship charges and applicable value-added taxes.`} {marketInfo?.hallmark ? `Ensure your items carry the official ${marketInfo.hallmark} for certified purity assurance.` : `Always verify official hallmark stamps (such as 999 for 24K, 916 for 22K, 875 for 21K, and 750 for 18K) when buying.`}
      </p>
      <p>
        Physical white metal trading also maintains steady momentum, with spot silver quoted at {displayPrice(spotSilverOunce, 2)} per troy ounce ({displayPrice(activeRates.silver, 2)} per gram). Bookmark this page for continuous, verified real-time updates on <strong className="font-semibold text-slate-800 dark:text-zinc-200">gold and silver prices today</strong> in {countryName}.
      </p>
    </>
  );
}
