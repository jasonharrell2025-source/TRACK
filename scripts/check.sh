#!/usr/bin/env bash
# Backbone pre-PR check. Every role runs this before saying a task is done.
set -euo pipefail
cd "$(dirname "$0")/.."
echo "• syntax: frontend modules"
for f in frontend/mock-api.js frontend/src/*.js frontend/src/*/*.js; do node --check "$f"; done
echo "• syntax: backend + qa"
for f in backend/src/*.js qa/load/*.js; do node --check "$f"; done
echo "• backend tests"
node --test backend/tests/*.test.js
echo "• status.json is valid"
node -e "const s=require('./team/status.json'); for (const k of ['team','updated_at','roles','tasks','bugs','releases','incidents','health']) if(!(k in s)) throw new Error('status.json missing '+k); console.log('  ok:', s.tasks.length, 'tasks,', s.bugs.length, 'bugs')"
echo "• spec and mock agree on endpoints"
node -e "
const fs=require('fs');
const spec=fs.readFileSync('docs/api-spec.md','utf8');
const mock=fs.readFileSync('frontend/mock-api.js','utf8');
const inMock=[...mock.matchAll(/method === '([A-Z]+)' && path === '([^']+)'/g)].map(m=>m[1]+' '+m[2]);
const missing=inMock.filter(e=>{const [m,p]=e.split(' ');return !spec.includes('| '+m+' | \`'+p+'\`') && !spec.includes('| '+m+' | \`'+p+'?')});
if(missing.length){console.error('  endpoints in mock-api.js but not in docs/api-spec.md:',missing);process.exit(1)}
console.log('  ok:', inMock.length, 'mock endpoints found in spec');
"
echo "✓ check passed"
