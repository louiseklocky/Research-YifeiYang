import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID,randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {readFileSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
process.umask(0o077)
const dir=process.env.DATA_DIR || homedir()+'/.yifei-portal'
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(dir+'/portal.sqlite')
db.exec(`CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,salt TEXT,hash BLOB);
CREATE TABLE IF NOT EXISTS attendance(id TEXT,day TEXT,stamp INTEGER,PRIMARY KEY(id,day));
CREATE TABLE IF NOT EXISTS uploads(id TEXT,path TEXT PRIMARY KEY,stamp INTEGER);`)
const sql=q=>db.prepare(q)
const html=readFileSync(new URL('./index.html',import.meta.url))
const library=readFileSync(new URL('./downloads.html',import.meta.url))
let listing,refreshAt=0,pending
async function files(){
  if(Date.now()<refreshAt) return listing
  if(!pending) pending=(async()=>{
    const response=await fetch('https://api.github.com/repos/'+repo+'/git/trees/main?recursive=1',{
      headers:token?{Authorization:'Bearer '+token}:{},signal:AbortSignal.timeout(10000)
    })
    if(!response.ok) throw Error()
    const {tree,truncated}=await response.json()
    if(truncated) throw Error()
    listing=tree.filter(f=>f.type==='blob'&&f.mode!=='120000'&&f.path.startsWith('downloads/')&&!f.path.endsWith('/.gitkeep'))
      .map(({path,size,sha})=>({path,size,sha}))
    refreshAt=Date.now()+90000
    return listing
  })().finally(()=>{pending=null})
  return pending
}
const sessions=new Map(), rates=new Map()
const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const token=process.env.GITHUB_TOKEN
const port=Number(process.env.PORT||8787)
const origin=process.env.PUBLIC_ORIGIN||'http://127.0.0.1:'+port
const secure=origin.startsWith('https://')
const repo='louiseklocky/Research-YifeiYang'
setInterval(()=>{
  for(const [key,s] of sessions) if(s.until<Date.now()) sessions.delete(key)
  rates.clear()
},60000).unref()

createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
  function reply(status,data){
    res.writeHead(status,{'Content-Type':'application/json'})
    res.end(JSON.stringify(data))
  }
  try{
    const path=req.url
    if(req.method==='GET' && path==='/files'){
      try{return reply(200,{items:await files()})}
      catch{return reply(503,{items:listing||[],stale:true})}
    }
    if(req.method==='GET' && /^\/slides\/slide-(0[1-9]|1[0-8])\.jpg$/.test(path)){
      const image=readFileSync(new URL('.'+path,import.meta.url))
      res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=86400'})
      return res.end(image)
    }
    if(req.method==='GET' && path==='/downloads'){
      res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self' https://raw.githubusercontent.com; img-src 'self' blob:; frame-src blob: https://view.officeapps.live.com; frame-ancestors 'none'; base-uri 'none'")
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(library)
    }
    if(req.method==='GET' && path==='/'){
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
      return res.end(html)
    }
    const sid=req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]+)/)?.[1]
    const session=sessions.get(sid)
    let id=session?.until>Date.now()?session.id:null
    function state(){
      const today=day()
      const name=id && sql('SELECT name FROM users WHERE id=?').get(id)?.name
      const checked=!!id && !!sql('SELECT 1 FROM attendance WHERE id=? AND day=?').get(id,today)
      reply(200,{name,today,checked,enabled:!!token})
    }
    if(req.method==='GET' && path==='/state') return state()
    if(req.method!=='POST'||req.headers.origin!==origin) return reply(403,'origin')
    const key=req.socket.remoteAddress
    rates.set(key,(rates.get(key)||0)+1)
    if(rates.get(key)>40) return reply(429,'limit')
    const cookie=value=>res.setHeader('Set-Cookie','sid='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(value?43200:0)+(secure?'; Secure':''))
    async function body(max){
      let n=0
      const parts=[]
      for await(const chunk of req.iterator({destroyOnReturn:false})){
        n+=chunk.length
        if(n>max){req.resume();throw new RangeError()}
        parts.push(chunk)
      }
      return Buffer.concat(parts)
    }
    if(path==='/register'||path==='/login'){
      const {student,name,password}=JSON.parse((await body(4096)).toString())
      if(typeof student!=='string'||!/^[A-Za-z0-9_-]{1,32}$/.test(student)||typeof password!=='string'||password.length<8||password.length>128) return reply(400,'invalid')
      id=student.toUpperCase()
      const user=sql('SELECT * FROM users WHERE id=?').get(id)
      const salt=user?.salt||randomBytes(16).toString('hex')
      const hash=await promisify(scrypt)(password,salt,64)
      if(path==='/register'){
        if(typeof name!=='string'||!name.trim()||name.length>80) return reply(400,'invalid')
        if(!sql('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(id,name.trim(),salt,hash).changes) return reply(409,'taken')
      }else if(!user||!timingSafeEqual(hash,user.hash)) return reply(401,'bad')
      sessions.delete(sid)
      const next=randomBytes(32).toString('hex')
      sessions.set(next,{id,until:Date.now()+43200000})
      cookie(next)
      return state()
    }
    if(path==='/logout'){sessions.delete(sid);cookie('');id=null;return state()}
    if(!id) return reply(401,'expired')
    if(path==='/check'){
      sql('INSERT OR IGNORE INTO attendance VALUES(?,?,?)').run(id,day(),Date.now())
      return state()
    }
    if(path==='/upload'){
      if(!token) return reply(503,'offline')
      const ext=req.headers['x-extension']
      if(!/^(pdf|pptx|docx|xlsx|csv|txt|png|jpg|jpeg|zip)$/.test(ext)||req.headers['x-public']!=='yes') return reply(400,'format')
      const file=await body(5*1024*1024)
      if(!file.length) return reply(400,'format')
      const target='downloads/uploads/'+day()+'/'+randomUUID()+'.'+ext
      const result=await fetch('https://api.github.com/repos/'+repo+'/contents/'+target,{
        method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({message:'Add research submission',branch:'main',content:file.toString('base64')}),
        signal:AbortSignal.timeout(45000)
      })
      if(result.status!==201) return reply(502,'failed')
      refreshAt=0
      sql('INSERT INTO uploads VALUES(?,?,?)').run(id,target,Date.now())
      return reply(201,{link:'https://github.com/'+repo+'/blob/main/'+target})
    }
    reply(404,'failed')
  }catch(e){reply(400,e instanceof RangeError?'format':e instanceof SyntaxError?'invalid':'failed')}
}).listen(port,process.env.HOST||'127.0.0.1',()=>console.log(origin))
