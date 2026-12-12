import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {describe,indexOfFiles,encode,filename,compareList,digest} from './index.js';

export async function serve(paths){
  if(paths.length>99)throw Error('At most 99 startup files.');
  const files=[];
  for(const path of paths)files.push(await describe(path));
  if(files.length)indexOfFiles(files,'Validate snapshot');
  const server=new McpServer({name:'timevolt-decisions',version:'0.1.0'});
  const annotations={readOnlyHint:true,destructiveHint:false,openWorldHint:false};
  const result=data=>({content:[{type:'text',text:JSON.stringify(data)}]});
  function tool(name,description,inputSchema,execute){
    server.registerTool(name,{description,inputSchema,annotations},async input=>{
      try{return result(execute(input))}
      catch{return {...result({error:'Check the decision JSON, fields and selected files.'}),isError:true}}
    });
  }
  tool('list_inputs','List the filenames, sizes and SHA-256 hashes selected by the operator at startup. Restart to refresh. No file contents.',{},()=>({files}));
  tool('prepare_decision','Return local decision JSON for all startup inputs. No file writes, authorization, network calls or timestamp issuance. Save the exact json string as UTF-8.',{
    decision:z.string().min(1).max(220),reason:z.string().max(1600).optional(),previous_sha256:z.string().regex(/^[0-9a-f]{64}$/).optional()
  },({decision,reason,previous_sha256})=>{
    if(!files.length)return {error:'Restart the server with explicit file arguments.'};
    const item=indexOfFiles(files,decision,reason,previous_sha256);
    const json=encode(item);
    return {filename:filename(item),sha256:digest(json),json,independent_date:false};
  });
  tool('compare_decision','Compare supplied decision JSON to the startup file snapshot. Reports missing, changed, extra and matching files. No signature or timestamp verification.',{
    index_json:z.string().min(2).max(1048576)
  },({index_json})=>({results:compareList(JSON.parse(index_json),files),independent_date:false}));
  await server.connect(new StdioServerTransport());
}
