// Build-time validation of packaged soundtrack bytes. No network or runtime fetch.
import {readFile,readdir,lstat} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {approvedMusicEntries,MUSIC_MANIFEST} from '../web/music-manifest.mjs';
export async function verifyMusicAssets(manifest,roots){
 const approved=approvedMusicEntries(manifest);
 if(!Array.isArray(manifest)||approved.length!==manifest.length)throw Error('Invalid or unapproved soundtrack manifest');
 const expected=new Set(approved.map(t=>t.src.slice('assets/music/'.length)));
 if(expected.size!==approved.length)throw Error('Duplicate soundtrack path');
 for(const root of roots){
  const dir=join(root,'assets','music');
  let names=[];
  try{const st=await lstat(dir);if(!st.isDirectory()||st.isSymbolicLink())throw Error('Invalid music directory');names=await readdir(dir);}catch(e){if(e.code!=='ENOENT')throw e;}
  for(const name of names)if(!expected.has(name))throw Error('Unlisted soundtrack file: '+name);
  for(const t of approved){
   const path=join(root,t.src),st=await lstat(path);
   if(!st.isFile()||st.isSymbolicLink()||!st.size)throw Error('Invalid soundtrack file: '+t.src);
   const actual=createHash('sha256').update(await readFile(path)).digest('hex');
   if(actual!==t.sha256)throw Error('Soundtrack digest mismatch: '+t.src);
  }
 }
 return approved.length;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=fileURLToPath(new URL('../',import.meta.url));
 const count=await verifyMusicAssets(MUSIC_MANIFEST,[join(root,'web'),join(root,'android/app/src/main/assets')]);
 console.log('SR-A06 soundtrack byte integrity PASS: '+count+' approved tracks');
}
