import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
export function localDB(){
 const db=new DatabaseSync(':memory:')
 for(const f of fs.readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(fs.readFileSync('drizzle/'+f,'utf8'))
 return {
  prepare(sql){
   const stmt=db.prepare(sql)
   return {args:[],bind(...args){this.args=args;return this},first(){return stmt.get(...this.args)},all(){return {results:stmt.all(...this.args)}},run(){return stmt.run(...this.args)}}
  },
  batch(stmts){db.exec('BEGIN');try{for(const s of stmts)s.run();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}
 }
}
