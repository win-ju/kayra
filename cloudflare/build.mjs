// Kayra on Cloudflare Pages. The page and its sounds, made ready there: node cloudflare/build.mjs → dist/
// Cloudflare Pages answers a request for a part of a file with the whole file. The recordings lie in packs of about 4 MB, and the page asks for a part of a pack: here each recording becomes a file of its own. The sound is not touched, the bytes are the same.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
const SRC=path.resolve(process.argv[2]||'.'),OUT=path.resolve(process.argv[3]||'dist'),die=m=>{console.error('STOP: '+m);process.exit(1)};
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT+'/samples/r',{recursive:true});
let h=fs.readFileSync(SRC+'/index.html','utf8');
const rep=(s,a,b,w)=>{const n=s.split(a).length-1;if(n!==1)die(w+': found '+n+' times');return s.replace(a,()=>b)};
// the list of recordings, as it stands in the page
const i=h.indexOf('RCD=[')+4;let d=0,q=false,j=i;for(;;j++){const c=h[j];if(q){if(c==='\\')j++;else if(c==='"')q=false}else if(c==='"')q=true;else if(c==='[')d++;else if(c===']'&&--d===0)break}
const R=JSON.parse(h.slice(i,j+1)),S=new Map();for(const r of R){const p=r[20];if(Array.isArray(p)&&p.length>2)S.set(p[0]+'-'+p[1],p)}
const P=new Map();let bytes=0;for(const [n,[p,a,l]] of S){if(!P.has(p))P.set(p,fs.readFileSync(SRC+'/samples/oq_'+String(p).padStart(2,'0')+'.mp3'));const b=P.get(p);if(a+l>b.length)die('pack '+p+' is too short for '+n);fs.writeFileSync(OUT+'/samples/r/'+n+'.mp3',b.subarray(a,a+l));bytes+=l}
P.clear();
// while the address moves (and if it ever goes back to GitHub) a page can be asking the other place: no single file there, so the part of the pack is asked for
h=rep(h,"const r=await fetch('samples/oq_'+String(p).padStart(2,'0')+'.mp3',{headers:{Range:'bytes='+a+'-'+(a+l-1)}})","let r=await fetch('samples/r/'+p+'-'+a+'.mp3');if(!r.ok)r=await fetch('samples/oq_'+String(p).padStart(2,'0')+'.mp3',{headers:{Range:'bytes='+a+'-'+(a+l-1)}})",'the place where a recording is fetched');
// the walk-through: Safari plays a video only where parts of a file can be asked for, so it is fetched whole, once somebody looks at it
h=rep(h,"v.src='help.mp4';","{const go=()=>fetch('help.mp4').then(r=>{if(!r.ok)throw 0;return r.blob()}).then(z=>{v.src=URL.createObjectURL(z)}).catch(()=>{});if(window.IntersectionObserver){const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();go()}});io.observe(v)}else go()}",'the video');
// the big page cut into files the browser keeps (spl/split.mjs, done before this runs: cloudflare/page holds the result and says which page it was made from). BIG=file writes the page before the cut
if(process.env.BIG)fs.writeFileSync(process.env.BIG,h);
const PG=path.join(path.dirname(new URL(import.meta.url).pathname),'page'),sum=x=>crypto.createHash('sha256').update(x).digest('hex');let cut=[];
if(!process.env.BIG&&fs.existsSync(PG+'/of.txt')){if(fs.readFileSync(PG+'/of.txt','utf8').trim()!==sum(h))die('cloudflare/page was made from another page');for(const f of fs.readdirSync(PG))if(/^k-\w+\.js$/.test(f))cut.push(f);for(const f of fs.readdirSync(PG+'/l'))cut.push('l/'+f);fs.mkdirSync(OUT+'/l',{recursive:true});for(const f of cut)fs.copyFileSync(PG+'/'+f,OUT+'/'+f);h=fs.readFileSync(PG+'/index.html','utf8');if(!cut.some(f=>h.includes('src="'+f+'"')))die('the code of the page is not there')}
// the files of the page before this one stay for one release: a page that is still open may ask for them
if(fs.existsSync(PG+'/before'))for(const f of fs.readdirSync(PG+'/before',{recursive:true})){const a=PG+'/before/'+f;if(fs.statSync(a).isFile()&&!fs.existsSync(OUT+'/'+f)){fs.mkdirSync(path.dirname(OUT+'/'+f),{recursive:true});fs.copyFileSync(a,OUT+'/'+f)}}
fs.writeFileSync(OUT+'/index.html',h);
// without internet: the address of the page is “./” here (index.html is sent on to it), and a recording is kept by the page itself, not twice
let w=fs.readFileSync(SRC+'/sw.js','utf8');w=rep(w,'const FILES=["index.html", ','const FILES=["./", '+cut.map(f=>JSON.stringify(f)+', ').join(''),'sw files');w=rep(w,"c.put('index.html',y)","c.put('./',y)",'sw put');w=rep(w,"caches.match('index.html')","caches.match('./')",'sw match');w=rep(w,"if(r.headers.has('range')||","if(r.headers.has('range')||/\\/samples\\/r\\//.test(u.pathname)||",'sw pass');
w=w.replace(/kayra-core-(\w+)/,(m,k)=>'kayra-core-'+crypto.createHash('sha256').update(k+h).digest('hex').slice(0,12));fs.writeFileSync(OUT+'/sw.js',w);
// everything else as it is
const skip=new Set(['.git','.github','functions','cloudflare','dist','node_modules','CNAME','README.md','index.html','sw.js']);const cp=(a,b)=>{for(const f of fs.readdirSync(SRC+a)){if(!a&&skip.has(f)||f[0]==='.')continue;const s=SRC+a+'/'+f;if(fs.statSync(s).isDirectory()){fs.mkdirSync(OUT+a+'/'+f,{recursive:true});cp(a+'/'+f)}else if(!/^\/samples$/.test(a)||!/^oq_\d+\.mp3$/.test(f))fs.copyFileSync(s,OUT+a+'/'+f)}};cp('');
// a file that is not there is a 404, not the page ; the try-out address stays out of the search engines
fs.writeFileSync(OUT+'/404.html','<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>kayra</title><p>Nothing here. <a href="/">kayra</a></p>\n');
fs.writeFileSync(OUT+'/_headers','https://:project.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n/k-*\n  Cache-Control: public, max-age=31536000, immutable\n/l/*\n  Cache-Control: public, max-age=31536000, immutable\n');
fs.writeFileSync(OUT+'/_routes.json',JSON.stringify({version:1,include:['/samples/oq_*'],exclude:[]}));
let n=0,t=0,big=0,bn='';const all=[];const walk=a=>{for(const f of fs.readdirSync(a)){const s=a+'/'+f,z=fs.statSync(s);if(z.isDirectory())walk(s);else{n++;t+=z.size;if(z.size>big){big=z.size;bn=f}all.push([s.slice(OUT.length+1),z.size])}}};walk(OUT);
if(n>19900)die('too many files: '+n);if(big>25*1048576)die('a file over 25 MiB: '+bn);
fs.writeFileSync(OUT+'/files.json',JSON.stringify(all.map(([f,z])=>[f,z,crypto.createHash('sha256').update(fs.readFileSync(OUT+'/'+f)).digest('hex').slice(0,16)])));
console.log(JSON.stringify({files:n+1,MB:+(t/1e6).toFixed(1),recordings:S.size,recordingsMB:+(bytes/1e6).toFixed(1),biggest:bn,biggestMB:+(big/1e6).toFixed(1)}));
