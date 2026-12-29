import mou from './mou'
import {access} from '../data/permissions'
import employment from "./employment"
import parts from './parts'
export async function GET(req?:Request){
 const a=await access(req)
 if(a&&req&&new URL(req.url).searchParams.has('employment'))return Response.json(employment,{headers:{'Cache-Control':'private, no-store'}})
 if(a&&(a.admin||a.grants.Templates||a.grants['Sales documents'])&&req&&new URL(req.url).searchParams.has('mou'))return Response.json(mou,{headers:{'Cache-Control':'private, no-store'}})
 if(a&&(a.admin||a.role==='HR'||a.grants.Templates||a.grants['Sales documents'])&&req&&new URL(req.url).searchParams.has('plain'))return Response.json({logo:parts.logo,foot:parts.foot},{headers:{'Cache-Control':'private, no-store'}})
 if(!a?.grants['Sales documents'])return new Response(null,{status:403})
 return Response.json({...parts,gstSign:a.founder?parts.gstSign:undefined,signature:a.founder?parts.signature:undefined},{headers:{'Cache-Control':'private, no-store'}})
}
