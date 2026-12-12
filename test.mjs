import test from 'node:test';
import assert from 'node:assert/strict';
import {build,encode,compare,readIndex,save} from './index.js';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
const files=['examples/brief.txt','examples/review.txt'];
test('prepare, compare and link',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'decision-'));
  try{
    const record=await build(files,'Recheck');
    const path=await save(record,dir);
    await assert.rejects(save(record,dir));
    const prior=await readIndex(path);
    assert.deepEqual(record,prior.item);
    assert.equal((await build(files,'Review','',path)).previous,prior.sha256);
    const changed=join(dir,'brief.txt');
    await writeFile(changed,'changed');
    assert.deepEqual((await compare(record,[changed,path])).map(x=>x.status),['changed','missing','extra']);
    await assert.rejects(build([...files,...files],'Duplicate'));
  }finally{await rm(dir,{recursive:true,force:true})}
});
test('MCP stdio client',async()=>{
 const client=new Client({name:'test',version:'1.0.0'});
 await client.connect(new StdioClientTransport({command:process.execPath,args:process.env.MCP_BUNDLE?[process.env.MCP_BUNDLE,...files]:[resolve('cli.js'),'mcp',...files]}));
 try{
  assert.equal((await client.listTools()).tools.length,3);
  const call=async(name,args={})=>JSON.parse((await client.callTool({name,arguments:args})).content[0].text);
  assert.equal((await call('list_inputs')).files.length,2);
  const record=await call('prepare_decision',{decision:'Hold'});
  assert.equal(record.independent_date,false);
  assert.deepEqual((await call('compare_decision',{index_json:record.json})).results.map(r=>r.status),['match','match']);
  assert.equal(JSON.parse(record.json).files[1].name,'review.txt');
 }finally{await client.close()}
});
