const {Server}=require('ssh2');const fs=require('fs');const net=require('net');const {spawn}=require('child_process');
const key=fs.readFileSync('/tmp/ssh_host_rsa_key');
new Server({hostKeys:[key]},c=>{
 c.on('authentication',ctx=>{if(ctx.method==='password'&&ctx.username==='dd'&&ctx.password==='dd')ctx.accept();else ctx.reject();});
 c.on('ready',()=>{c.on('session',(accept)=>{const s=accept();let pty=null;
  s.on('pty',(a,r,info)=>{pty=info;a&&a();});
  s.on('shell',a=>{const ch=a();const sh=spawn('/bin/bash',['-i'],{env:{...process.env,TERM:(pty&&pty.term)||'xterm'}});
   ch.pipe(sh.stdin);sh.stdout.pipe(ch);sh.stderr.pipe(ch.stderr);sh.on('close',()=>ch.end());ch.on('close',()=>sh.kill());});
  s.on('exec',(a,r,info)=>{const ch=a();const sh=spawn('/bin/bash',['-c',info.command]);
   sh.stdout.pipe(ch);sh.stderr.pipe(ch.stderr);sh.on('close',code=>{ch.exit(code||0);ch.end();});});
 });
 c.on('tcpip',(accept,reject,info)=>{const ch=accept();const sock=net.connect(info.destPort,info.destIP);
  ch.pipe(sock);sock.pipe(ch);sock.on('error',()=>ch.end());ch.on('error',()=>sock.destroy());});
 });
 c.on('error',()=>{});
}).listen(22,'127.0.0.1',()=>console.log('[ssh2] listening 127.0.0.1:22'));
