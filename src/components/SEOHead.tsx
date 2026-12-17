import React, { useEffect } from "react";
import { getSEOMetadata, SEOProps } from "../services/seoManager";
import { getStoredGlobalCountryRates } from "../lib/goldPriceSync";

export default function SEOHead(props: SEOProps) {
  useEffect(() => {
    const liveRatesMap = getStoredGlobalCountryRates();
    const seo = getSEOMetadata({ ...props, liveRatesMap });

    // 1. Title
    document.title = seo.title;

    // Helper function to set or create a meta tag
    const setMetaTag = (selector: string, attrName: string, attrVal: string, content: string) => {
      let element = document.querySelector(selector) as HTMLMetaElement;
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attrName, attrVal);
        document.head.appendChild(element);
      }
      element.setAttribute("content", content);
    };

    // Helper function to set or create a link tag
    const setLinkTag = (rel: string, href: string) => {
      let element = document.querySelector(`link[rel='${rel}']`) as HTMLLinkElement;
      if (!element) {
        element = document.createElement("link");
        element.setAttribute("rel", rel);
        document.head.appendChild(element);
      }
      element.setAttribute("href", href);
    };

    // 2. Meta Description & Keywords
    setMetaTag("meta[name='description']", "name", "description", seo.description);
    if (seo.keywords) {
      setMetaTag("meta[name='keywords']", "name", "keywords", seo.keywords);
      setMetaTag("meta[name='news_keywords']", "name", "news_keywords", seo.keywords);
    }

    // 3. Robots Tag (NoIndex for admin, Index/Follow for public)
    const robotsContent = seo.isNoIndex
      ? "noindex, nofollow"
      : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
    setMetaTag("meta[name='robots']", "name", "robots", robotsContent);

    // 4. Canonical Tag (omit on noindex / 404 / missing-article pages to avoid conflicting signals)
    if (seo.isNoIndex) {
      document.querySelectorAll("link[rel='canonical']").forEach((el) => el.remove());
    } else {
      setLinkTag("canonical", seo.canonicalUrl);
    }

    // 4.1 Hreflang Multi-Country Alternate Links (only on homepage and country price pages, never on news/utility/404 pages)
    const hreflangMap: Array<{ lang: string; href: string }> = [
      { lang: "x-default", href: "https://goldmonitor.org/" },
      { lang: "bn-BD", href: "https://goldmonitor.org/bangladesh-gold-price" },
      { lang: "en-IN", href: "https://goldmonitor.org/india-gold-price" },
      { lang: "hi-IN", href: "https://goldmonitor.org/india-gold-price" },
      { lang: "en-US", href: "https://goldmonitor.org/us-gold-price" },
      { lang: "ar-AE", href: "https://goldmonitor.org/uae-gold-price" },
      { lang: "en-AE", href: "https://goldmonitor.org/uae-gold-price" },
      { lang: "ar-SA", href: "https://goldmonitor.org/saudi-arabia-gold-price" },
      { lang: "en-SA", href: "https://goldmonitor.org/saudi-arabia-gold-price" },
      { lang: "en-GB", href: "https://goldmonitor.org/united-kingdom-gold-price" },
      { lang: "en-CA", href: "https://goldmonitor.org/canada-gold-price" },
      { lang: "en-AU", href: "https://goldmonitor.org/australia-gold-price" },
      { lang: "en-SG", href: "https://goldmonitor.org/singapore-gold-price" },
      { lang: "en-MY", href: "https://goldmonitor.org/malaysia-gold-price" },
      { lang: "ur-PK", href: "https://goldmonitor.org/pakistan-gold-price" },
      { lang: "ar-QA", href: "https://goldmonitor.org/qatar-gold-price" },
      { lang: "ar-KW", href: "https://goldmonitor.org/kuwait-gold-price" },
      { lang: "ar-OM", href: "https://goldmonitor.org/oman-gold-price" },
      { lang: "ar-BH", href: "https://goldmonitor.org/bahrain-gold-price" },
      { lang: "ja-JP", href: "https://goldmonitor.org/japan-gold-price" },
      { lang: "tr-TR", href: "https://goldmonitor.org/turkey-gold-price" },
      { lang: "th-TH", href: "https://goldmonitor.org/thailand-gold-price" },
      { lang: "sk-SK", href: "https://goldmonitor.org/slovakia-gold-price" },
      { lang: "da-DK", href: "https://goldmonitor.org/denmark-gold-price" },
    ];

    const isGeoPriceRoute =
      !seo.isNoIndex &&
      (props.screenId === "prices" || Boolean(props.countryCode) || Boolean(seo.geoRegion));

    // Clean existing hreflangs and add only for global/country gold rate pages
    document.querySelectorAll("link[data-seo='hreflang']").forEach((el) => el.remove());
    if (isGeoPriceRoute) {
      hreflangMap.forEach(({ lang, href }) => {
        const link = document.createElement("link");
        link.setAttribute("rel", "alternate");
        link.setAttribute("hreflang", lang);
        link.setAttribute("href", href);
        link.setAttribute("data-seo", "hreflang");
        document.head.appendChild(link);
      });
    }

    // 4.2 Country Geo Meta Tags for Search Engines
    const effectiveGeoRegion = seo.geoRegion || props.countryCode;
    const effectiveGeoPlace = seo.geoPlacename || props.countryName;
    if (effectiveGeoRegion) {
      setMetaTag("meta[name='geo.region']", "name", "geo.region", effectiveGeoRegion);
      if (effectiveGeoPlace) {
        setMetaTag("meta[name='geo.placename']", "name", "geo.placename", effectiveGeoPlace);
      }
      if (seo.geoPosition) {
        setMetaTag("meta[name='geo.position']", "name", "geo.position", seo.geoPosition);
        setMetaTag("meta[name='ICBM']", "name", "ICBM", seo.geoPosition.replace(";", ", "));
      }
    }

    // 5. OpenGraph Tags
    setMetaTag("meta[property='og:title']", "property", "og:title", seo.title);
    setMetaTag("meta[property='og:description']", "property", "og:description", seo.description);
    setMetaTag("meta[property='og:url']", "property", "og:url", seo.canonicalUrl);
    setMetaTag("meta[property='og:type']", "property", "og:type", seo.pageType);
    setMetaTag("meta[property='og:image']", "property", "og:image", seo.imageUrl);
    setMetaTag("meta[property='og:site_name']", "property", "og:site_name", "GoldMonitor");
    setMetaTag("meta[property='og:updated_time']", "property", "og:updated_time", new Date().toISOString());

    // 6. Twitter Card Tags
    setMetaTag("meta[name='twitter:card']", "name", "twitter:card", "summary_large_image");
    setMetaTag("meta[name='twitter:title']", "name", "twitter:title", seo.title);
    setMetaTag("meta[name='twitter:description']", "name", "twitter:description", seo.description);
    setMetaTag("meta[name='twitter:image']", "name", "twitter:image", seo.imageUrl);

    // 7. Inject JSON-LD Schemas cleanly
    // Remove existing dynamic JSON-LD scripts
    const existingLdScripts = document.querySelectorAll("script[data-seo='jsonld']");
    existingLdScripts.forEach((script) => script.remove());

    if (seo.jsonLdSchemas && seo.jsonLdSchemas.length > 0) {
      seo.jsonLdSchemas.forEach((schemaObj, index) => {
        const script = document.createElement("script");
        script.type = "application/ld+json";
        script.setAttribute("data-seo", "jsonld");
        script.setAttribute("data-schema-index", String(index));
        script.textContent = JSON.stringify(schemaObj);
        document.head.appendChild(script);
      });
    }
  }, [
    props.screenId,
    props.countryCode,
    props.countryName,
    props.articleTitle,
    props.articleDate,
    props.articleSlug,
    props.customPath,
    props.isArticleMissing,
  ]);

  return null;
}
