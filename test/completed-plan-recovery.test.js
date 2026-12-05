'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = ['plans-domain.js','plans-storage.js','plans-ui.js','reader.js','navigation.js','dialogs.js','onboarding.js','verse-selection.js','verse-shelf.js','verse-note.js','home.js','read-preview.js','pwa-install.js','app.js'].map(f=>fs.readFileSync(require.resolve('../js/'+f),'utf8')).join('\n');
const helper = source.match(/function recoverCompletedPlans\(\)\s*\{[^}]*\}/);
assert.ok(helper, 'startup recovery helper exists');
assert.match(source, /backfillCumulative\(\);\s*\nrecoverCompletedPlans\(\);/,
  'recovery runs after saved reading state has been migrated/backfilled');

const archived = [];
const context = {
  savedPlans: [{ id: 'a' }, { id: 'b' }],
  archiveIfComplete: id => archived.push(id)
};
vm.runInNewContext(`${helper[0]}; recoverCompletedPlans();`, context);
assert.deepEqual(archived, ['a', 'b']);
console.log('completed-plan recovery tests: OK');
