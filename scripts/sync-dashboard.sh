#!/usr/bin/env bash
# Turns team/status.json into the row documents the owner's dashboard reads, as team/dashboard-ops.json.
# The lead then writes those ops to the dashboard's store (db_write batch). Rows live under data/team/*.
set -euo pipefail
cd "$(dirname "$0")/.."
node -e "
const s=require('./team/status.json');
const ops=[];
const set=(path,data)=>ops.push({op:'set',path,data});
set('data/team/summary/current',{team:s.team,updated_at:s.updated_at,sprint:s.sprint,headline:s.headline,next_milestone:s.next_milestone});
for (const [role,r] of Object.entries(s.roles)) set('data/team/roles/'+role,{role,...r});
for (const t of s.tasks) set('data/team/tasks/'+t.id,t);
for (const b of s.bugs) set('data/team/bugs/'+b.id,b);
for (const r of s.releases) set('data/team/releases/'+r.id,r);
for (const i of s.incidents) set('data/team/incidents/'+i.id,i);
set('data/team/health/current',s.health);
require('fs').writeFileSync('team/dashboard-ops.json',JSON.stringify(ops,null,1));
console.log('wrote team/dashboard-ops.json with',ops.length,'ops');
"
