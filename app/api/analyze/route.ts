import { unavailable } from "../../../lib/contract";
import { json, readMessage } from "../../../lib/http";

export async function POST(request: Request) {
  const message = await readMessage(request);
  if (message instanceof Response) return message;
  return json(unavailable, 503);
}
