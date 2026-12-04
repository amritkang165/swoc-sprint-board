import { dateKey, offsetDate, normalizeTask, parseBoard, mergeTasks, matchesView, demoTasks } from './model.js';
const $ = s => document.querySelector(s);
const KEY = 'swoc-sprint-board.v1';
const labels = { all: 'All tasks', today: 'Due today', week: 'Next 7 days', overdue: 'Overdue', done: 'Completed', doing: 'In progress' };
const colors = [['#f0edff','#7055b5'],['#e9f4ff','#3974a5'],['#fff0e6','#a56536'],['#e9f5ef','#3c8065'],['#faebf3','#a4527f']];
let tasks = [], demo = false, view = 'all', project = '', statusFilter = '', editing = null, dragged = null, toastTimer, undoAction;
let storageBlocked = false;
try {
  const stored = localStorage.getItem(KEY);
  if (stored === null) { tasks = demoTasks(); demo = true; }
  else { const data = JSON.parse(stored); tasks = parseBoard(stored); demo = data.demo === true; }
} catch {
  storageBlocked = true;
  $('#storage-warning').textContent = 'Saved data could not be read. This session starts empty and will not overwrite it. Export your work before closing, or clear this site’s storage to start again.';
  $('#storage-warning').hidden = false;
}
const icon = name => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const escape = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function persist() {
  if (storageBlocked) return;
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, demo, tasks })); }
  catch { $('#storage-warning').textContent = 'Your browser could not save this board. Changes work for this session; export a backup before closing.'; $('#storage-warning').hidden = false; }
}
function toast(message, action) {
  clearTimeout(toastTimer); $('#toast span').textContent = message; $('#toast').hidden = false; undoAction = action; $('#undo').hidden = !action;
  toastTimer = setTimeout(() => { $('#toast').hidden = true; undoAction = null; }, action ? 12000 : 6000);
}
$('#undo').onclick = () => { if (undoAction) undoAction(); $('#toast').hidden = true; undoAction = null; };
function commit(message) { persist(); render(); if (message) toast(message); }
function setView(next, selectedProject = '') { view = next; project = selectedProject; statusFilter = ''; render(); }
function dueLabel(task) {
  if (!task.due) return ['No deadline', ''];
  if (task.status === 'done') return [new Date(task.due + 'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}), ''];
  if (task.due < dateKey()) return ['Overdue · ' + new Date(task.due + 'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}), 'late'];
  if (task.due === dateKey()) return ['Today', 'today'];
  if (task.due === offsetDate(1)) return ['Tomorrow', ''];
  return [new Date(task.due + 'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'}), ''];
}
function card(task, allProjects) {
  const [bg, color] = colors[allProjects.indexOf(task.project) % colors.length]; const [due, dueClass] = dueLabel(task);
  return `<article class="task-card ${task.status === 'done' ? 'completed' : ''}" draggable="true" data-id="${escape(task.id)}" aria-label="${escape(task.title)}"><div class="card-top"><span class="project-tag" style="background:${bg};color:${color}">${escape(task.project)}</span><button class="edit-button" data-action="edit" aria-label="Edit ${escape(task.title)}" title="Edit task">···</button></div><h3 class="task-title">${escape(task.title)}</h3><p class="card-notes">${escape(task.notes || 'One small step toward something good.')}</p><div class="card-footer"><span class="due-label ${dueClass}" ${task.due ? `title="${task.due}"` : ''}>${icon('calendar')}${escape(due)}</span><span class="priority ${task.priority}">${task.priority[0].toUpperCase()+task.priority.slice(1)}</span>${task.link ? `<a class="card-icon" href="${escape(task.link)}" target="_blank" rel="noopener noreferrer" aria-label="Open reference for ${escape(task.title)}" title="Open reference">${icon('link')}</a>` : ''}<button class="complete-button" data-action="complete" aria-label="${task.status === 'done' ? 'Reopen' : 'Complete'} ${escape(task.title)}" title="${task.status === 'done' ? 'Move to To do' : 'Mark completed'}">${task.status === 'done' ? icon('check') : ''}</button><button class="delete-button" data-action="delete" aria-label="Delete ${escape(task.title)}" title="Delete task">×</button></div></article>`;
}
function render() {
  const allProjects = [...new Set(tasks.map(t => t.project))].sort((a,b) => a.localeCompare(b));
  const completed = tasks.filter(t => t.status === 'done').length;
  const today = tasks.filter(t => matchesView(t,'today')).length;
  const overdue = tasks.filter(t => matchesView(t,'overdue')).length;
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  $('#stat-total').textContent = tasks.length; $('#stat-doing').textContent = tasks.filter(t => t.status === 'doing').length; $('#stat-today').textContent = today; $('#stat-done').textContent = completed;
  $('#all-count').textContent = tasks.length; $('#today-count').textContent = today || ''; $('#overdue-count').textContent = overdue || '';
  $('#progress-percent').textContent = percent + '%'; $('#progress-bar').style.width = percent + '%'; $('#progress-caption').textContent = `${completed} of ${tasks.length} tasks completed`;
  $('#project-count').textContent = allProjects.length;
  $('#projects').innerHTML = allProjects.map((p,i) => `<button class="nav-item ${project === p ? 'active' : ''}" data-project="${escape(p)}"><i class="project-dot" style="background:${colors[i % colors.length][1]}"></i><span class="project-name">${escape(p)}</span></button>`).join('');
  $('#project-options').innerHTML = allProjects.map(p => `<option value="${escape(p)}"></option>`).join('');
  document.querySelectorAll('[data-view]').forEach(b => { const active = !project && view === b.dataset.view && !statusFilter; b.classList.toggle('active',active); if(active) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current'); });
  $('#breadcrumb').textContent = project || (statusFilter ? 'In progress' : labels[view]);
  $('#board-title').textContent = project || (view === 'all' && !statusFilter ? 'Sprint board' : labels[statusFilter || view]);
  $('#demo-notice').hidden = !demo;
  const search = $('#search').value.trim().toLocaleLowerCase(), priority = $('#priority-filter').value;
  let visible = tasks.filter(t => matchesView(t, view) && (!project || t.project === project) && (!statusFilter || t.status === statusFilter) && (priority === 'all' || t.priority === priority) && (!search || `${t.title} ${t.project} ${t.notes}`.toLocaleLowerCase().includes(search)));
  const sort = $('#sort').value, ranks = { high: 0, medium: 1, low: 2 };
  visible.sort((a,b) => sort === 'priority' ? ranks[a.priority] - ranks[b.priority] || (a.due || '9999').localeCompare(b.due || '9999') : sort === 'title' ? a.title.localeCompare(b.title) : (a.due || '9999').localeCompare(b.due || '9999') || ranks[a.priority] - ranks[b.priority]);
  const filtered = !!(search || project || view !== 'all' || statusFilter || priority !== 'all');
  $('#active-filter').hidden = !filtered; $('#active-filter span').textContent = `${visible.length} of ${tasks.length} tasks shown`;
  $('#board-subtitle').textContent = filtered ? 'Showing tasks that match your filters.' : 'Your projects, priorities, and next steps.';
  $('#board').innerHTML = [['todo','To do'],['doing','In progress'],['done','Completed']].map(([status, label]) => {
    const items = visible.filter(t => t.status === status);
    return `<section class="column" data-status="${status}" aria-label="${label}"><div class="column-header"><span class="status-dot"></span>${label}<span class="column-count">${items.length}</span><button data-add="${status}" aria-label="Add task to ${label}">+</button></div><div class="cards">${items.map(t => card(t,allProjects)).join('') || `<div class="empty-column"><span>${status === 'done' ? '✓' : '✳'}</span>${filtered ? 'No matching tasks here.' : status === 'done' ? 'Your small wins will live here.' : 'A little space for what’s next.'}</div>`}</div><button class="column-add" data-add="${status}">${icon('plus')} Add task</button></section>`;
  }).join('');
}
function openEditor(task, status = 'todo') {
  editing = task?.id || null; const form = $('#task-form'); form.reset(); $('#form-error').textContent = '';
  $('#dialog-title').textContent = task ? 'Edit your task' : 'Add a task';
  for (const [name,value] of Object.entries(task || { project, status, priority: 'medium' })) if (form.elements.namedItem(name)) form.elements.namedItem(name).value = value;
  $('#task-dialog').showModal(); form.elements.title.focus();
}
$('#task-form').onsubmit = event => {
  event.preventDefault();
  try {
    if (!editing && tasks.length >= 5000) throw new Error('Your board has reached the 5,000-task limit.');
    const task = normalizeTask({ ...Object.fromEntries(new FormData(event.target)), id: editing || crypto.randomUUID() });
    if (editing) tasks = tasks.map(t => t.id === editing ? task : t); else tasks.push(task);
    $('#task-dialog').close(); commit(editing ? 'Task updated.' : 'Your next step is on the board.');
  } catch (e) { $('#form-error').textContent = e.message; }
};
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => $('#' + b.dataset.close).close());
$('#add-task').onclick = () => openEditor(null, statusFilter || (view === 'done' ? 'done' : 'todo'));
$('#views').onclick = e => { const b = e.target.closest('[data-view]'); if(b) setView(b.dataset.view); };
$('#projects').onclick = e => { const b = e.target.closest('[data-project]'); if(b) setView('all',b.dataset.project); };
document.querySelectorAll('[data-stat]').forEach(b => b.onclick = () => { if (b.dataset.stat === 'doing') { view = 'all'; project = ''; statusFilter = 'doing'; render(); } else setView(b.dataset.stat); });
$('#search').oninput = render; $('#priority-filter').onchange = render; $('#sort').onchange = render;
$('#clear-filters').onclick = () => { $('#search').value = ''; $('#priority-filter').value = 'all'; setView('all'); };
$('#board').onclick = e => {
  const add = e.target.closest('[data-add]'); if(add) { openEditor(null,add.dataset.add); return; }
  const button = e.target.closest('[data-action]'), element = e.target.closest('[data-id]'); if(!button || !element) return;
  const task = tasks.find(t => t.id === element.dataset.id); if(!task) return;
  if(button.dataset.action === 'edit') openEditor(task);
  if(button.dataset.action === 'complete') { task.status = task.status === 'done' ? 'todo' : 'done'; commit(task.status === 'done' ? 'One more small win. Nice work!' : 'Task reopened.'); }
  if(button.dataset.action === 'delete') {
    const index = tasks.indexOf(task); tasks.splice(index,1); persist(); render();
    toast('Task deleted.', () => { if (tasks.length >= 5000 || tasks.some(t => t.id === task.id)) { toast('This task is already restored, or the board is full.'); return; } tasks.splice(index,0,task); commit('Task restored.'); });
  }
};
$('#board').ondragstart = e => { const card = e.target.closest('[data-id]'); if(!card) return; dragged = card.dataset.id; e.dataTransfer.setData('text/plain',dragged); e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); };
$('#board').ondragover = e => { const column = e.target.closest('.column'); if(column && dragged) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; column.classList.add('dragover'); } };
$('#board').ondragleave = e => { const c = e.target.closest('.column'); if(c && !c.contains(e.relatedTarget)) c.classList.remove('dragover'); };
$('#board').ondrop = e => { const column = e.target.closest('.column'); if(!column || !dragged) return; e.preventDefault(); const task = tasks.find(t => t.id === dragged); if(task) { task.status = column.dataset.status; commit('Task moved.'); } dragged = null; };
$('#board').ondragend = () => { dragged = null; document.querySelectorAll('.dragover,.dragging').forEach(el => el.classList.remove('dragover','dragging')); };
function confirmAction(title,copy,actionLabel,action) {
  $('#confirm-title').textContent = title; $('#confirm-copy').textContent = copy; $('#confirm-action').textContent = actionLabel;
  $('#confirm-dialog').onclose = () => { if ($('#confirm-dialog').returnValue === 'confirm') action(); };
  $('#confirm-dialog').returnValue = ''; $('#confirm-dialog').showModal();
}
$('#start-fresh').onclick = () => confirmAction('Make this board yours?', 'This removes only the example tasks. Any tasks you added will stay on your board.', 'Start fresh', () => { tasks = tasks.filter(t => !/^demo-[1-6]$/.test(t.id)); demo = false; commit('A fresh start. Add your first task.'); });
$('#export').onclick = () => {
  const blob = new Blob([JSON.stringify({ version:1, demo, exportedAt:new Date().toISOString(), tasks },null,2)],{ type:'application/json' });
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = `sprint-board-${dateKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000); toast('Board exported. Share the JSON file with your group.');
};
$('#import').onclick = () => $('#import-file').click();
$('#import-file').onchange = async e => {
  const file = e.target.files[0]; if(!file) return;
  try {
    if(file.size > 2 * 1024 * 1024) throw new Error('Choose a JSON file smaller than 2 MB.');
    const incoming = parseBoard(await file.text());
    confirmAction('Import this board?', `Add up to ${incoming.length} tasks to your board. Existing tasks stay unchanged; matching task IDs are skipped.`, 'Import tasks', () => {
      try { const merged = mergeTasks(tasks,incoming), added = merged.length - tasks.length; tasks = merged; commit(`${added} task${added === 1 ? '' : 's'} imported.`); } catch(err) { toast(err.message); }
    });
  } catch(err) { toast(err.message); }
  finally { e.target.value = ''; }
};
document.addEventListener('keydown', e => { if(e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName) && !document.querySelector('dialog[open]')) { e.preventDefault(); $('#search').focus(); } });
window.addEventListener('storage',e => { if(e.key === KEY) toast('This board changed in another tab. Reload to see its latest version.'); });
let lastDay = dateKey();
setInterval(() => { const now = dateKey(); if(now !== lastDay) { lastDay = now; updateDate(); render(); } },60000);
function updateDate() { $('#current-date').textContent = new Date().toLocaleDateString(undefined,{ weekday:'short',month:'short',day:'numeric' }); }
updateDate(); render(); if(demo) persist();
