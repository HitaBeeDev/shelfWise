import { Injectable, Logger } from "@nestjs/common";

import { EmailQueue } from "../../../../queues/email.queue.js";

/** One email per step of a return; a failed enqueue is logged, never fatal. */
@Injectable()
export class ReturnNotices {
  private readonly log = new Logger("Returns");

  constructor(private readonly emails: EmailQueue) {}

  notify(returnId: string, status: string): Promise<void> {
    return this.emails
      .enqueueNotice({ notice: "return", refId: returnId, key: status })
      .catch((error: unknown) => this.log.error(`Return notice not queued: ${String(error)}`));
  }
}
