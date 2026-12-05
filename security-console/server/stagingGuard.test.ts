import { assertStagingBaseUrl } from './stagingGuard.ts'

const cases: [string, boolean][] = [
  ['https://api.staging.example.test', true],
  ['http://localhost:3000', true],
  ['https://production.example.com', false],
  ['https://api.prod.example.com', false],
]

let failed = 0
for (const [url, expectOk] of cases) {
  const r = assertStagingBaseUrl(url)
  if (r.ok !== expectOk) {
    console.error('fail', url, r)
    failed++
  }
}
if (failed) process.exit(1)
console.log('stagingGuard tests ok')