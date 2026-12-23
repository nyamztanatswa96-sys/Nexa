import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type ChatRole = 'user' | 'assistant';
type AiMode = 'fast' | 'creative' | 'pro';

interface IncomingMessage {
  role: ChatRole;
  content: string;
}

const MODE_THINKING_LEVEL: Record<AiMode, 'low' | 'medium' | 'high'> = {
  fast: 'low',
  creative: 'medium',
  pro: 'high',
};

const SYSTEM_INSTRUCTION = `You are Nexa AI, the built-in intelligent assistant inside the Nexa social-commerce, short-video, marketplace, and creator monetization app.
You behave like a sharp, helpful, ChatGPT-class assistant:
- Answer general questions accurately (coding, writing, math, learning, business, everyday tasks).
- Help Nexa creators brainstorm viral reel scripts, captions, hooks, hashtag sets, product descriptions, AR showcase ideas, and monetization strategies (Ad Revenue Share, Fan Memberships, Brand Deals, LEE tips, Nexa Pro/Elite).
- Keep formatting clean, scannable, and well-structured using short paragraphs and concise bullet points when helpful.
- Never claim to have performed external actions (like publishing posts or transferring money) on the user's behalf.`;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildConversationPrompt(messages: IncomingMessage[]): string {
  if (messages.length === 1) {
    return messages[0].content;
  }
  const transcript = messages
    .slice(0, -1)
    .map((m) => `${m.role === 'user' ? 'User' : 'Nexa AI'}: ${m.content}`)
    .join('\n\n');
  const latest = messages[messages.length - 1].content;
  return `Conversation so far:\n${transcript}\n\nRespond to the latest user message clearly and naturally:\nUser: ${latest}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'nexa-server',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/nexa-ai', async (req: Request, res: Response) => {
    const client = getGeminiClient();
    if (!client) {
      res.status(503).json({
        error: 'Nexa AI service is missing its server API configuration. Add GEMINI_API_KEY in Secrets to enable live replies.',
      });
      return;
    }

    const body = req.body as { messages?: unknown; mode?: unknown } | undefined;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'Please provide a non-empty message.' });
      return;
    }

    const sanitized: IncomingMessage[] = body.messages
      .slice(-12)
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const candidate = item as { role?: unknown; content?: unknown };
        const role: ChatRole = candidate.role === 'assistant' ? 'assistant' : 'user';
        const content = typeof candidate.content === 'string' ? candidate.content.trim().slice(0, 4000) : '';
        if (!content) return null;
        return { role, content };
      })
      .filter((item): item is IncomingMessage => item !== null);

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be non-empty text from the user.' });
      return;
    }

    const mode: AiMode =
      body.mode === 'fast' || body.mode === 'creative' || body.mode === 'pro' ? body.mode : 'creative';

    const thinkingLevel = MODE_THINKING_LEVEL[mode];
    const modeDirective =
      mode === 'fast'
        ? '\nRespond concisely and directly.'
        : mode === 'pro'
          ? '\nProvide deep, structured, expert-level reasoning and actionable detail.'
          : '\nRespond with creative, engaging, practical clarity.';

    try {
      const interaction = await client.interactions.create({
        model: 'gemini-helium',
        input: buildConversationPrompt(sanitized),
        system_instruction: `${SYSTEM_INSTRUCTION}${modeDirective}`,
        generation_config: {
          thinking_level: thinkingLevel,
        },
        store: false,
      });

      const reply = typeof interaction.output_text === 'string' ? interaction.output_text.trim() : '';
      if (!reply) {
        res.status(502).json({ error: 'Nexa AI returned an empty response. Please try rephrasing your prompt.' });
        return;
      }

      res.json({
        reply,
        mode,
        model: 'gemini-helium',
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to generate a response from Nexa AI.';
      const status =
        typeof (err as { status?: unknown })?.status === 'number' &&
        (err as { status: number }).status >= 400 &&
        (err as { status: number }).status < 600
          ? (err as { status: number }).status
          : 500;
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nexa server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Nexa server:', err);
  process.exit(1);
});
