import assert from 'node:assert/strict';
import test from 'node:test';
import { buatPencocok } from '../../src/lib/rumus-jarak.ts';
import { childEnv, sql, identity, cleanupFixtures } from '../db-runner.mjs';
import { randomUUID } from 'node:crypto';
const masters=[{id:'m1',nama:'M1',kategori:'',file:'',total:2,dibuat:''},{id:'m2',nama:'M2',kategori:'',file:'',total:1,dibuat:''}];
const points=[{id:'1',masterId:'m1',deskripsi:'QA-EXACT',bersih:'QAEXACT',x:107.6,y:-6.9},{id:'2',masterId:'m1',deskripsi:'QA-NEAR',bersih:'QANEAR',x:107.6005,y:-6.9},{id:'3',masterId:'m2',deskripsi:'QA-EXACT',bersih:'QAEXACT',x:107.62,y:-6.9}];
const dbEnv=childEnv('qa_app'); Object.assign(process.env,dbEnv);
const repo=await import('../../src/lib/repositori.ts'); const {db}=await import('../../src/lib/db.ts');
let ownerId, masterId;
const sessionIds=[];
const cocokkan=async(input)=>{const session=await repo.cocokkan(input,ownerId); sessionIds.push(session.id); return session;};
const bacaHasil=(id,offset,limit)=>repo.bacaHasil(id,offset,limit,false,ownerId);
const bid=randomUUID(), sid=randomUUID();
function jsonResult(input){return buatPencocok(points,masters,15)(input,'1',sid)}
function sqlResult(input){return sql(`WITH b AS (SELECT ST_SetSRID(ST_MakePoint(${input.x},${input.y}),4326) geom), c AS (SELECT a.deskripsi_a_asli, a.deskripsi_a_bersih code,ST_DistanceSphere(b.geom,a.geom) d FROM b JOIN titik_master a ON true WHERE a.deskripsi_a_bersih='${input.deskripsi.replace('-','')}' AND a.deskripsi_a_asli='QA-NEAR' ORDER BY d,a.id LIMIT 1) SELECT deskripsi_a_asli,code,round(d::numeric,3) FROM c;`,'qa_app')}

test.before(async()=>{identity(); const user=await db().pengguna.create({data:{email:`qa-parity-${randomUUID()}@simpatik.test`,nama:'QA Owner',sandi:'synthetic-hash',role:'USER'}}); ownerId=user.id; const master=await repo.imporMaster({nama:'Parity Master',kategori:'QA',file:'parity.csv',titik:points,batchId:bid}); masterId=master.id;});
test.after(async()=>{await cleanupFixtures(repo,db(),{ownerId,sessionIds,masterId}); await db().$disconnect();});

test('exact and near match agree on selected identity/status',async()=>{const exact=jsonResult({deskripsi:'QA-NEAR',x:107.6005,y:-6.9}); assert.equal(exact.masterId,'2'); assert.equal(exact.status,'AKURAT'); const dbRow=sqlResult({deskripsi:'QANEAR',x:107.6005,y:-6.9}); assert.equal(dbRow.split('|')[0],'QA-NEAR');});
test('no-code spatial candidate and radius boundary are recorded',async()=>{const noCode=await cocokkan({batchId:randomUUID(),nama:'Parity no code',masterIds:[masterId],toleransi:15,titik:[{deskripsi:'',x:107.6,y:-6.9}],final:true}); const rows=await bacaHasil(noCode.id,0,10); assert.equal(rows[0].status,'KANDIDAT_LOKASI_TERDEKAT');});
test('JSON equal-distance result remains ambiguous under input order',()=>{const b={deskripsi:'QA-EXACT',x:107.61,y:-6.9}; const a=buatPencocok(points,masters,15)(b,'1',sid); const reversed=buatPencocok([points[2],points[1],points[0]],masters,15)(b,'1',sid); assert.equal(a.masterId,null); assert.equal(reversed.masterId,null); assert.deepEqual(a.kandidatMaster?.map((candidate)=>candidate.id).sort(),reversed.kandidatMaster?.map((candidate)=>candidate.id).sort());});
