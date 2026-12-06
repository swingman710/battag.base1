import {NextRequest,NextResponse} from 'next/server';
import {ACCESS_COOKIE,REFRESH_COOKIE,cookieOptions,sessionGrant,verifyUser} from './lib/supabase-auth';
// Authenticate the former private Sites boundary. Refresh expiring sessions, then
// pass only the refreshed cookie to the request; routes independently verify identity.
export async function proxy(req:NextRequest){
 const path=req.nextUrl.pathname;if(path.startsWith('/api/auth/'))return NextResponse.next();
 let token=req.cookies.get(ACCESS_COOKIE)?.value||'',refresh=req.cookies.get(REFRESH_COOKIE)?.value||'';
 let session:Awaited<ReturnType<typeof sessionGrant>>=null;
 try{let exp=0;try{exp=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).exp||0;}catch{}
 if(refresh&&exp<Date.now()/1000+60){session=await sessionGrant('refresh_token',{refresh_token:refresh});if(session){token=session.access_token;refresh=session.refresh_token;}}
 const user=await verifyUser(token);
 if(!user&&path!='/login'){if(path.startsWith('/api/'))return NextResponse.json({error:'AUTH: Sign in to access company records.'},{status:401,headers:{'Cache-Control':'no-store'}});const url=new URL('/login',req.url);url.searchParams.set('return_to',path+req.nextUrl.search);return NextResponse.redirect(url);}
 const h=new Headers(req.headers);if(session){const entries=(h.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>s&&!s.startsWith(ACCESS_COOKIE+'=')&&!s.startsWith(REFRESH_COOKIE+'='));h.set('cookie',[...entries,ACCESS_COOKIE+'='+token,REFRESH_COOKIE+'='+refresh].join('; '));}
 const r=NextResponse.next({request:{headers:h}});if(session){r.cookies.set(ACCESS_COOKIE,token,{...cookieOptions,maxAge:60*60*24*30});r.cookies.set(REFRESH_COOKIE,refresh,{...cookieOptions,maxAge:60*60*24*30});}r.headers.set('Cache-Control','private, no-store');return r;
 }catch{if(path==='/login')return NextResponse.next();return path.startsWith('/api/')?NextResponse.json({error:'Company sign-in is temporarily unavailable.'},{status:503}):new NextResponse('Company sign-in is temporarily unavailable. Please retry.',{status:503});}
}
export const config={matcher:['/((?!_next/static|_next/image|favicon.svg|manifest.webmanifest|qaqc-worker.js|brand/).*)']};
