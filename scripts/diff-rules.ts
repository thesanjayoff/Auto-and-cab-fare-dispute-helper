import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { diffFareRules } from '../src/rules/diff';
import { validateFareRule } from '../src/rules/validator';

const [, , oldPath, newPath] = process.argv;
if (!oldPath || !newPath) {
  console.error('Usage: npm run diff:rules -- <old-rule.json> <new-rule.json>');
  process.exit(1);
}

const oldRes = validateFareRule(JSON.parse(readFileSync(resolve(oldPath), 'utf-8')));
const newRes = validateFareRule(JSON.parse(readFileSync(resolve(newPath), 'utf-8')));

if (!oldRes.rule || !newRes.rule) {
  console.error('One or both rule files failed schema validation.');
  process.exit(1);
}

const diff = diffFareRules(oldRes.rule, newRes.rule);
console.log(`Diff: ${diff.oldRuleId} (${diff.oldVersion}) -> ${diff.newRuleId} (${diff.newVersion})\n`);
for (const change of diff.changes) {
  console.log(`• ${change.field}`);
  console.log(`   - before: ${change.before}`);
  console.log(`   + after:  ${change.after}`);
}
