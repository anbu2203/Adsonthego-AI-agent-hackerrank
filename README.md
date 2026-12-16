# AdsOnTheGo

AI agent solutions for ad budgets. This repository is the demo: a Meta (Facebook and Instagram) ad budget planner with an optional AI explanation. Upload an Ads Manager export and see which ads to fund, test or stop. Calculations run in the browser.
.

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

## Built for hackerrank-orchestrate (december edition)


