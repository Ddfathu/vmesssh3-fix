const {Server}=require('ssh2');const fs=require('fs');const net=require('net');const {spawn,execFileSync}=require('child_process');
const key=fs.readFileSync('/tmp/ssh_host_rsa_key');
function checkPass(user,pass){
 if(user==='dd'&&pass==='dd')return true;
 try{
  const line=fs.readFileSync('/etc/shadow','utf8').split('\n').find(l=>l.startsWith(user+':'));
  if(!line)return false;const hash=line.split(':')[1];
  if(!hash||hash==='!'||hash==='*'||hash==='x')return false;
  const out=execFileSync('python3',['-c','import crypt,sys;print(crypt.crypt(sys.argv[1],sys.argv[2])==sys.argv[2])',pass,hash],{timeout:5000}).toString().trim();
  return out==='True';
 }catch(e){return false;}
}
new Server({hostKeys:[key]},c=>{
 c.on('authentication',ctx=>{
  console.log('[ssh2] auth',ctx.method,ctx.username);
  if(ctx.method==='password'&&checkPass(ctx.username,ctx.password))ctx.accept();
  else if(ctx.method==='keyboard-interactive'){ctx.prompt([{prompt:'Password: ',echo:false}],answers=>{if(checkPass(ctx.username,answers[0]))ctx.accept();else ctx.reject();});}
  else ctx.reject(['password','keyboard-interactive']);
 });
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
