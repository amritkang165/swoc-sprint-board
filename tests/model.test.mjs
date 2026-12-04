import test from 'node:test';
import assert from 'node:assert/strict';
import { dateKey, offsetDate, validDate, safeLink, normalizeTask, parseBoard, mergeTasks, matchesView } from '../dist/model.js';
const task = { id:'one',title:'Read a README',project:'SWoC',status:'todo',priority:'high',due:'2026-12-04',notes:'Explore',link:'https://github.com/datazip-inc/olake-go' };
test('calendar dates reject impossible days, handle leap years and month boundaries', () => {
  assert.equal(validDate('2026-02-29'),false); assert.equal(validDate('2028-02-29'),true);
  assert.equal(validDate('2026-13-01'),false); assert.equal(offsetDate(1,new Date(2026,11,31,12)),'2027-01-01');
  assert.equal(dateKey(new Date(2026,11,4,23,59)),'2026-12-04');
});
test('today, overdue and next-seven-days exclude completed tasks and undated tasks', () => {
  const today = '2026-12-04'; assert.ok(matchesView(task,'today',today));
  assert.equal(matchesView({...task,status:'done'},'overdue','2026-12-05'),false);
  assert.equal(matchesView({...task,due:''},'week',today),false);
  assert.ok(matchesView({...task,due:'2026-12-10'},'week',today));
  assert.equal(matchesView({...task,due:'2026-12-11'},'week',today),false);
  assert.equal(matchesView({...task,due:'2026-12-03'},'week',today),false);
});
test('imports reject unsafe links, malformed tasks and duplicate IDs before any merge', () => {
  const pack = tasks => JSON.stringify({version:1,tasks});
  assert.throws(() => parseBoard(pack([task,{...task,id:'two',link:'javascript:alert(1)'}])),/http/);
  assert.throws(() => parseBoard(pack([task,task])),/duplicate/);
  assert.throws(() => parseBoard(pack([{...task,due:'2026-02-30'}])),/date/);
  assert.throws(() => parseBoard(pack([{...task,status:'unknown'}])),/status/);
  assert.throws(() => parseBoard('{'),/JSON/); assert.throws(() => parseBoard('{"version":2,"tasks":[]}'),/version/);
  assert.equal(safeLink('data:text/html,test'),''); assert.equal(safeLink('file:///etc/passwd'),'');
});
test('export round trips preserve data and merge never overwrites existing work', () => {
  const incoming = parseBoard(JSON.stringify({version:1,tasks:[task]}));
  assert.deepEqual(incoming,[task]);
  assert.deepEqual(mergeTasks([task],[{...task,title:'Old copy'},{...task,id:'two'}]),[task,{...task,id:'two'}]);
  assert.equal(normalizeTask({...task,title:'  A useful task  '}).title,'A useful task');
});
