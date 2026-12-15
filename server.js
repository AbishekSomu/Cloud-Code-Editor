const fs = require("fs");
const http = require("http");
const https = require("https");
const path = require("path");
const { URL } = require("url");

const port = Number(process.env.PORT || 5000);
const rapidApiKey = process.env.RAPIDAPI_KEY;
const rapidApiHost = process.env.RAPIDAPI_HOST;
const buildDirectory = path.join(__dirname, "build");
const languageIds = new Set([50, 51, 54, 62, 71]);
const maxBodySize = 100 * 1024;

const sendJson = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
};

const readBody = (req) => new Promise((resolve, reject) => {
  let body = "";
  req.setEncoding("utf8");
  req.on("data", (chunk) => {
    body += chunk;
    if (Buffer.byteLength(body) > maxBodySize) {
      reject(new Error("Request body is too large."));
      req.destroy();
    }
  });
  req.on("end", () => resolve(body));
  req.on("error", reject);
});

const runCode = (payload) => new Promise((resolve, reject) => {
  const body = JSON.stringify(payload);
  const request = https.request(
    `https://${rapidApiHost}/submissions?base64_encoded=false&wait=true`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
        "X-RapidAPI-Host": rapidApiHost,
        "X-RapidAPI-Key": rapidApiKey,
      },
      timeout: 30000,
    },
    (upstream) => {
      let responseBody = "";
      upstream.setEncoding("utf8");
      upstream.on("data", (chunk) => { responseBody += chunk; });
      upstream.on("end", () => {
        let data;
        try {
          data = JSON.parse(responseBody);
        } catch {
          data = { message: "The execution service returned an invalid response." };
        }
        resolve({ status: upstream.statusCode || 502, data });
      });
    }
  );
  request.on("timeout", () => request.destroy(new Error("Execution request timed out.")));
  request.on("error", reject);
  request.write(body);
  request.end();
});

const serveStatic = (req, res, requestUrl) => {
  if (!fs.existsSync(buildDirectory)) {
    sendJson(res, 503, { message: "Production build not found. Run npm run build first." });
    return;
  }
  const requestedPath = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
  const filePath = path.resolve(buildDirectory, `.${requestedPath}`);
  if (!filePath.startsWith(buildDirectory + path.sep)) {
    sendJson(res, 403, { message: "Forbidden" });
    return;
  }
  const fallbackPath = path.join(buildDirectory, "index.html");
  const finalPath = fs.existsSync(filePath) && fs.statSync(filePath).isFile() ? filePath : fallbackPath;
  const extension = path.extname(finalPath).toLowerCase();
  const contentTypes = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".ico": "image/x-icon", ".svg": "image/svg+xml" };
  res.writeHead(200, { "Content-Type": contentTypes[extension] || "application/octet-stream" });
  fs.createReadStream(finalPath).pipe(res);
};

const server = http.createServer(async (req, res) => {
  const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  if (requestUrl.pathname === "/api/run") {
    if (req.method !== "POST") return sendJson(res, 405, { message: "Method not allowed" });
    if (!rapidApiKey || !rapidApiHost) return sendJson(res, 503, { message: "Code execution service is not configured on the server." });
    try {
      const payload = JSON.parse(await readBody(req));
      if (typeof payload.source_code !== "string" || payload.source_code.length > maxBodySize || !languageIds.has(Number(payload.language_id))) {
        return sendJson(res, 400, { message: "Invalid code execution request." });
      }
      const result = await runCode({ source_code: payload.source_code, language_id: Number(payload.language_id) });
      return sendJson(res, result.status, result.data);
    } catch (error) {
      return sendJson(res, 502, { message: error.message || "Code execution failed." });
    }
  }
  if (req.method !== "GET") return sendJson(res, 405, { message: "Method not allowed" });
  return serveStatic(req, res, requestUrl);
});

server.listen(port, () => {
  console.log(`Cloud Code Editor server listening on port ${port}`);
});
