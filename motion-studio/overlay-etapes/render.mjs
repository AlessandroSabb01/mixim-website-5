import { chromium } from "playwright"; import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import { execFileSync } from "node:child_process";
const ROOT=path.resolve(".."), OUT=process.argv[2]||"../out/limonade-etapes-overlay.mov", LEN=+(process.argv[3]||37.3), FPS=30, FR="frames-tmp";
const srv=http.createServer((q,r)=>{const p=path.join(ROOT,decodeURIComponent(new URL(q.url,"http://x").pathname));if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":p.endsWith(".html")?"text/html":p.endsWith(".woff2")?"font/woff2":"application/octet-stream"});fs.createReadStream(p).pipe(r)});
await new Promise(ok=>srv.listen(0,ok));
const b=await chromium.launch({executablePath:"/opt/pw-browsers/chromium"}); const pg=await b.newPage({viewport:{width:1080,height:1920}});
await pg.goto(`http://127.0.0.1:${srv.address().port}/overlay-etapes/`+(process.env.PAGE||"index.html")); await pg.evaluate(()=>window.ready);
fs.rmSync(FR,{recursive:true,force:true}); fs.mkdirSync(FR);
const N=Math.round(LEN*FPS), only=process.argv[4];
for(let i=0;i<N;i++){ if(only && i%only) continue; await pg.evaluate(t=>window.seek(t),i/FPS); await pg.screenshot({path:`${FR}/${String(i).padStart(5,"0")}.png`,omitBackground:true}); }
await b.close(); srv.close();
if(!only){ execFileSync("ffmpeg",["-v","error","-y","-framerate",String(FPS),"-i",`${FR}/%05d.png`,"-c:v","prores_ks","-profile:v","4444","-pix_fmt","yuva444p10le","-vendor","apl0",OUT]); fs.rmSync(FR,{recursive:true,force:true}); console.log("->",OUT); }
