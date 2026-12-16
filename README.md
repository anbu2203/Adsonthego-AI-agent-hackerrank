# AdsOnTheGo

AI agent solutions for ad budgets. This repository is the demo: a Meta (Facebook and Instagram) ad budget planner with an optional AI explanation. Upload an Ads Manager export and see which ads to fund, test or stop. Calculations run in the browser.

## Features
First-visit terms agreement and tour, loading, error and offline screens, CSV and Excel import, budget slider, cost-per-result chart, guided tour, installable app, optional AI explanation.

## Project layout
```
public/            pages, service worker, SEO files (served as the site)
  assets/css/      stylesheet
  assets/js/       engine.js (rules), app.js (UI), features.js, visual effects
  assets/img/      icons and sharing image
api/explain.js     optional serverless AI explanation
tests/             budget rule tests
```

## Run and test
```
npm test
npm run dev        # local site; the AI button needs Vercel
```

## Deploy (Vercel)
1. `git init && git add . && git commit -m "Initial release"`, then push to GitHub.
2. Import the repository in Vercel. Preset: Other. No build command.
3. Optional: add `GEMINI_API_KEY` in Project Settings.

A site that promotes paid services is commercial use and needs Vercel Pro.

## SEO after launch
- The site address is set to `https://adsonthego.vercel.app`. If yours differs, replace it across `public/`.
- Verify the site in Google Search Console and submit `/sitemap.xml`.
- A custom domain, useful articles and genuine links from other sites help ranking. No setup guarantees it.

## Method and limits
An ad is funded only with enough results, inside the cost maximum and protected limit; cheapest first, capped by share and past spend.
Estimates come from past data. The AI rate limit is per server instance. Terms and privacy text need legal review.
