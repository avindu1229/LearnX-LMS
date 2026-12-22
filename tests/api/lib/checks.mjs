// Counts the checks and prints PASS or FAIL.
let passed = 0,
  failed = 0
const failures = []
let section = ''

/** Prints the title of a new part. */
export function part(name) {
  section = name
  console.log(`\n=== ${name} ===`)
}

/** One check: prints PASS or FAIL, and remembers the result. */
export function check(name, ok, detail = '') {
  if (ok) {
    passed++
    console.log(`  PASS  ${name}`)
  } else {
    failed++
    failures.push(`${section}: ${name} ${detail}`)
    console.log(`  FAIL  ${name} ${detail}`)
  }
}

/** Prints the final numbers and gives back how many checks failed. */
export function summary() {
  console.log(`\n${passed} passed, ${failed} failed`)
  for (const f of failures) console.log(`  - ${f}`)
  return failed
}
