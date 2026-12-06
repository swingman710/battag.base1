import {headers} from 'next/headers';
import {verifyUser,cookieValue,ACCESS_COOKIE} from '../../lib/supabase-auth';
import './login.css';
export const dynamic='force-dynamic';
export const metadata={title:'Sign in | BEI Equipment QA/QC'};
export default async function Login({searchParams}:{searchParams:Promise<{error?:string;return_to?:string}>}){
 const params=await searchParams;
 const u=await verifyUser(cookieValue(await headers() as Headers,ACCESS_COOKIE)).catch(()=>null);
 const target=params.return_to?.startsWith('/')&&!params.return_to.startsWith('//')&&!params.return_to.includes('\\')?params.return_to:'/';
 return <main className="lg">
  <div className="lg-card">
   <section className="lg-brand" aria-label="Battaglia Electric">
    <div className="lg-seal"><img src="/brand/battaglia-electric.png" alt="Battaglia Electric Quality Control seal"/></div>
    <div>
     <p className="lg-eyebrow">Battaglia Electric</p>
     <h1 className="lg-title">Equipment QA/QC</h1>
     <p className="lg-tagline">Field inspections, deficiencies and turnover records for every job, in one place.</p>
    </div>
    <p className="lg-foot">Quality Control · Compliance Department</p>
   </section>
   <section className="lg-form-wrap">
    {u?<>
     <h2 className="lg-h2">You&apos;re signed in</h2>
     <p className="lg-sub">Continue to the workspace or sign out of this device.</p>
     <div className="lg-user">Signed in as<strong>{u.email}</strong></div>
     <a className="lg-btn" href={target}>Continue to QA/QC</a>
     <form action="/api/auth/logout" method="post"><button className="lg-btn lg-btn-ghost" type="submit">Sign out</button></form>
    </>:<>
     <h2 className="lg-h2">Sign in</h2>
     <p className="lg-sub">Use your approved company account.</p>
     {params.error&&<p className="lg-alert" role="alert">Sign-in failed. Check your email and password, or contact your administrator.</p>}
     <form action="/api/auth/login" method="post">
      <input type="hidden" name="return_to" value={target}/>
      <label className="lg-field">Email<input name="email" type="email" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="name@battag.com" required/></label>
      <label className="lg-field">Password<input name="password" type="password" autoComplete="current-password" placeholder="Enter your password" required/></label>
      <button className="lg-btn" type="submit">Sign in</button>
     </form>
     <p className="lg-help">Need access? Ask your QA/QC administrator.</p>
    </>}
   </section>
  </div>
 </main>;
}
