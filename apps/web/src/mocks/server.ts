import { answer, openShop } from "./answer";

/** The website server's public catalog reads in the hosted demo: nobody is signed in here. */
export async function serverAnswer(url: string): Promise<Response> {
  await openShop();
  return (await answer(new Request(url), {})).response;
}
