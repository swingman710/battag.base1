import {rpc} from './supabase-server';
import {Actor} from './quality';
export type StoredRow={id:string;kind:string;data:string};
export async function readRows(includeAudit=false):Promise<StoredRow[]>{return rpc<StoredRow[]>('qaqc_read_rows',{include_audit:includeAudit});}
export type Mutation={kind:string;item:any;previous?:any;requireUnlinked?:boolean};
export function buildMutation(m:Mutation,actor:Actor){
 const {kind,item,previous}=m;const expected=previous?.revision||0;
 if((item.revision||0)!==expected)throw Error('CONFLICT: This record changed. Your device copy is kept; refresh and compare it before retrying.');
 const data={...item,revision:expected+1,createdBy:previous?previous.createdBy:actor.id,updatedBy:actor.id,updatedAt:new Date().toISOString()};delete data._local;
 const audit={id:crypto.randomUUID(),projectId:kind==='project'?item.id:item.projectId,recordId:item.id,recordKind:kind,revision:data.revision,at:data.updatedAt,actor:{id:actor.id,email:actor.email,name:actor.name},before:previous||null,after:data};
 // Recheck linked asset state at write time (see supabase/migrations/002) to reject stale requests after removal.
 const linked_ids=kind==='panel'||kind==='project'||kind==='audit'?[]:[...new Set([item.panelId,item.assetId,item.equipmentId,item.fromId,item.toId,item.fields?.equipmentId].filter(Boolean))];
 return {data,write:{id:kind+':'+item.id,kind,data:JSON.stringify(data),expected:previous?expected:null,...(m.requireUnlinked?{unlinked:{projectId:item.projectId,id:item.id}}:{}),...(linked_ids.length?{linked_ids}:{}),audit:{id:'audit:'+audit.id,kind:'audit',data:JSON.stringify(audit)}}};
}
export async function commitMutations(mutations:Mutation[],actor:Actor){const built=mutations.map(m=>buildMutation(m,actor));await rpc('qaqc_commit',{writes:built.map(b=>b.write)});return built.map((b,i)=>({kind:mutations[i].kind,...b.data}));}
export async function restoreRows(rows:StoredRow[]){await rpc('qaqc_restore',{rows});}
export async function insertDelivery(row:StoredRow){await rpc('qaqc_insert_delivery',{row_data:row});}
