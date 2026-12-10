import type { INestApplication } from "@nestjs/common";
import type { AdminServerToClientEvents } from "@shelfwise/shared";
import { io, type Socket } from "socket.io-client";

const WEB = "http://localhost:3000";

export function adminFeedSocket(
  getToken: () => string,
  sockets: Socket<AdminServerToClientEvents>[],
) {
  async function adminSocket(app: INestApplication): Promise<Socket<AdminServerToClientEvents>> {
    const url = (await app.getUrl()).replace("[::1]", "localhost");
    const socket: Socket<AdminServerToClientEvents> = io(`${url}/admin`, {
      auth: (cb) => cb({ token: getToken() }),
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { Origin: WEB },
    });
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => {
      socket.once("connect", () => resolve());
      socket.once("connect_error", reject);
    });
    return socket;
  }

  /** Every event name the socket receives within `ms`. */
  function collect(socket: Socket, ms = 600): Promise<{ name: string; payload: unknown }[]> {
    const got: { name: string; payload: unknown }[] = [];
    socket.onAny((name: string, payload: unknown) => got.push({ name, payload }));
    return new Promise((resolve) => setTimeout(() => resolve(got), ms));
  }

  return { adminSocket, collect };
}
