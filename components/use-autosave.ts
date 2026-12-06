'use client';
import {useEffect,useState,useRef} from 'react';
import {Actor} from '../lib/quality';
import {saveDeviceDraft,flushDrafts,pendingDrafts} from '../lib/device-store';
import {contentFingerprint} from '../lib/workspace';
export function useAutosave(kind:'inspection'|'report',item:any,actor:Actor|null,cloud:any){
 const [state,setState]=useState(''),[localFingerprint,setLocalFingerprint]=useState('');const generation=useRef(0);
 const fingerprint=item?contentFingerprint(item):'',cloudFingerprint=cloud?contentFingerprint(cloud):'';
 useEffect(()=>{const current=++generation.current;if(!actor||!item||item.status!=='Draft'){setState('');return;}if(fingerprint===cloudFingerprint){setState('Saved to company cloud');setLocalFingerprint(fingerprint);return;}setState('Saving to this device…');const timer=setTimeout(async()=>{try{await saveDeviceDraft(kind,item,actor);if(generation.current===current){setLocalFingerprint(fingerprint);setState(navigator.onLine?'Saved on this device · waiting to sync':'Saved on this device · offline');}await flushDrafts(actor);const pending=(await pendingDrafts(actor.id)).find(p=>p.item.id===item.id&&p.kind===kind);if(generation.current===current)setState(pending?.error?'Device copy kept · cloud save needs attention':pending?'Saved on this device · waiting to sync':'Saved to company cloud');}catch(e){if(generation.current===current)setState('Device/cloud save needs attention: '+(e instanceof Error?e.message:'Keep this screen open.'));}},300);return()=>clearTimeout(timer);},[fingerprint,cloudFingerprint,actor?.id]);
 return {state,locallySaved:localFingerprint===fingerprint};
}
