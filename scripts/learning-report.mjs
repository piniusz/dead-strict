// Local, read-only CLI. Read an explicitly supplied backup only.
import { readFileSync } from 'node:fs'
import { dataQualityReport } from './learning-node.mjs'

const file = process.argv[2]
if (!file) throw new Error('Usage: node scripts/learning-report.mjs path/to/backup.json')
const report = dataQualityReport(JSON.parse(readFileSync(file, 'utf8')))
console.log(JSON.stringify(report, null, 2))
if (report.audit && Object.values(report.audit.counts).some(row => row.unknown || row.unnamed)) {
  process.exitCode = 1
}
