#!/usr/bin/env node
// Zero-dependency Node.js webapp: serves the periodic-table UI and a
// JSON API for molecular weight calculation.
//
//   node server.js [port]     (default port 3000)

const http = require("http");
const fs = require("fs");
const path = require("path");
const ELEMENTS = require("./lib/elements");
const { molecularWeight } = require("./lib/formula");

const PORT = Number(process.argv[2] || process.env.PORT || 3000);
const PUBLIC_DIR = path.join(__dirname, "public");

const WEIGHTS = Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e.weight]));
const NAMES = Object.fromEntries(ELEMENTS.map((e) => [e.symbol, e.name]));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
};

function sendJson(res, status, obj) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/elements" && req.method === "GET") {
    return sendJson(res, 200, ELEMENTS);
  }

  if (url.pathname === "/api/weight" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 1e5) req.destroy();
    });
    req.on("end", () => {
      try {
        const { formula } = JSON.parse(body || "{}");
        if (typeof formula !== "string" || !formula.trim()) {
          throw new Error("body must be JSON with a non-empty 'formula' string");
        }
        const result = molecularWeight(formula.trim(), WEIGHTS);
        for (const b of result.breakdown) b.name = NAMES[b.element] || b.element;
        sendJson(res, 200, { ok: true, ...result });
      } catch (e) {
        sendJson(res, 400, { ok: false, error: e.message });
      }
    });
    return;
  }

  // Static files
  const rel = url.pathname === "/" ? "/index.html" : url.pathname;
  const file = path.join(PUBLIC_DIR, path.normalize(rel));
  if (!file.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end("forbidden");
  }
  fs.readFile(file, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      return res.end("not found");
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`Molecular weight webapp running at http://localhost:${PORT}`);
});
