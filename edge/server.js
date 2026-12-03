// Edge module - Assignment 17 "Run other services on the edge"
//
// Runs the SAME serverless function as the cloud (api/fruit.js) on the edge device,
// inside a Docker container. It also serves the device page (src/index.html),
// so the device talks to the edge module on the local network instead of the cloud.
//
// No npm packages needed: only Node's built-in http module.

const http = require("http");
const fs = require("fs");
const path = require("path");
// In the container the files are next to server.js; in the repo they are one folder up
const ROOT = fs.existsSync(path.join(__dirname, "api")) ? __dirname : path.join(__dirname, "..");
const fruitFunction = require(path.join(ROOT, "api", "fruit.js"));   // unchanged function from the cloud

const PORT = process.env.PORT || 8080;
const STATIC_DIR = path.join(ROOT, "src");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json" };

// Add the two helpers Vercel gives to a function: res.status() and res.json()
function addVercelHelpers(res) {
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify(obj));
    };
}

const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");

    // 1. The function: /api/fruit -> same code as on Vercel
    if (url.pathname === "/api/fruit") {
        let data = "";
        req.on("data", (chunk) => (data += chunk));
        req.on("end", () => {
            try { req.body = data ? JSON.parse(data) : {}; } catch { req.body = {}; }
            addVercelHelpers(res);
            fruitFunction(req, res);
        });
        return;
    }

    // 2. Static files: the device page
    const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    const fullPath = path.join(STATIC_DIR, path.normalize(file));
    if (!fullPath.startsWith(STATIC_DIR)) { res.statusCode = 403; return res.end(); }
    fs.readFile(fullPath, (err, content) => {
        if (err) { res.statusCode = 404; return res.end("Not found"); }
        res.setHeader("Content-Type", TYPES[path.extname(fullPath)] || "application/octet-stream");
        res.end(content);
    });
});

server.listen(PORT, () => {
    console.log(`Edge module running on http://localhost:${PORT}`);
    console.log(`TM_MODEL_URL is ${process.env.TM_MODEL_URL ? "set" : "MISSING"}`);
});
