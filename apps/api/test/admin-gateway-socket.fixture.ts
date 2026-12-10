import { type AdminServerToClientEvents } from "@shelfwise/shared";
import { io, type Socket } from "socket.io-client";

const WEB = "http://localhost:3000";

export function adminGatewaySocket(getUrl: () => string, sockets: Socket[]) {
  /** Connects like apps/web/src/lib/use-order-feed.ts does. */
  function connect(token: string | null, origin = WEB): Socket<AdminServerToClientEvents> {
    const socket: Socket<AdminServerToClientEvents> = io(`${getUrl()}/admin`, {
      auth: (cb) => cb({ token }),
      transports: ["websocket"],
      reconnection: false,
      extraHeaders: { Origin: origin },
    });
    sockets.push(socket);
    return socket;
  }

  const connected = (socket: Socket) =>
    new Promise<void>((resolve, reject) => {
      socket.once("connect", () => resolve());
      socket.once("connect_error", reject);
    });

  const refused = (socket: Socket) =>
    new Promise<Error>((resolve, reject) => {
      socket.once("connect", () => reject(new Error("connected, expected a refusal")));
      socket.once("connect_error", resolve);
    });

  return { connect, connected, refused };
}
