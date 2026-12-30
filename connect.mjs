import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createRelay} from './connect/relay.mjs';

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8');
const origin='http://127.0.0.1:43827';

export function start(request=fetch) {
  const relay=createRelay(origin,request);
  const key=randomBytes(32).toString('hex');
  const html=read('TasteRelay.html')
    .replace("default-src 'none';","default-src 'none'; connect-src 'self';")
    .replace('</style>',()=>read('connect/style.css')+'</style>')
    .replace('</main>',()=>read('connect/panel.html')+'</main>')
    .replace('</body>',()=>'<script>\n'+read('connect/client.js')+'\n</script></body>');
  const server=createServer(async(req,res)=>{
    const send=(code,text,type='text/plain')=>{
      res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',
        'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'});
      res.end(text);
    };
    if ('http://'+req.headers.host!==origin) return send(403,'Forbidden');
    const path=req.url.split('?')[0];
    if (req.method==='GET' && path==='/') return send(200,html,'text/html');
    if (req.method==='GET' && ['/spotify','/google'].includes(path)) {
      try {
        await relay.callback(path.slice(1),new URL(req.url,origin).searchParams);
        return send(200,'<meta charset="utf-8">Connected · Bağlandı. TasteRelay sekmesine dön.<script>window.close()</script>','text/html');
      } catch { return send(400,'Bağlanamadı. Uygulama izinlerini ve yönlendirme adresini kontrol et. / Connection failed. Check client, consent and redirect URI.'); }
    }
    if (req.method!=='POST' || path!=='/api' || req.headers.origin!==origin ||
        req.headers['x-relay']!==key || req.headers['content-type']!=='application/json') return send(403,'Forbidden');
    try {
      const parts=[];
      let size=0;
      for await (const chunk of req) {
        size+=chunk.length;
        if (size>2_000_000) return send(413,'{}');
        parts.push(chunk);
      }
      const result=await relay.run(JSON.parse(Buffer.concat(parts).toString()));
      send(200,JSON.stringify(result),'application/json');
    } catch (error) {
      const known=['input','expired','service','network','config','denied','quota','approval','stale','busy','uncertain'];
      send(400,JSON.stringify({error:known.includes(error.message)?error.message:'service'}),'application/json');
    }
  });
  return {server,link:origin+'/#'+key};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {server,link}=start();
  server.on('error',()=>{console.error('43827 meşgul / port in use. Close previous TasteRelay window.');process.exitCode=1;});
  server.listen(43827,'127.0.0.1',()=>{
    console.log('TasteRelay · Ctrl+C ile kapat / Stop with Ctrl+C\n'+link);
    const [app,...args]=process.platform==='win32'?['rundll32','url.dll,FileProtocolHandler']:
      process.platform==='darwin'?['open']:['xdg-open'];
    spawn(app,[...args,link],{stdio:'ignore',windowsHide:true}).on('error',()=>{});
  });
}
