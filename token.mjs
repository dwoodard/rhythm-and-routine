import { readFileSync } from 'node:fs'
import { sign } from 'node:crypto'
const [team,kid,path,origin]=process.argv.slice(2)
if(!origin||!origin.startsWith('https://'))throw Error('Supply team ID, key ID, private key path and https origin')
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const iat=Math.floor(Date.now()/1000)
const message=encode({alg:'ES256',kid})+'.'+encode({iss:team,iat,exp:iat+86400*30,origin:[new URL(origin).origin]})
console.log(message+'.'+sign('sha256',Buffer.from(message),{key:readFileSync(path),dsaEncoding:'ieee-p1363'}).toString('base64url'))
