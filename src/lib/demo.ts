import { addDays } from './dates';
import { assignAll } from './engine/assign';
import { DEFAULT_SKILLS, type Member, type Priority, type Skill, type Task, type Workspace } from './types';

const member = (id: string, name: string, role: string, hoursPerDay: number, skills: Record<Skill, number>, isLeader = false): Member => ({
  id, name, role, hoursPerDay, skills, isLeader, unavailable: [],
});

const task = (id: string, title: string, skill: Skill, estimatedHours: number, priority: Priority, dependsOn: string[] = [], description = ''): Task => ({
  id, title, description, skill, estimatedHours, priority, dependsOn, assigneeId: null, status: 'todo', reason: '',
});

/** A hand-written sample team so a first-time visitor sees a full, working plan. Names are fictional. */
export function createDemoWorkspace(today: string): Workspace {
  const members = [
    member('meera', 'Meera', 'Team lead', 2, { Research: 4, Presentation: 4, Writing: 3 }, true),
    member('arjun', 'Arjun', 'Developer', 3, { Coding: 5, Testing: 3 }),
    member('riya', 'Riya', 'Designer', 3, { Design: 5, Coding: 2, Presentation: 2 }),
    member('kabir', 'Kabir', 'Developer', 3, { Coding: 3, Testing: 4, Writing: 2 }),
    member('zoya', 'Zoya', 'Researcher', 2, { Writing: 5, Research: 4, Presentation: 3 }),
  ];

  const tasks = [
    task('t1', 'Survey students and teachers about energy habits', 'Research', 4, 'high'),
    task('t2', 'Collect school electricity bills and meter readings', 'Research', 3, 'high'),
    task('t3', 'Analyse the data and find the top 5 waste areas', 'Research', 4, 'high', ['t1', 't2']),
    task('t4', 'Design the site layout and wireframes', 'Design', 5, 'high'),
    task('t5', 'Create the visual style, logo and icons', 'Design', 4, 'medium', ['t4']),
    task('t6', 'Set up the project and database', 'Coding', 3, 'high'),
    task('t7', 'Build the energy dashboard with charts', 'Coding', 8, 'high', ['t4', 't6']),
    task('t8', 'Build the saving-tips page and classroom pledge form', 'Coding', 6, 'medium', ['t5', 't6']),
    task('t9', 'Build the class-vs-class leaderboard', 'Coding', 6, 'medium', ['t7']),
    task('t10', 'Write the saving tips and page text', 'Writing', 5, 'medium', ['t3']),
    task('t11', 'Test on phones and fix bugs', 'Testing', 5, 'medium', ['t7', 't8']),
    task('t12', 'Write the project report', 'Writing', 6, 'high', ['t3']),
    task('t13', 'Make the presentation slides', 'Presentation', 5, 'medium', ['t12']),
    task('t14', 'Rehearse the science-fair demo', 'Presentation', 3, 'low', ['t13']),
  ];

  const ws: Workspace = {
    version: 1,
    teamName: 'Team Nova',
    skills: [...DEFAULT_SKILLS],
    members,
    project: {
      title: 'EcoWatt — help our school cut electricity use',
      description:
        'For the Grade 12 science fair, we are building a website that shows how much electricity each part of our school uses. ' +
        'It will have a live dashboard, saving tips, a pledge form for each classroom and a class-vs-class leaderboard. ' +
        'We also need a short research report and a presentation for the judges.',
      startDate: today,
      deadline: addDays(today, 10),
    },
    tasks,
    lastChange: null,
    aiSource: 'template',
    isDemo: true,
  };
  return { ...ws, tasks: assignAll(ws, today) };
}

/** A blank workspace for a leader who wants to plan their own team. */
export function emptyWorkspace(today: string): Workspace {
  return {
    version: 1,
    teamName: 'My team',
    skills: [...DEFAULT_SKILLS],
    members: [],
    project: { title: '', description: '', startDate: today, deadline: addDays(today, 14) },
    tasks: [],
    lastChange: null,
    aiSource: null,
  };
}
