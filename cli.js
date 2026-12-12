#!/usr/bin/env node
import {parseArgs} from 'node:util';
import {build,save,compare,readIndex} from './index.js';
const [cmd,...args]=process.argv.slice(2);
try {
  if(cmd==='mcp'){
    const {serve}=await import('./mcp.js');
    await serve(args);
  }else if(cmd==='prepare'){
    const {values:v,positionals:files}=parseArgs({args,allowPositionals:true,options:{decision:{type:'string'},reason:{type:'string'},previous:{type:'string'}}});
    if(!v.decision)throw Error('Supply --decision and supporting files.');
    console.log(await save(await build(files,v.decision,v.reason,v.previous)));
  }else if(cmd==='compare'){
    const rows=await compare((await readIndex(args[0])).item,args.slice(1));
    console.log(JSON.stringify(rows));if(rows.some(r=>r.status!=='match'))process.exitCode=1;
  }else{
    console.log('timevolt-decisions prepare --decision "..." [--reason "..."] [--previous prior.json] FILE...\ntimevolt-decisions compare INDEX.json FILE...\ntimevolt-decisions mcp [FILE...]');
    if(cmd!=='--help')process.exitCode=2;
  }
}catch(error){console.error(error.message);process.exitCode=2}
