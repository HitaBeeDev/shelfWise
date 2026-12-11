import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";

import type { AdminSocketEvent } from "@shelfwise/shared";
import { Server } from "socket.io";

/**
 * The admin feed through what Render's free plan does to it: the API
 * goes to sleep after inactivity (connections drop), cold-starts on the next connection,
 * and restarts on every deploy. A real Socket.IO server is stopped and started again on
 * the same port; the client must come back by itself and ask for what it missed.
 */

/** A Socket.IO server with an `/admin` namespace on `port` (0: any free port). */
export async function startServer(
  port = 0,
): Promise<{ io: Server; http: HttpServer; port: number }> {
  const http = createServer();
  const io = new Server(http);
  io.of("/admin"); // accepts everyone: auth isn't what's tested here
  await new Promise<void>((resolve) => http.listen(port, () => resolve()));
  return { io, http, port: (http.address() as AddressInfo).port };
}

export const stop = (io: Server) =>
  new Promise<void>((resolve) => {
    void io.close(() => resolve());
  });

export function stockLow(at = new Date()): AdminSocketEvent {
  return {
    name: "stock.low",
    payload: {
      productId: crypto.randomUUID(),
      slug: "a-book",
      title: "A Book",
      stock: 1,
      threshold: 3,
      at: at.toISOString(),
    },
  };
}

/** Resolves when `check()` is true, polling; fails after `ms`. */
export async function until(check: () => boolean, ms: number, what: string): Promise<void> {
  const deadline = Date.now() + ms;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
}
