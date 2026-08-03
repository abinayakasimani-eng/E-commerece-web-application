const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const rootDir = __dirname;
const publicDir = path.join(rootDir, "public");
const products = JSON.parse(
  fs.readFileSync(path.join(rootDir, "data", "products.json"), "utf8")
);

let cart = [];

function sendJson(res, payload, statusCode = 200) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendText(res, content, contentType, statusCode = 200) {
  res.writeHead(statusCode, { "Content-Type": contentType });
  res.end(content);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

function getProductById(id) {
  return products.find((item) => item.id === Number(id));
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".css") return "text/css; charset=utf-8";
  if (ext === ".js") return "application/javascript; charset=utf-8";
  if (ext === ".html") return "text/html; charset=utf-8";
  return "application/octet-stream";
}

function serveStatic(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      sendText(res, "File not found", "text/plain; charset=utf-8", 404);
      return;
    }

    sendText(res, data, getContentType(filePath));
  });
}

async function handleApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/products") {
    return sendJson(res, products);
  }

  if (req.method === "GET" && url.pathname === "/api/cart") {
    return sendJson(res, cart);
  }

  if (req.method === "POST" && url.pathname === "/api/cart") {
    const body = await readBody(req);
    const parsed = JSON.parse(body || "{}");
    const product = getProductById(parsed.productId);

    if (!product) {
      return sendJson(res, { error: "Product not found" }, 404);
    }

    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      existing.quantity += 1;
    } else {
      cart.push({ ...product, quantity: 1 });
    }

    return sendJson(res, cart);
  }

  sendJson(res, { error: "Not found" }, 404);
}

function startServer(port) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");

    if (url.pathname.startsWith("/api/")) {
      await handleApi(req, res, url);
      return;
    }

    const requestedPath = url.pathname === "/" ? "/index.html" : url.pathname;
    const safePath = path.normalize(path.join(publicDir, requestedPath));
    const isInsidePublicDir = safePath.startsWith(publicDir + path.sep) || safePath === publicDir;

    if (isInsidePublicDir && fs.existsSync(safePath) && fs.statSync(safePath).isFile()) {
      serveStatic(res, safePath);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Trying ${port + 1}...`);
      startServer(port + 1);
      return;
    }

    console.error("Server error:", err);
    process.exit(1);
  });

  server.listen(port, () => {
    console.log(`NovaCart server is running at http://localhost:${port}`);
  });
}

startServer(PORT);
