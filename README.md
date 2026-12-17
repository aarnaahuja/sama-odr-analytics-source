# Sama Dispute Resolution Dashboard

Source code for Sama's Dispute Resolution Dashboard, an analytics view of online dispute resolution (arbitration and mediation) cases.

**Live dashboard:** https://aarnaahuja.github.io/sama-odr-analytics/

## About the data

- The 2026 numbers (case counts, stages, closure and settlement figures) come from an export of Samay's data, pulled on 14 Dec 2026. They are totals only; no individual case or person details are included.
- Some panels use example data rather than real figures, to show what the view would look like.

## Run it on your computer

You need [Node.js](https://nodejs.org/) (version 20 or newer).

```bash
npm install
npm run dev
```

Then open http://localhost:5185 in your browser.

## Build the website files

```bash
npx vite build --base=/sama-odr-analytics/
```

The finished files go into the `dist` folder. Those are what is published at the live link above.

## Optional: "Ask Sama" live answers

The "Ask Sama" box can generate live answers while running locally if you add an AI key. Create a file named `.env` (it is never committed) with one of:

```
OPENAI_API_KEY=...
ANTHROPIC_API_KEY=...
THESYS_API_KEY=...
```

Without a key, the dashboard still works.
