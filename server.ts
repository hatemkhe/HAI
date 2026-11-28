import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ChatMode = 'normal' | 'debug' | 'generate';

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

interface ChatRequestBody {
  messages?: IncomingMessage[];
  mode?: ChatMode;
  uiLanguage?: 'en' | 'ar';
}

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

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
          ? 'مفتاح Gemini API غير صالح. يرجى التحقق منه في Settings > Secrets.'
          : 'Invalid Gemini API key. Please check your key in Settings > Secrets.',
    };
  }
  if (status === 403 || rawMsg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message:
        uiLanguage === 'ar'
          ? 'تم رفض الإذن من Gemini API. يرجى التحقق من المفتاح في Settings > Secrets.'
          : 'Permission denied by Gemini API. Please verify your API key in Settings > Secrets.',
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
          ? 'الخدمة تشهد ضغطاً مرتفعاً حالياً. يرجى المحاولة مرة أخرى بعد قليل.'
          : 'The model is currently experiencing high demand. Please try again in a moment.',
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestBody;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const mode: ChatMode =
      body.mode === 'debug' || body.mode === 'generate' ? body.mode : 'normal';
    const uiLanguage = body.uiLanguage === 'ar' ? 'ar' : 'en';

    const validMessages = rawMessages
      .filter(
        (m): m is IncomingMessage =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-40);

    if (validMessages.length === 0) {
      res.status(400).json({ error: 'Please provide a non-empty message.' });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          uiLanguage === 'ar'
            ? 'مفتاح Gemini API غير مضبوط. يرجى إضافته في Settings > Secrets.'
            : 'Gemini API key is not configured. Please set GEMINI_API_KEY in Settings > Secrets.',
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

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const systemInstruction = getSystemInstruction(mode, uiLanguage);
    const thinkingLevel =
      mode === 'normal' ? ThinkingLevel.LOW : ThinkingLevel.MEDIUM;

    const attempts = [
      { model: PRIMARY_MODEL, delayMs: 0 },
      { model: PRIMARY_MODEL, delayMs: 650 },
      { model: FALLBACK_MODEL, delayMs: 300 },
    ];

    let lastError: unknown = null;
    let emittedAny = false;

    for (const attempt of attempts) {
      if (abortController.signal.aborted) break;

      if (attempt.delayMs > 0) {
        try {
          await sleep(attempt.delayMs, abortController.signal);
        } catch {
          break;
        }
      }

      try {
        const stream = await ai.models.generateContentStream({
          model: attempt.model,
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
        // Only retry/fallback before any tokens are emitted and only on transient 503/429
        if (emittedAny || (status !== 503 && status !== 429)) {
          break;
        }
      }
    }

    if (abortController.signal.aborted) {
      if (!res.writableEnded) res.end();
      return;
    }

    if (lastError) {
      const { message } = extractErrorMessage(lastError, uiLanguage);
      console.error('Gemini API stream error:', lastError);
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
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
