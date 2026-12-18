import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core'
export const versions=sqliteTable('plan_versions',{
 owner:text().notNull(), revision:integer().notNull(), updated:text().notNull(), document:text().notNull()
},t=>[primaryKey({columns:[t.owner,t.revision]})])
// Queryable projections of the active cycle. Plan versions also retain archived cycles.
function section(name:string){
 return sqliteTable(name,{owner:text().notNull(),slot:text().notNull(),details:text().notNull()},t=>[primaryKey({columns:[t.owner,t.slot]})])
}
export const athlete=section('athlete_profile')
export const cycles=section('training_cycles')
export const blocks=section('training_blocks')
export const tests=section('strength_tests')
export const sessions=section('workouts')
export const logs=section('exercise_logs')
export const recovery=section('recovery_logs')
export const links=section('liftosaur_links')
export const measurements=section('body_measurements')
