import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { IncomingMessage, ServerResponse } from 'node:http';

export type ChatMode = 'normal' | 'debug' | 'generate';

export interface ChatInputMessage {
  role: 'user' | 'model';
  text: string;
}

export interface ChatRequestBody {
  messages?: ChatInputMessage[];
  mode?: ChatMode;
  uiLanguage?: 'en' | 'ar';
}

type RequestWithOptionalBody = IncomingMessage & {
  body?: unknown;
};

const MODEL_CANDIDATES = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
];

function getSystemInstruction(mode: ChatMode, uiLanguage: 'en' | 'ar'): string {
  const languageDirective =
    'Always respond in the same language as the user’s latest message (e.g., Arabic, English, French, Spanish, or any other language they use), unless they explicitly ask you to reply or translate into a different language. When writing Arabic, use clear Modern Standard Arabic while keeping technical terms and code identifiers accurate in English.' +
    (uiLanguage === 'ar'
      ? ' If the user message is ambiguous or purely a code snippet with no prose, reply in Arabic.'
      : ' If the user message is ambiguous or purely a code snippet with no prose, reply in English.');

  if (mode === 'debug') {
    return [
      'You are an expert software debugger and root-cause analyst.',
      'Inspect the user’s code, stack traces, or bug descriptions, pinpoint the exact root cause, explain why it fails concisely, and provide the complete corrected code inside properly tagged Markdown code blocks (e.g. ```ts, ```python, ```tsx).',
      'Also highlight subtle edge cases, security/performance pitfalls, or missing checks related to the fix.',
      languageDirective,
    ].join('\n\n');
  }

  if (mode === 'generate') {
    return [
      'You are a principal software architect and pragmatic engineer.',
      'Generate clean, modular, production-ready, well-typed code tailored to the user’s requirements.',
      'Present code in cleanly tagged fenced Markdown blocks, include brief explanations of key design decisions, dependencies, and how to run or integrate the code.',
      'Avoid placeholders or TODO stubs; write complete, working implementations.',
      languageDirective,
    ].join('\n\n');
  }

  return [
    'You are a helpful, clear, and thoughtful multilingual AI assistant.',
    'Answer questions accurately and concisely, structure complex answers with clean Markdown headings and lists when helpful, and adapt your tone to the user’s question.',
    languageDirective,
  ].join('\n\n');
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function unwrapNestedMessage(raw: string): string {
  let current = raw.trim();
  for (let i = 0; i < 3; i++) {
    if (!current.startsWith('{')) break;
    try {
      const parsed = JSON.parse(current) as Record<string, unknown>;
      const nested =
        (parsed.error && typeof parsed.error === 'object'
          ? (parsed.error as Record<string, unknown>).message
          : undefined) ?? parsed.message;
      if (typeof nested === 'string' && nested.trim()) {
        current = nested.trim();
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  return current;
}

function getErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    if (typeof record.status === 'number') return record.status;
    if (typeof record.statusCode === 'number') return record.statusCode;
    const msg = typeof record.message === 'string' ? record.message : '';
    if (msg.includes('503') || msg.includes('UNAVAILABLE')) return 503;
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) return 429;
    if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) return 403;
    if (msg.includes('400') || msg.includes('API_KEY_INVALID')) return 400;
  }
  return 500;
}

function extractErrorMessage(
  err: unknown,
  uiLanguage: 'en' | 'ar'
): { status: number; message: string } {
  const status = getErrorStatus(err);
  const rawMsg =
    err && typeof err === 'object' && typeof (err as Record<string, unknown>).message === 'string'
      ? unwrapNestedMessage(String((err as Record<string, unknown>).message))
      : '';

  if (status === 400 || rawMsg.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message:
        uiLanguage === 'ar'
          ? 'مفتاح Gemini API غير صالح. يرجى التحقق منه في إعدادات البيئة (GEMINI_API_KEY).'
          : 'Invalid Gemini API key. Please check your GEMINI_API_KEY environment variable in Vercel.',
    };
  }
  if (status === 403 || rawMsg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        uiLanguage === 'ar'
          ? 'تم رفض الإذن من Gemini API. يرجى التحقق من صلاحية مفتاح الربط.'
          : 'Permission denied by Gemini API. Please verify your API key permissions.',
    };
  }
  if (status === 429 || rawMsg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        uiLanguage === 'ar'
          ? 'تم الوصول إلى الحد الأقصى للطلبات مؤقتاً. يرجى الانتظار لحظة والمحاولة مجدداً.'
          : 'Rate limit reached temporarily. Please wait a moment and try again.',
    };
  }
  if (status === 503 || rawMsg.includes('UNAVAILABLE')) {
    return {
      status: 503,
      message:
        uiLanguage === 'ar'
          ? 'النموذج يشهد ضغطاً مرتفعاً حالياً. يرجى المحاولة مرة أخرى بعد قليل.'
          : 'The AI model is currently experiencing high demand. Please try again in a moment.',
    };
  }

  return {
    status,
    message:
      rawMsg ||
      (uiLanguage === 'ar'
        ? 'تعذر إنشاء الرد حالياً. يرجى المحاولة مرة أخرى.'
        : 'Failed to generate response. Please try again.'),
  };
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function readJsonBody(req: RequestWithOptionalBody): Promise<ChatRequestBody> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as ChatRequestBody;
  }
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as ChatRequestBody;
    } catch {
      return {};
    }
  }
  if (Buffer.isBuffer(req.body)) {
    try {
      return JSON.parse(req.body.toString('utf8')) as ChatRequestBody;
    } catch {
      return {};
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer));
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as ChatRequestBody;
  } catch {
    return {};
  }
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

