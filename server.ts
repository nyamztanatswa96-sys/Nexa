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

  app.get('/api/music/search', async (req: Request, res: Response) => {
    const rawTerm = typeof req.query.term === 'string' ? req.query.term.trim().slice(0, 80) : '';
    if (!rawTerm) {
      res.status(400).json({ error: 'Provide a search term.' });
      return;
    }

    const tracks: Array<{
      id: string;
      title: string;
      artist: string;
      albumOrSource: string;
      genre: string;
      artworkUrl: string;
      previewUrl: string;
      durationSec: number;
      deezerId?: string;
      appleMusicUrl?: string;
    }> = [];

    // Primary: Deezer returns real full durations, official deezerId (for widget embed), and clean artwork/previews.
    try {
      const dzRes = await fetch(
        `https://api.deezer.com/search?limit=12&q=${encodeURIComponent(rawTerm)}`
      );
      if (dzRes.ok) {
        const dzData = (await dzRes.json()) as {
          data?: Array<{
            id?: number;
            title?: string;
            duration?: number;
            preview?: string;
            artist?: { name?: string };
            album?: { title?: string; cover_xl?: string; cover_big?: string; cover_medium?: string };
          }>;
        };
        for (const item of dzData.data ?? []) {
          if (!item.title || !item.artist?.name) continue;
          tracks.push({
            id: `deezer-${item.id ?? Math.random().toString(36).slice(2)}`,
            deezerId: item.id ? String(item.id) : undefined,
            title: item.title,
            artist: item.artist.name,
            albumOrSource: item.album?.title || 'Official Release',
            genre: 'Streaming',
            artworkUrl:
              item.album?.cover_big ||
              item.album?.cover_xl ||
              item.album?.cover_medium ||
              '',
            previewUrl: item.preview || '',
            durationSec: item.duration && item.duration > 30 ? item.duration : 180,
          });
        }
      }
    } catch {
      // Fall through to iTunes fallback
    }

    // Fallback: iTunes if Deezer returned nothing
    if (tracks.length === 0) {
      try {
        const apiUrl = `https://itunes.apple.com/search?media=music&entity=song&limit=12&term=${encodeURIComponent(rawTerm)}`;
        const upstream = await fetch(apiUrl);
        if (upstream.ok) {
          const data = (await upstream.json()) as {
            results?: Array<{
              trackId?: number;
              trackName?: string;
              artistName?: string;
              collectionName?: string;
              primaryGenreName?: string;
              artworkUrl100?: string;
              previewUrl?: string;
              trackTimeMillis?: number;
              trackViewUrl?: string;
            }>;
          };
          for (const r of data.results ?? []) {
            if (!r.trackName || !r.artistName) continue;
            const fullSec =
              r.trackTimeMillis && r.trackTimeMillis > 30000
                ? Math.round(r.trackTimeMillis / 1000)
                : 180;
            tracks.push({
              id: `itunes-${r.trackId ?? Math.random().toString(36).slice(2)}`,
              title: r.trackName,
              artist: r.artistName,
              albumOrSource: r.collectionName || 'Apple Music',
              genre: r.primaryGenreName || 'Pop',
              artworkUrl: (r.artworkUrl100 || '').replace('100x100bb', '600x600bb'),
              previewUrl: r.previewUrl ?? '',
              durationSec: fullSec,
              appleMusicUrl: r.trackViewUrl,
            });
          }
        }
      } catch {
        // Handled below
      }
    }

    if (tracks.length === 0) {
      res.status(502).json({ error: 'Unable to fetch music results right now.' });
      return;
    }

    res.json({ tracks });
  });

  app.get('/api/music/youtube', async (req: Request, res: Response) => {
    const rawQ = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!rawQ) {
      res.status(400).json({ error: 'Provide a song query.' });
      return;
    }
    try {
      const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${rawQ} official audio`)}`;
      const upstream = await fetch(searchUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
      });
      if (!upstream.ok) {
        res.status(502).json({ error: 'YouTube search failed.' });
        return;
      }
      const html = await upstream.text();
      const ids = Array.from(
        new Set(Array.from(html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)).map((m) => m[1]))
      ).slice(0, 4);

      for (const videoId of ids) {
        const oe = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`
        );
        if (oe.ok) {
          const info = (await oe.json()) as {
            title?: string;
            author_name?: string;
            thumbnail_url?: string;
          };
          res.json({
            videoId,
            title: info.title || rawQ,
            author: info.author_name || 'YouTube',
            thumbnailUrl: info.thumbnail_url || '',
          });
          return;
        }
      }

      res.status(404).json({ error: 'No embeddable official song found.' });
    } catch {
      res.status(502).json({ error: 'Unable to look up full song stream.' });
    }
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
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8 still injects `/@vite/client` with a WebSocket connection targeting port 24678
    // in middlewareMode even when hmr/ws are false. Replace only the WebSocket transport
    // with a no-op so style injection helpers remain intact with zero WebSocket errors.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          /let wsTransport = createWebSocketModuleRunnerTransport\(\{[\s\S]*?\}\);/,
          'let wsTransport = { async connect() {}, async disconnect() {}, send() {} };'
        );
        res.setHeader('Cache-Control', 'no-cache');
        res.type('application/javascript').send(patched);
      } catch {
        next();
      }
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
