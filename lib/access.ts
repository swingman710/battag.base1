import {verifyUser,cookieValue,ACCESS_COOKIE,isAdmin,stableActorId} from './supabase-auth';
import {headers} from 'next/headers';
import {Actor,roleFor} from './quality';
import {projectView} from './projects';
import {readRows} from './record-store';
// Supabase verifies identity server-side; browser-supplied identity headers are never trusted.
export async function actorFromHeaders(h:Headers):Promise<Actor>{
 const user=await verifyUser(cookieValue(h,ACCESS_COOKIE));if(!user)throw Error('AUTH: Sign in to access company records.');
 const email=user.email.toLowerCase();const name=user.user_metadata?.full_name||user.user_metadata?.name||email;
 return {id:stableActorId(user),email,name,admin:isAdmin(email)};
}
export async function currentActor(){return actorFromHeaders(await headers() as Headers);}
export async function authorizedWorkspace(actor:Actor,includeAudit=false){const rows=await readRows(includeAudit),view=projectView(rows);const allowed=new Set([...view.projects,...view.deletedProjects].filter(p=>roleFor(actor,p)!=='none').map(p=>p.id));return {rows,view,allowed};}
export function accessError(e:unknown){const message=e instanceof Error?e.message:'Request failed.';return Response.json({error:message},{status:message.startsWith('AUTH:')?401:message.startsWith('ACCESS:')?403:message.startsWith('CONFLICT:')?409:400,headers:{'Cache-Control':'no-store'}});}
