import {NextResponse} from 'next/server';
import {authFetch} from '../../../../lib/supabase-server';
import {ACCESS_COOKIE,REFRESH_COOKIE,cookieValue,cookieOptions} from '../../../../lib/supabase-auth';
export async function POST(req:Request){if(req.headers.get('origin')!==new URL(req.url).origin)return new Response('Invalid origin',{status:403});const token=cookieValue(req.headers,ACCESS_COOKIE);if(token)await authFetch('logout?scope=local',{method:'POST',headers:{Authorization:'Bearer '+token}}).catch(()=>{});const r=NextResponse.redirect(new URL('/login',req.url),303);for(const name of [ACCESS_COOKIE,REFRESH_COOKIE])r.cookies.set(name,'',{...cookieOptions,maxAge:0});r.headers.set('Cache-Control','no-store');return r;}
