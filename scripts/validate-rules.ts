import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { validateFareRule } from '../src/rules/validator';

const rulesDir = join(process.cwd(), 'src', 'rules', 'data');
const files = readdirSync(rulesDir).filter((f) => f.endsWith('.json'));

let errorCount = 0;
let warningCount = 0;

console.log(`Validating ${files.length} rule file(s)...\n`);

for (const file of files) {
  const raw = JSON.parse(readFileSync(join(rulesDir, file), 'utf-8'));
  const result = validateFareRule(raw);
  const errors = result.issues.filter((i) => i.severity === 'error');
  const warnings = result.issues.filter((i) => i.severity === 'warning');
  errorCount += errors.length;
  warningCount += warnings.length;

  const status = errors.length === 0 ? 'OK' : 'FAIL';
  console.log(`[${status}] ${file} (${errors.length} errors, ${warnings.length} warnings)`);
  for (const issue of result.issues) {
    console.log(`   - [${issue.severity.toUpperCase()}] ${issue.code}: ${issue.message}`);
  }
}

console.log(`\nSummary: ${errorCount} error(s), ${warningCount} warning(s).`);
if (errorCount > 0) process.exit(1);
