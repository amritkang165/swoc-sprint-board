export const STATUSES = ['todo', 'doing', 'done'];
export const PRIORITIES = ['low', 'medium', 'high'];
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function offsetDate(days, from = new Date()) {
  const d = new Date(from); d.setDate(d.getDate() + days); return dateKey(d);
}
export function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T12:00:00');
  return !Number.isNaN(d.getTime()) && dateKey(d) === value;
}
export function safeLink(value = '') {
  if (!value) return '';
  try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
}
export function normalizeTask(task) {
  if (!task || typeof task !== 'object' || Array.isArray(task)) throw new Error('Each task must be an object.');
  const string = (key, limit) => {
    if (typeof task[key] !== 'string' || task[key].length > limit) throw new Error(`Invalid task ${key}.`);
    return task[key].trim();
  };
  const id = string('id', 100), title = string('title', 160), project = string('project', 60);
  if (!id || !title || !project) throw new Error('Every task needs an ID, title, and project.');
  if (!STATUSES.includes(task.status) || !PRIORITIES.includes(task.priority)) throw new Error('Invalid task status or priority.');
  if (task.due !== '' && (typeof task.due !== 'string' || !validDate(task.due))) throw new Error('Invalid due date.');
  if (typeof task.notes !== 'string' || task.notes.length > 2000) throw new Error('Invalid task notes.');
  if (typeof task.link !== 'string' || task.link.length > 2000 || (task.link && !safeLink(task.link))) throw new Error('Links must start with http:// or https://.');
  return { id, title, project, status: task.status, priority: task.priority, due: task.due, notes: task.notes.trim(), link: safeLink(task.link) };
}
export function parseBoard(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
  if (!data || data.version !== 1 || !Array.isArray(data.tasks)) throw new Error('Choose a Sprint Board export (version 1).');
  if (data.tasks.length > 5000) throw new Error('A board can contain up to 5,000 tasks.');
  const tasks = data.tasks.map(normalizeTask);
  if (new Set(tasks.map(t => t.id)).size !== tasks.length) throw new Error('The file contains duplicate task IDs.');
  return tasks;
}
export function mergeTasks(current, incoming) {
  const map = new Map(current.map(t => [t.id, t]));
  incoming.forEach(t => { if (!map.has(t.id)) map.set(t.id, t); });
  if (map.size > 5000) throw new Error('A board can contain up to 5,000 tasks.');
  return [...map.values()];
}
export function matchesView(task, view, today = dateKey()) {
  if (view === 'done') return task.status === 'done';
  if (view === 'today') return task.status !== 'done' && task.due === today;
  if (view === 'week') return task.status !== 'done' && task.due >= today && task.due <= offsetDate(6, new Date(today + 'T12:00:00'));
  if (view === 'overdue') return task.status !== 'done' && !!task.due && task.due < today;
  return true;
}
export function demoTasks() {
  return [
    { id: 'demo-1', title: 'Find your first open-source project', project: 'SWoC', status: 'todo', priority: 'high', due: offsetDate(0), notes: 'Browse a README, explore the code, and find something that makes you curious.', link: 'https://github.com/datazip-inc/olake-go' },
    { id: 'demo-2', title: 'Map out the S3 discovery flow', project: 'OLake', status: 'doing', priority: 'medium', due: offsetDate(1), notes: 'Follow configuration validation, file listing, and stream grouping. Exploration only for onboarding.', link: 'https://github.com/datazip-inc/olake-go/tree/master/drivers/s3' },
    { id: 'demo-3', title: 'Explore Iceberg table maintenance', project: 'OLake', status: 'todo', priority: 'low', due: offsetDate(4), notes: 'Understand why small files need compaction and how Fusion schedules the work.', link: 'https://github.com/datazip-inc/olake-fusion' },
    { id: 'demo-4', title: 'Pick a tiny problem worth solving', project: 'Codex challenge', status: 'done', priority: 'medium', due: offsetDate(-1), notes: 'Start with the smallest version someone else can actually try.', link: '' },
    { id: 'demo-5', title: 'Capture the build process', project: 'Codex challenge', status: 'doing', priority: 'high', due: offsetDate(2), notes: 'Take a screenshot showing your real Codex session. Crop out private information.', link: '' },
    { id: 'demo-6', title: 'Plan this week with your study group', project: 'Study group', status: 'todo', priority: 'medium', due: offsetDate(-1), notes: 'Export your board and share the JSON file so everyone has a starting point.', link: '' },
  ];
}
