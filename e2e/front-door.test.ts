import http from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { frontDoor } from "./https-server.mjs";

// Step 104. The browser tests talk to the site through a small server of our own
// (e2e/https-server.mjs). Twice a connection closing at the wrong moment made an unrelated
// browser test fail ("The network connection was lost"). One test for each side of it.

const listen = (server: http.Server) =>
  new Promise<number>((resolve) => server.listen(0, "localhost", () => resolve((server.address() as AddressInfo).port)));

const close = (server: http.Server) =>
  new Promise<void>((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections();
  });

/** One GET, over a connection the agent keeps open, the way a browser does. Returns "status body". */
const get = (port: number, agent: http.Agent) =>
  new Promise<string>((resolve, reject) => {
    http
      .get({ host: "localhost", port, path: "/", agent }, (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk: string) => (body += chunk));
        res.on("end", () => resolve(`${res.statusCode} ${body}`));
      })
      .on("error", reject);
  });

describe("the browser tests' server (Step 104)", () => {
  it("a request gets through although the site closes a connection the moment it is used a second time", async () => {
    // What `next start` does to a request that arrives just as its 5-second idle timer fires.
    const used = new WeakSet<object>();
    const site = http.createServer((req, res) => {
      if (used.has(req.socket)) return void req.socket.destroy();
      used.add(req.socket);
      res.end("ok");
    });
    const door = frontDoor(http.createServer, {}, await listen(site));
    const port = await listen(door);
    const browser = new http.Agent({ keepAlive: true });
    const replies: string[] = [];
    try {
      for (let i = 0; i < 6; i++) {
        replies.push(await get(port, browser));
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    } finally {
      browser.destroy();
      await Promise.all([close(door), close(site)]);
    }
    expect(replies).toEqual(Array(6).fill("200 ok"));
  });

  it("it does not close a browser's idle connection while a test is still running", () => {
    // Node's default is 5 seconds. The longest browser test has 90.
    const door = frontDoor(http.createServer, {}, 1);
    expect(door.keepAliveTimeout).toBeGreaterThan(90_000);
  });
});
