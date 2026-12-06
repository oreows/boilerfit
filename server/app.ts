import 'dotenv/config';
import express from 'express';
import {
  generateWeeklyScheduleFromPrompt,
  getGroqModel,
  runCoachChatTurn,
} from './groq.ts';
import { querySciteLiterature } from './scite.ts';
import type { DailyWorkoutLog, DayKey, DayPlan, WeeklySchedule } from '../src/types/fitness.ts';

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      provider: 'groq',
      model: getGroqModel(),
      groqConfigured: Boolean(process.env.GROQ_API_KEY),
      sciteConfigured: Boolean(process.env.SCITE_API_KEY),
    });
  });

  // Generate 7-day schedule via Groq structured JSON output
  app.post('/api/plan/generate', async (req, res) => {
    try {
      const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      if (!prompt || prompt.length > 2000) {
        return res
          .status(400)
          .json({ error: 'Please provide a workout description (1-2000 characters).' });
      }
      const schedule = await generateWeeklyScheduleFromPrompt(prompt);
      return res.json({ schedule });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate schedule.';
      // Return 400/500 rather than 503 so reverse proxies with error_page 502/503/504 interception
      // pass the JSON error payload through untouched instead of serving an HTML warmup page.
      const status = message.startsWith('HEALTH_SCOPE_REJECTED:') ? 400 : 500;
      return res.status(status).json({ error: message.replace(/^HEALTH_SCOPE_REJECTED:\s*/, '') });
    }
  });

  // Scite API proxy (supports POST and GET, plus optional Settings test overrides via headers)
  const handleSciteProxy = async (req: express.Request, res: express.Response) => {
    try {
      const query =
        typeof req.body?.query === 'string'
          ? req.body.query.trim()
          : typeof req.query.q === 'string'
            ? req.query.q.trim()
            : typeof req.query.term === 'string'
              ? req.query.term.trim()
              : 'creatine supplementation resistance training';

      const limit = Number(req.body?.limit ?? req.query.limit ?? 5) || 5;
      const apiKeyOverride =
        typeof req.headers['x-scite-api-key'] === 'string'
          ? req.headers['x-scite-api-key']
          : undefined;
      const endpointOverride =
        typeof req.headers['x-scite-endpoint'] === 'string'
          ? req.headers['x-scite-endpoint']
          : undefined;

      const result = await querySciteLiterature({
        query,
        limit,
        apiKeyOverride,
        endpointOverride,
      });

      return res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Scite proxy error';
      return res.status(500).json({
        connected: false,
        configured: false,
        httpStatus: 500,
        endpointUsed: '',
        preview: message,
        error: message,
        papers: [],
      });
    }
  };

  app.post('/api/scite', handleSciteProxy);
  app.get('/api/scite', handleSciteProxy);

  // Schedule-aware AI coach chat endpoint with SSE status streaming
  app.post('/api/chat', async (req, res) => {
    const body = req.body as {
      messages?: Array<{ role: 'user' | 'assistant'; content: string }>;
      schedule?: WeeklySchedule;
      todayKey?: DayKey;
      todayPlan?: DayPlan;
      todayLog?: DailyWorkoutLog;
    };

    if (
      !Array.isArray(body?.messages) ||
      body.messages.length === 0 ||
      !body.schedule ||
      !body.todayKey ||
      !body.todayPlan
    ) {
      return res.status(400).json({
        error: 'Invalid chat payload: messages, schedule, todayKey, and todayPlan are required.',
      });
    }

    const apiKeyOverride =
      typeof req.headers['x-scite-api-key'] === 'string'
        ? req.headers['x-scite-api-key']
        : undefined;
    const endpointOverride =
      typeof req.headers['x-scite-endpoint'] === 'string'
        ? req.headers['x-scite-endpoint']
        : undefined;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const sendEvent = (event: string, data: unknown) => {
      res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    try {
      sendEvent('status', { phase: 'thinking', detail: 'Analyzing your schedule...' });
      const result = await runCoachChatTurn({
        messages: body.messages,
        schedule: body.schedule,
        todayKey: body.todayKey,
        todayPlan: body.todayPlan,
        todayLog: body.todayLog,
        sciteApiKeyOverride: apiKeyOverride,
        sciteEndpointOverride: endpointOverride,
        onStatus: (status) => {
          sendEvent('status', status);
        },
      });
      sendEvent('done', result);
      res.end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Chat generation failed.';
      sendEvent('error', { error: message });
      res.end();
    }
  });

  // Guarantee /api/* requests never fall through to SPA HTML or Express HTML error pages
  app.use('/api', (req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      if (req.originalUrl.startsWith('/api')) {
        const rawStatus =
          typeof (err as { status?: number })?.status === 'number'
            ? (err as { status: number }).status
            : 500;
        const status = [403, 502, 503, 504].includes(rawStatus)
          ? rawStatus === 403
            ? 400
            : 500
          : rawStatus;
        const message = err instanceof Error ? err.message : 'Internal API server error';
        res.status(status).json({ error: message });
        return;
      }
      next(err);
    }
  );

  return app;
}
