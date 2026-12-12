import {createHash} from 'node:crypto';
import {lstat,readFile,writeFile} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {basename,join} from 'node:path';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const clean = (s,n) => typeof s==='string' && s.length<=n && !/[\x00\u202a-\u202e\u2066-\u2069]|[\ud800-\udfff]/u.test(s);
const isHash = s => typeof s==='string' && /^[0-9a-f]{64}$/.test(s);
const exact = (d,keys) => d && typeof d==='object' && Object.keys(d).length===keys.length && keys.every(k=>Object.hasOwn(d,k));
function ensure(ok){if(!ok)throw Error('Invalid decision file or input. Use distinct file names.')}
export function validate(d) {
  ensure(exact(d,['format','decision','reason','recorded','previous','files']) && d.format==='decision-files/1');
  ensure(clean(d.decision,220)&&d.decision.trim()&&clean(d.reason,1600));
  ensure(typeof d.recorded==='string'&&d.recorded.length===24&&new Date(d.recorded).toISOString()===d.recorded);
  ensure(d.previous===null||isHash(d.previous));
  ensure(Array.isArray(d.files)&&d.files.length>0&&d.files.length<=99);
  const seen=new Set();
  for(const f of d.files){
    ensure(exact(f,['name','bytes','sha256'])&&clean(f.name,512)&&f.name&&!seen.has(f.name)&&Number.isSafeInteger(f.bytes)&&f.bytes>=0&&isHash(f.sha256));
    seen.add(f.name);
  }
  return d;
}
export async function describe(path){
  ensure((await lstat(path)).isFile());
  const hash=createHash('sha256');let bytes=0;
  for await(const block of createReadStream(path)){bytes+=block.length;hash.update(block)}
  return {name:basename(path),bytes,sha256:hash.digest('hex')};
}
export async function readIndex(path){
  const s=await lstat(path);ensure(s.isFile()&&s.size<=1048576);
  const raw=await readFile(path);
  return {item:validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw))),sha256:digest(raw)};
}
export function indexOfFiles(files,decision,reason='',previous=null){
  return validate({format:'decision-files/1',decision:decision.trim(),reason:reason.trim(),recorded:new Date().toISOString(),previous,files});
}
export async function build(paths,decision,reason='',previous=null){
  ensure(Array.isArray(paths)&&paths.length>0&&paths.length<=99);
  const files=[];
  for(const path of paths)files.push(await describe(path));
  return indexOfFiles(files,decision,reason,previous===null?null:(await readIndex(previous)).sha256);
}
export const encode = item => JSON.stringify(validate(item),null,2)+'\n';
export function filename(item){return 'D-'+digest(encode(item)).slice(0,12).toUpperCase()+'.json'}
export async function save(item,dir='.'){
  const target=join(dir,filename(item));
  await writeFile(target,encode(item),{flag:'wx',mode:0o600});
  return target;
}
export function compareList(item,observed){
  validate(item);
  const left=new Map(observed.map(f=>[f.name,f]));
  ensure(left.size===observed.length);
  const rows=item.files.map(({name,bytes,sha256})=>{
    const f=left.get(name);left.delete(name);
    return {name,status:!f?'missing':f.bytes===bytes&&f.sha256===sha256?'match':'changed'};
  });
  return rows.concat([...left.keys()].map(name=>({name,status:'extra'})));
}
export async function compare(item,paths){
  const files=[];for(const path of paths)files.push(await describe(path));
  return compareList(item,files);
}
