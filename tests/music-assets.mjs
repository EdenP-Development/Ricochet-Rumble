import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyMusicAssets} from '../tools/verify-music-assets.mjs';
const tmp=await mkdtemp(join(tmpdir(),'sr-music-'));
try{
 const roots=['web','android'].map(n=>join(tmp,n));
 assert.equal(await verifyMusicAssets([],roots),0);
 const bytes=Buffer.from('synthetic digest fixture, not an audio asset');
 const t={id:'sr.menu.fieldgrid',group:'menu',approved:true,src:'assets/music/fieldgrid.ogg',sha256:createHash('sha256').update(bytes).digest('hex')};
 for(const root of roots){await mkdir(join(root,'assets/music'),{recursive:true});await writeFile(join(root,t.src),bytes);}
 assert.equal(await verifyMusicAssets([t],roots),1);
 await assert.rejects(verifyMusicAssets([{...t,approved:false}],roots),/Invalid or unapproved/);
 await assert.rejects(verifyMusicAssets([t,{...t,id:'sr.menu.sector-online'}],roots),/Duplicate soundtrack path/);
 await writeFile(join(roots[1],t.src),'changed');
 await assert.rejects(verifyMusicAssets([t],roots),/digest mismatch/);
 await writeFile(join(roots[1],t.src),bytes);
 await writeFile(join(roots[0],'assets/music/unlisted.ogg'),bytes);
 await assert.rejects(verifyMusicAssets([t],roots),/Unlisted/);
 await rm(join(roots[0],'assets/music/unlisted.ogg'));
 await rm(join(roots[1],t.src));
 await assert.rejects(verifyMusicAssets([t],roots),/ENOENT/);
 await symlink(join(roots[0],t.src),join(roots[1],t.src));
 await assert.rejects(verifyMusicAssets([t],roots),/Invalid soundtrack file/);
 console.log('SR-A06 soundtrack integrity negative fixtures PASS');
}finally{await rm(tmp,{recursive:true,force:true});}
