# GoldMonitor SEO implementation notes

This update applies the approved direction: USA spot + retail-price explanation, with the SEO metadata improvements applied to country pages across the site.

## Changes made

- Standardized the USA SEO title to `Gold Price Today in USA: 24K, 22K & 18K | GoldMonitor`.
- Reworked country-page meta descriptions so they are country/currency-specific, describe the price units and history, and distinguish spot/reference values from retail premiums.
- The country-page description now uses the rate ledger's `lastUpdatedFormatted` value when available. If the ledger does not provide an update timestamp, the description says `Indicative reference rates` instead of pretending the rate was updated today.
- Removed the generic `$75.32` SEO fallback for countries without a rate configuration; missing rates now resolve to zero rather than publishing an invented number in metadata.
- Removed the hard-coded city-rate list from the USA SEO config because those city values were not backed by a city-level data source.
- Changed the USA price table to derive purity rows from the synchronized 24K/22K/21K/18K/14K/10K/6K rates instead of unrelated hard-coded sample prices.
- Removed the fake high/low columns. The table now shows purity and an explicitly labelled indicative daily change, with a note that this is not a verified intraday high/low range.
- Added a separate USA retail-price explainer. It distinguishes spot/melt value from the final dealer quote and does not invent live retail dealer prices.
- The USA price panel now displays the timestamp supplied by the rate source and labels the data `SYNCED RATE` or `REFERENCE RATE`; it no longer claims the current page-load time is the price update time.
- Removed a component-level document-title override so the shared SEO metadata system remains the source of truth.

## Important data limitation

GoldMonitor currently does not have verified live retail quotes from individual US dealers. The page therefore explains retail pricing components but does not show a fabricated retail total. To display numeric retail prices, connect a trustworthy dealer/retail data source and store its source, timestamp, product type, premium and tax assumptions separately from spot prices.

## Validation

A TypeScript check was attempted. It could not complete because this ZIP does not include `node_modules`; the environment also lacks the project's installed React, Netlify and Node type packages. No syntax/type errors were reported for the edited SEO config/manager files; the USA component check was blocked at missing React modules. Run the normal install/build in the project's Netlify/GitHub environment before deploying.

## Deploy

1. Review the changed files in this folder.
2. Commit and push the updated project to the connected GitHub repository.
3. Let Netlify run the configured `npm run build` deployment.
4. After deployment, inspect `/us-gold-price` and at least one other country page using Google Search Console URL Inspection and the Rich Results Test.
5. Request indexing for the updated pages. CTR changes take time; compare Search Console query/page CTR over the following 2–4 weeks.
