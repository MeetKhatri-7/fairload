import { GoogleGenAI } from '@google/genai';
import { buildPrompt, RESPONSE_SCHEMA, SYSTEM_INSTRUCTION } from '@/lib/ai/prompt';
import { parseTasks } from '@/lib/ai/parse';
import { templateTasks } from '@/lib/ai/template';
import type { Project, Skill, Task } from '@/lib/types';

const DEFAULT_MODEL = 'gemini-3.8-flash';
const TIMEOUT_MS = 25_000;
const FALLBACK_NOTICE = 'AI was unavailable, so a starter plan was used. You can edit every task.';

export const maxDuration = 30;

function isIsoDate(v: unknown): v is string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

async function askGemini(project: Project, skills: Skill[]): Promise<Task[] | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const ai = new GoogleGenAI({ apiKey });
  const call = ai.interactions.create({
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    system_instruction: SYSTEM_INSTRUCTION,
    input: buildPrompt(project, skills),
    response_format: { type: 'text', mime_type: 'application/json', schema: RESPONSE_SCHEMA },
  } as Parameters<typeof ai.interactions.create>[0]);
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Gemini timed out')), TIMEOUT_MS));
  const result = await Promise.race([call, timeout]);
  const text = (result as { output_text?: string }).output_text;
  return text ? parseTasks(JSON.parse(text), skills) : null;
}

export async function POST(request: Request) {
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
  const skills = Array.isArray(body.skills) ? body.skills.filter((s): s is string => typeof s === 'string' && !!s.trim()).slice(0, 20) : [];
  if (!skills.length) return Response.json({ error: 'The team needs at least one skill.' }, { status: 400 });

  const project: Project = { title: typeof p.title === 'string' ? p.title.trim().slice(0, 120) : '', description, startDate: p.startDate, deadline: p.deadline };

  try {
    const tasks = await askGemini(project, skills);
    if (tasks) return Response.json({ tasks, source: 'gemini' });
  } catch (err) {
    console.error('[breakdown] Gemini failed:', err instanceof Error ? err.message : err);
  }
  return Response.json({ tasks: templateTasks(project, skills), source: 'template', notice: FALLBACK_NOTICE });
}
