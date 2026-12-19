import { DEFAULT_SKILLS, type Member, type Task, type Workspace } from '@/lib/types';

export function makeMember(p: Partial<Member> = {}): Member {
  return { id: 'm1', name: 'Member', role: '', isLeader: false, skills: {}, hoursPerDay: 3, unavailable: [], ...p };
}

export function makeTask(p: Partial<Task> = {}): Task {
  return {
    id: 't1', title: 'Task', description: '', skill: 'Coding', estimatedHours: 2, priority: 'medium',
    dependsOn: [], assigneeId: null, status: 'todo', reason: '', ...p,
  };
}

export function makeWs(p: Partial<Workspace> = {}): Workspace {
  return {
    version: 1, teamName: 'Test Team', skills: [...DEFAULT_SKILLS], members: [],
    project: { title: 'P', description: 'D', startDate: '2026-12-19', deadline: '2026-12-24' },
    tasks: [], lastChange: null, aiSource: null, ...p,
  };
}
