import type { INestApplicationContext } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import type { Server, ServerOptions } from "socket.io";

/**
 * Socket.IO on the API's HTTP server (CHECKLIST 17), with the same CORS rule as the REST
 * API (app.setup.ts): only the website's origins, with credentials. A browser on any
 * other origin can't open the admin feed, whatever token it holds.
 */
export class SocketIoAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly origins: readonly string[],
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const cors = { origin: [...this.origins], credentials: true };
    return super.createIOServer(port, { ...options, cors } as ServerOptions);
  }
}
