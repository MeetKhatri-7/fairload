export const DEFAULT_SKILLS = ['Coding', 'Design', 'Research', 'Writing', 'Presentation', 'Testing'] as const;

export type Skill = string;
export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'doing' | 'done';

export interface Member {
  id: string;
  name: string;
  role: string;
  isLeader: boolean;
  /** 0–5 per skill; a missing skill counts as 0. */
  skills: Record<Skill, number>;
  hoursPerDay: number;
  /** ISO dates (YYYY-MM-DD) the member cannot work. */
  unavailable: string[];
}

export interface Project {
  title: string;
  description: string;
  startDate: string;
  deadline: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  skill: Skill;
  estimatedHours: number;
  priority: Priority;
  dependsOn: string[];
  assigneeId: string | null;
  status: TaskStatus;
  reason: string;
}

export type RiskStatus = 'on-track' | 'at-risk' | 'will-miss';

export interface Risk {
  status: RiskStatus;
  reason: string;
}

export interface Move {
  taskId: string;
  taskTitle: string;
  hours: number;
  fromId: string | null;
  toId: string | null;
}

export interface ChangeSummary {
  moves: Move[];
  riskBefore: RiskStatus;
  riskAfter: RiskStatus;
  note: string;
}

export interface Workspace {
  version: 1;
  teamName: string;
  skills: Skill[];
  members: Member[];
  project: Project;
  tasks: Task[];
  lastChange: ChangeSummary | null;
  aiSource: 'gemini' | 'template' | null;
  /** Set on the built-in demo team, which is rebuilt for today's date on a new day. */
  isDemo?: boolean;
}

export interface MemberLoad {
  memberId: string;
  capacity: number;
  assigned: number;
  remaining: number;
  ratio: number;
  level: 'ok' | 'near' | 'over';
}
