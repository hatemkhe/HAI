import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleChatRequest } from './_lib/chatHandler.ts';

export default async function handler(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse
): Promise<void> {
  await handleChatRequest(req, res);
}
