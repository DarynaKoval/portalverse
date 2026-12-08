import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { createServer as createViteServer } from "vite";

const root = process.cwd();
const production = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT || 4173);
let vite;
let renderRequestPanel;
let template;

if (production) {
  template = await readFile(resolve(root, "dist/client/index.html"), "utf8");
  ({ renderRequestPanel } = await import("./dist/server/entry-server.js"));
} else {
  vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "custom",
  });
  template = await readFile(resolve(root, "index.html"), "utf8");
  ({ renderRequestPanel } = await vite.ssrLoadModule("/src/entry-server.tsx"));
}

const mimeTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
};

async function sendStatic(filePath, response) {
  const content = await readFile(filePath);
  response.writeHead(200, { "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream" });
  response.end(content);
}

async function sendAppHtml(request, response, pathname) {
  const page = pathname === "/" ? "home" : pathname === "/characters" ? "characters" : null;
  let renderedPanel = "";
  if (page) {
    const cookies = {};
    for (const part of (request.headers.cookie || "").split(";")) {
      const index = part.indexOf("=");
      if (index < 0) continue;
      try { cookies[part.slice(0, index).trim()] = decodeURIComponent(part.slice(index + 1).trim()); }
      catch { /* Ignore malformed cookie values. */ }
    }
    const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
    const visitor = (cookies.portalverse_name || url.searchParams.get("visitor") || "Traveler").slice(0, 40);
    const renderedAt = new Date().toLocaleString("en-GB", { timeZone: "UTC", timeZoneName: "short" });
    renderedPanel = renderRequestPanel(page, visitor, renderedAt);
  }

  let html = template;
  if (vite) html = await vite.transformIndexHtml(pathname, html);
  html = html.replace("<!--ssr-request-panel-->", renderedPanel);
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  response.end(html);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || "/", `http://${request.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(url.pathname);
  try {
    if (pathname.startsWith("/lab2/")) {
      const relative = pathname.slice(1);
      const filePath = resolve(root, "public", relative);
      if (!filePath.startsWith(resolve(root, "public", "lab2") + sep)) throw new Error("Invalid path");
      await sendStatic(filePath, response);
      return;
    }

    const normalizedPath = pathname.replace(/\/$/, "") || "/";
    if (production) {
      const candidate = resolve(root, "dist/client", `.${normalizedPath}`);
      if (candidate.startsWith(resolve(root, "dist/client") + sep)) {
        try {
          if ((await stat(candidate)).isFile()) {
            await sendStatic(candidate, response);
            return;
          }
        } catch { /* Route request: return the application document below. */ }
      }
      await sendAppHtml(request, response, normalizedPath);
      return;
    }

    // Let Vite handle source modules, HMR, and public assets. Application routes
    // fall through to the React SSR document below.
    if (normalizedPath !== "/" && normalizedPath !== "/characters") {
      vite.middlewares(request, response, async (error) => {
        if (error) {
          response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
          response.end(error instanceof Error ? error.message : "Vite middleware error");
          return;
        }
        try { await sendAppHtml(request, response, normalizedPath); }
        catch (renderError) {
          vite.ssrFixStacktrace(renderError);
          response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
          response.end(renderError instanceof Error ? renderError.stack : "SSR error");
        }
      });
      return;
    }
    await sendAppHtml(request, response, normalizedPath);
  } catch (error) {
    vite?.ssrFixStacktrace(error);
    if (!response.headersSent) response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    response.end(error instanceof Error ? error.stack : "Internal server error");
  }
});

server.listen(port, () => console.log(`Portalverse web server: http://localhost:${port}`));
