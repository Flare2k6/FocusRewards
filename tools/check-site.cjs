/* Local checks for references, ranges, media format and concurrent-file preservation. */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const paths=[];for(const dir of ['','pages','studio'])for(const name of fs.readdirSync(path.join(root,dir)))if(/\.html$/.test(name))paths.push(path.join(root,dir,name));
const missing=[];
for(const file of paths){const html=fs.readFileSync(file,'utf8');for(const m of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){if(/^(?:https?:|#|mailto:|data:)/.test(m[1]))continue;const target=path.resolve(path.dirname(file),m[1].split('#')[0].split('?')[0]);if(!fs.existsSync(target))missing.push({file:path.relative(root,file),target:m[1]});}}
assert.deepEqual(missing,[]);
const mp4=fs.readFileSync(path.join(root,'assets/animations/parent-support/parent-support.mp4'));
assert(mp4.includes(Buffer.from('avc1')));assert(mp4.indexOf(Buffer.from('moov'))<mp4.indexOf(Buffer.from('mdat')));assert(mp4.length<2_000_000);
const baselinePath=path.join(root,'docs/parent-support-backup-2026-12-04/baseline-sha256.json');
const baseline=fs.existsSync(baselinePath)?JSON.parse(fs.readFileSync(baselinePath)):[];
const crypto=require('node:crypto');const modified=baseline.filter(e=>fs.existsSync(e.Path)&&crypto.createHash('sha256').update(fs.readFileSync(e.Path)).digest('hex').toUpperCase()!==e.Hash).map(e=>path.relative(root,e.Path));
const expected=['index.html','pages/demo.html','pages/parents.html','tools/build-release.cjs'];assert(modified.every(p=>expected.includes(p.replaceAll('\\','/')))),modified;
function request(url,headers={}){return new Promise((resolve,reject)=>{http.get(url,{headers},r=>{const chunks=[];r.on('data',c=>chunks.push(c));r.on('end',()=>resolve({status:r.statusCode,headers:r.headers,bytes:Buffer.concat(chunks).length}));}).on('error',reject);});}
(async()=>{const base='http://127.0.0.1:4173';const page=await request(base+'/pages/parents.html');assert.equal(page.status,200);const range=await request(base+'/assets/animations/parent-support/parent-support.mp4',{Range:'bytes=0-1023'});assert.equal(range.status,206);assert.equal(range.bytes,1024);const invalid=await request(base+'/assets/animations/parent-support/parent-support.mp4',{Range:'bytes=999999999-'});assert.equal(invalid.status,416);const report={htmlFilesChecked:paths.length,missingReferences:missing,modifiedExistingFiles:modified,unchangedExistingFiles:baseline.length-modified.length,movieBytes:mp4.length,mp4H264:true,fastStart:true,http:{page:page.status,range:range.status,rangeBytes:range.bytes,invalidRange:invalid.status}};fs.writeFileSync(path.join(root,'docs/parent-support-checks.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));})().catch(e=>{console.error(e);process.exitCode=1;});
