export const MAILPIT = "http://localhost:8025/api/v1";

export interface MailpitMessage {
  ID: string;
  Subject: string;
  From: { Address: string; Name: string };
  To: { Address: string }[];
  HTML: string;
  Text: string;
}

/** The message sent to `to`, once Mailpit has it (up to 15 s), or null. */
export const mailTo = async (to: string, waitMs = 15_000): Promise<MailpitMessage | null> => {
  for (let waited = 0; waited <= waitMs; waited += 250) {
    const res = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:"${to}"`)}`);
    const { messages } = (await res.json()) as { messages: { ID: string }[] };
    if (messages.length > 0) {
      return (await (
        await fetch(`${MAILPIT}/message/${messages[0]!.ID}`)
      ).json()) as MailpitMessage;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
};
