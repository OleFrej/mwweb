# mwweb — Molecular Weight Calculator

A zero-dependency Node.js webapp that calculates the molecular weight of a
chemical compound. Pick elements from an interactive periodic table (or type
a formula directly) and get the total weight in g/mol with a per-element
breakdown.

## Features

- Interactive 118-element periodic table — click to add elements to the formula
- Full formula syntax: counts, nested parentheses, hydrates (`Ca(OH)2`, `CuSO4.5H2O`)
- Live results as you type, computed by the Node.js backend (`POST /api/weight`)
- No npm dependencies — uses only Node.js built-in modules

## Run locally

```bash
npm start          # or: node server.js [port]
# open http://localhost:3000
```

## Deploy on Bonto (bonto.page)

This repo is ready for Bonto push-to-deploy:

1. On [bonto.dev](https://bonto.dev), create a new app and connect this GitHub repository.
2. Bonto detects `package.json`, runs `npm start`, and sets `PORT` automatically —
   the server listens on `process.env.PORT`.
3. Your app goes live at `https://<app-name>.bonto.page` with automatic HTTPS.

## API

```
GET  /api/elements          → full periodic table as JSON
POST /api/weight            → body {"formula": "H2O"} → {ok, total, breakdown[]}
```