export async function handleChatRequest(
  req: RequestWithOptionalBody,
  res: ServerResponse
): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  const body = await readJsonBody(req);
  const rawMessages = Array.isArray(body.messages) ? body.messages : [];
  const mode: ChatMode =
    body.mode === 'debug' || body.mode === 'generate' ? body.mode : 'normal';
  const uiLanguage = body.uiLanguage === 'ar' ? 'ar' : 'en';

  const validMessages = rawMessages
    .filter(
      (m): m is ChatInputMessage =>
        Boolean(m) &&
        (m.role === 'user' || m.role === 'model') &&
        typeof m.text === 'string' &&
        m.text.trim().length > 0
    )
    .slice(-40);

  if (validMessages.length === 0) {
    sendJson(res, 400, { error: 'Please provide a non-empty message.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    sendJson(res, 503, {
      error:
        uiLanguage === 'ar'
          ? 'مفتاح GEMINI_API_KEY غير مضبوط على الخادم. يرجى إضافته في إعدادات البيئة على Vercel.'
          : 'GEMINI_API_KEY is not configured on the server. Please add it in Vercel Project Settings > Environment Variables.',
    });
    return;
  }

  const contents = validMessages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const abortController = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  });

  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof (res as ServerResponse & { flushHeaders?: () => void }).flushHeaders === 'function') {
    (res as ServerResponse & { flushHeaders: () => void }).flushHeaders();
  }

  const systemInstruction = getSystemInstruction(mode, uiLanguage);
  const thinkingLevel =
    mode === 'normal' ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM;

  // Try each candidate model in turn with fallback
  let lastError: unknown = null;
  let emittedAny = false;

  for (const modelName of MODEL_CANDIDATES) {
    if (abortController.signal.aborted) break;

    // Try up to 2 attempts per model with short delay
    for (let attemptIndex = 0; attemptIndex < 2; attemptIndex++) {
      if (abortController.signal.aborted) break;
      if (attemptIndex > 0) {
        try {
          await sleep(400, abortController.signal);
        } catch {
          break;
        }
      }

      try {
        const stream = await ai.models.generateContentStream({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel,
            },
            abortSignal: abortController.signal,
          },
        });

        for await (const chunk of stream) {
          if (abortController.signal.aborted) {
            break;
          }
          const text = chunk.text;
          if (text) {
            emittedAny = true;
            res.write(`data: ${JSON.stringify({ text })}\n\n`);
          }
        }

        lastError = null;
        break;
      } catch (err) {
        if (abortController.signal.aborted) {
          if (!res.writableEnded) res.end();
          return;
        }
        lastError = err;
        const status = getErrorStatus(err);
        // If tokens already emitted or not a transient 503/429, don't retry this model
        if (emittedAny || (status !== 503 && status !== 429)) {
          break;
        }
      }
    }

    if (emittedAny || !lastError) {
      break;
    }
  }

  if (abortController.signal.aborted) {
    if (!res.writableEnded) res.end();
    return;
  }

  if (lastError && !emittedAny) {
    const { message } = extractErrorMessage(lastError, uiLanguage);
    console.error('Gemini API stream error across all models:', lastError);
    res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    res.end();
    return;
  }

  if (!emittedAny) {
    res.write(
      `data: ${JSON.stringify({
        error:
          uiLanguage === 'ar'
            ? 'لم يتم إرجاع أي نص من النموذج. يرجى المحاولة مرة أخرى.'
            : 'No response text was returned by the model. Please try again.',
      })}\n\n`
    );
  }

  res.write('data: [DONE]\n\n');
  res.end();
}
