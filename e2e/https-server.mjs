// The E2E server's https front door (Step 74), so the suite can run in WebKit
// (Safari's engine) as well as Chromium. Test-only: never used by the site.
//
// Why: on plain http://localhost, WebKit upgrades every request to https
// (the production policy has upgrade-insecure-requests; Chrome exempts
// localhost, WebKit doesn't) and refuses the site's Secure cookie. The live
// site is https, so the test server is made https too, like production.
//
// How:
// 1. A throwaway self-signed certificate for localhost is made with openssl in a
//    new temporary folder, read into memory, and the folder is deleted at once.
//    It is never written inside the repo and never committed.
// 2. The built site runs unchanged with `next start` on an internal port, bound
//    to localhost (the loopback address, so only this computer can reach it). It
//    inherits this process's environment (the invented values from e2e/env.ts that
//    playwright.config.ts sets). Bound to "localhost", not "127.0.0.1": Step 95,
//    point 4, found with a log on 15 Dec. next start compares the address of the
//    gate rewrite in proxy.ts (always http://localhost:<port>) with its own
//    address. Started with -H 127.0.0.1 the two differed in name only, and it took
//    the gate rewrite for another site and fetched the gate page from itself with
//    a second HTTP request (the proxy ran twice for one visit; its log: "Failed to
//    proxy ... read ECONNRESET"). That second request sometimes failed and the
//    visitor got a 500 on the gate page, about 2 in 700 test loads, which made
//    unrelated browser tests fail now and then. With the same name the rewrite
//    stays inside next start, as it does on Vercel.
// 3. This https server on the public test port passes every request through to
//    it unchanged (method, path, headers, body) and every response back
//    unchanged (status, headers, body). No x-forwarded-proto header: with it,
//    next start sends its own internal rewrite (the gate) to itself over https,
//    which fails.
//
// Usage: node e2e/https-server.mjs <https port> <internal http port>
// Never logs a request's path, headers or body (CLAUDE.md: never log what a
// visitor types); only error codes.

import { execFileSync, spawn } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { request as httpRequest } from "node:http";
import { createServer } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** A self-signed certificate for localhost, valid 1 day, kept only in memory. */
function throwawayCertificate() {
  const dir = mkdtempSync(join(tmpdir(), "firstline-e2e-cert-"));
  try {
    const keyFile = join(dir, "key.pem");
    const certFile = join(dir, "cert.pem");
    execFileSync(
      "openssl",
      [
        "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-sha256", "-days", "1",
        "-subj", "/CN=localhost",
        "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1",
        "-keyout", keyFile, "-out", certFile,
      ],
      { stdio: "ignore" },
    );
    return { key: readFileSync(keyFile), cert: readFileSync(certFile) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The front door: a server that passes every request through to the site on internalPort.
 * The unit test (e2e/front-door.test.ts) builds it over plain http.
 *
 * @param {(options: any, handler: import("node:http").RequestListener) => import("node:http").Server} makeServer
 * @param {object} options the server's options: the certificate, for https
 * @param {number} internalPort where the site listens
 * @returns {import("node:http").Server}
 */
export function frontDoor(makeServer, options, internalPort) {
  const server = makeServer(options, (req, res) => {
    const upstream = httpRequest(
      {
        host: "localhost",
        port: internalPort,
        method: req.method,
        path: req.url,
        headers: req.headers,
        // A new connection to the site for every request (Step 104). Node's shared agent
        // reuses connections, next start closes them after 5 idle seconds, and a request
        // that reused one at that moment was lost (ECONNRESET). On this computer a new
        // connection costs nothing.
        agent: false,
      },
      (upstreamRes) => {
        // rawHeaders keeps every header as sent, repeated ones (set-cookie) included.
        res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.statusMessage, upstreamRes.rawHeaders);
        upstreamRes.pipe(res);
      },
    );
    upstream.on("error", (error) => {
      // The site isn't up yet (Playwright polls until it is) or the connection broke.
      if (!res.headersSent) res.writeHead(502).end();
      else res.destroy();
      const code = /** @type {NodeJS.ErrnoException} */ (error).code;
      if (code !== "ECONNREFUSED") console.error(`E2E proxy error: ${code ?? "unknown"}`);
    });
    req.pipe(upstream);
  });
  // Keep a browser's idle connection open for longer than any test runs (Step 104). Node's
  // default closed it after 6 seconds, and a request sent at that moment failed in WebKit
  // with "The network connection was lost".
  server.keepAliveTimeout = 10 * 60_000;
  server.on("clientError", (_error, socket) => socket.destroy());
  return server;
}

function main() {
  const [publicPort, internalPort] = process.argv.slice(2).map(Number);
  if (!Number.isInteger(publicPort) || !Number.isInteger(internalPort)) {
    console.error("usage: node e2e/https-server.mjs <https port> <internal http port>");
    process.exit(1);
  }

  // The next command itself (not through npx), so stopping it stops the server.
  const nextBin = join(process.cwd(), "node_modules", "next", "dist", "bin", "next");
  const next = spawn(process.execPath, [nextBin, "start", "-p", String(internalPort), "-H", "localhost"], {
    stdio: ["ignore", "ignore", "inherit"],
  });
  next.on("exit", (code) => {
    console.error(`E2E: next start stopped (code ${code})`);
    process.exit(code ?? 1);
  });

  const server = frontDoor(createServer, throwawayCertificate(), internalPort);
  server.listen(publicPort);

  const stop = () => {
    server.close();
    next.kill("SIGTERM");
    process.exit(0);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
}

// Only when run as a program. The unit test imports this file and starts nothing.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main();
