import { GoogleGenAI } from '@google/genai';
import { isIsoDate } from '@/lib/dates';
import { buildPrompt, RESPONSE_SCHEMA, SYSTEM_INSTRUCTION } from '@/lib/ai/prompt';
import { parseTasks } from '@/lib/ai/parse';
import { templateTasks } from '@/lib/ai/template';
import { createRateLimiter } from '@/lib/server/rate-limit';
import type { Project, Skill, Task } from '@/lib/types';

// Fast models measured on 19 Dec 2026 with the real prompt: 3.5-flash-lite ~6s, 3.1-flash-lite ~5s (3.8-flash took 50s+).
const DEFAULT_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const TIMEOUT_MS = 18_000;
const FALLBACK_NOTICE = 'AI was unavailable, so a starter plan was used. You can edit every task.';

export const maxDuration = 45;

/** Protects the free Gemini quota: 6 breakdowns per minute per visitor. */
const allow = createRateLimiter(6, 60_000);

async function askModel(ai: GoogleGenAI, model: string, project: Project, skills: Skill[]): Promise<Task[] | null> {
  const call = ai.interactions.create({
    model,
    system_instruction: SYSTEM_INSTRUCTION,
    input: buildPrompt(project, skills),
    response_format: { type: 'text', mime_type: 'application/json', schema: RESPONSE_SCHEMA },
  } as Parameters<typeof ai.interactions.create>[0]);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error(`${model} timed out`)), TIMEOUT_MS); });
  try {
    const result = await Promise.race([call, timeout]);
    const text = (result as { output_text?: string }).output_text;
    return text ? parseTasks(JSON.parse(text), skills) : null;
  } finally {
    clearTimeout(timer);
  }
}

/** Tries the configured model, then a backup model. Returns null if none gives a usable plan. */
async function askGemini(project: Project, skills: Skill[]): Promise<Task[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const ai = new GoogleGenAI({ apiKey });
  const models = [...new Set([process.env.GEMINI_MODEL, ...DEFAULT_MODELS].filter((m): m is string => !!m))];
  for (const model of models) {
    try {
      const tasks = await askModel(ai, model, project, skills);
      if (tasks) return tasks;
      console.error(`[breakdown] ${model} returned no usable tasks`);
    } catch (err) {
      console.error(`[breakdown] ${model} failed:`, err instanceof Error ? err.message.slice(0, 200) : err);
    }
  }
  return null;
}

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (!allow(ip)) {
    return Response.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429 });
  }

  let body: { project?: Partial<Project>; skills?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const p = body.project ?? {};
  const description = typeof p.description === 'string' ? p.description.trim() : '';
  if (description.length < 10 || description.length > 2000) {
    return Response.json({ error: 'Describe the project in 10 to 2000 characters.' }, { status: 400 });
  }
  if (!isIsoDate(p.startDate) || !isIsoDate(p.deadline)) {
    return Response.json({ error: 'A valid start date and deadline are needed.' }, { status: 400 });
  }
  const skills = Array.isArray(body.skills) ? body.skills.filter((s): s is string => typeof s === 'string' && !!s.trim()).map((s) => s.trim().slice(0, 24)).slice(0, 20) : [];
  if (!skills.length) return Response.json({ error: 'The team needs at least one skill.' }, { status: 400 });

  const project: Project = { title: typeof p.title === 'string' ? p.title.trim().slice(0, 120) : '', description, startDate: p.startDate, deadline: p.deadline };

  const tasks = await askGemini(project, skills);
  if (tasks) return Response.json({ tasks, source: 'gemini' });
  return Response.json({ tasks: templateTasks(project, skills), source: 'template', notice: FALLBACK_NOTICE });
}
