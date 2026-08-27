/**
 * CLI entry point for the replay harness. Runs every canned trace and prints a
 * table of results, exiting non-zero if any case fails. This is the "green
 * harness run" evidence referenced in Plan A §C.3 / §15.
 */
import { runCase } from "./harness.js";
import { TRACE_CASES } from "./traces.js";

function main(): void {
  const outcomes = TRACE_CASES.map(runCase);

  const rows = outcomes.map((o) => ({
    case: o.name,
    status: o.summary.finalStatus,
    avgKmh: o.summary.finalAvgKmh === null ? "—" : o.summary.finalAvgKmh.toFixed(1),
    over: o.summary.everOver ? "yes" : "no",
    lowConf: o.summary.everLowConfidence ? "yes" : "no",
    result: o.passed ? "PASS" : "FAIL",
  }));

  // eslint-disable-next-line no-console
  console.table(rows);

  const failed = outcomes.filter((o) => !o.passed);
  for (const f of failed) {
    // eslint-disable-next-line no-console
    console.error(`\nFAILED: ${f.name}`);
    for (const msg of f.failures) console.error(`  - ${msg}`);
  }

  const passCount = outcomes.length - failed.length;
  // eslint-disable-next-line no-console
  console.log(`\nReplay harness: ${passCount}/${outcomes.length} cases passed.`);
  if (failed.length > 0) process.exit(1);
}

main();
