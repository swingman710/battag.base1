// Deliberately retain the stable asset ID and reject removal of linked work.
export function equipmentDependencies(rows:{kind:string;data:string}[],id:string,projectId:string){
 return rows.filter(r=>!['panel','project','audit','label-batch','restore'].includes(r.kind)).filter(r=>{const v=JSON.parse(r.data);return v.projectId===projectId&&[v.panelId,v.assetId,v.equipmentId,v.fromId,v.toId,v.fields?.equipmentId].includes(id);});
}
