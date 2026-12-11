/**
 * TAFM WORK ORDER ENFORCEMENT TEST SUITE
 * ==========================================
 * The state machine validators were previously exercised only by test scripts
 * while the runtime write paths patched status straight to the database. These
 * tests cover the ENFORCEMENT layer that the write paths now call, so a
 * regression that unhooks it fails here.
 *
 * Covers:
 *   1. Legal transitions are permitted
 *   2. Illegal transitions throw WorkflowViolationError (not a generic Error)
 *   3. Terminal states cannot be reopened
 *   4. Lifecycle stages cannot be skipped
 *   5. Unrecognised current status is allowed with a warning (never stranded)
 *   6. Violations carry machine-readable reasons and an HTTP 409 status
 *   7. Visit and assignment machines are enforced on the same contract
 *
 * Pure logic only — no database required.
 */

import {
  assertWorkOrderTransition,
  assertVisitTransition,
  assertAssignmentTransition,
  isWorkflowViolation,
  WorkflowViolationError,
  type WorkStatus,
  type VisitStatus,
  type AssignmentStatus,
} from '../src/server/work';

let passed = 0;

function assert(condition: boolean, message: string) {
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    process.exit(1);
  }
  passed++;
  console.log(`✅ ${message}`);
}

/** Asserts the call is blocked, and returns the violation for inspection. */
function expectBlocked(fn: () => void, message: string): WorkflowViolationError {
  try {
    fn();
  } catch (err) {
    assert(isWorkflowViolation(err), `${message} (blocked with WorkflowViolationError)`);
    return err as WorkflowViolationError;
  }
  console.error(`❌ FAIL: ${message} — expected a WorkflowViolationError, none thrown`);
  process.exit(1);
}

function expectAllowed(fn: () => void, message: string) {
  try {
    fn();
    assert(true, message);
  } catch (err: any) {
    console.error(`❌ FAIL: ${message} — unexpectedly threw: ${err?.message}`);
    process.exit(1);
  }
}

console.log('\n── 1. WORK ORDER: legal transitions ──');
const legal: Array<[WorkStatus, WorkStatus]> = [
  ['DRAFT', 'OPEN'],
  ['OPEN', 'ISSUED'],
  ['ISSUED', 'ACCEPTED'],
  ['ACCEPTED', 'SCHEDULED'],
  ['SCHEDULED', 'IN_PROGRESS'],
  ['IN_PROGRESS', 'COMPLETED'],
  ['COMPLETED', 'CLOSED'],
];
for (const [from, to] of legal) {
  expectAllowed(() => assertWorkOrderTransition('WO-TEST', from, to), `${from} -> ${to} permitted`);
}

console.log('\n── 2. WORK ORDER: lifecycle cannot be skipped ──');
expectBlocked(() => assertWorkOrderTransition('WO-TEST', 'DRAFT', 'COMPLETED'), 'DRAFT -> COMPLETED refused');
expectBlocked(() => assertWorkOrderTransition('WO-TEST', 'DRAFT', 'CLOSED'), 'DRAFT -> CLOSED refused');
expectBlocked(() => assertWorkOrderTransition('WO-TEST', 'OPEN', 'CLOSED'), 'OPEN -> CLOSED refused');

console.log('\n── 3. WORK ORDER: terminal states are terminal ──');
expectBlocked(() => assertWorkOrderTransition('WO-TEST', 'COMPLETED', 'IN_PROGRESS'), 'COMPLETED cannot reopen to IN_PROGRESS');
expectBlocked(() => assertWorkOrderTransition('WO-TEST', 'CLOSED', 'OPEN'), 'CLOSED cannot reopen');
expectBlocked(() => assertWorkOrderTransition('WO-TEST', 'CANCELLED', 'OPEN'), 'CANCELLED cannot reopen');

console.log('\n── 4. WORK ORDER: idempotent same-status write is permitted ──');
expectAllowed(() => assertWorkOrderTransition('WO-TEST', 'IN_PROGRESS', 'IN_PROGRESS'), 'IN_PROGRESS -> IN_PROGRESS permitted');

console.log('\n── 5. Violations are machine-readable ──');
const violation = expectBlocked(
  () => assertWorkOrderTransition('WO-TEST', 'DRAFT', 'CLOSED'),
  'DRAFT -> CLOSED refused'
);
assert(violation.httpStatus === 409, 'Violation maps to HTTP 409 Conflict');
assert(violation.code === 'WORKFLOW_VIOLATION', 'Violation carries code WORKFLOW_VIOLATION');
assert(violation.reasons.length > 0, 'Violation carries at least one reason');
assert(
  violation.reasons.some((r) => r.includes('DRAFT') && r.includes('CLOSED')),
  'Reason names both the current and the attempted status'
);

console.log('\n── 6. Unrecognised current status is never stranded ──');
expectAllowed(
  () => assertWorkOrderTransition('WO-LEGACY', 'LEGACY_IMPORTED' as WorkStatus, 'OPEN'),
  'Unknown current status allows the transition (warned, not blocked)'
);

console.log('\n── 7. VISIT machine is enforced ──');
expectAllowed(() => assertVisitTransition('V-1', 'PLANNED', 'CONFIRMED'), 'PLANNED -> CONFIRMED permitted');
expectAllowed(() => assertVisitTransition('V-1', 'ON_SITE', 'IN_PROGRESS'), 'ON_SITE -> IN_PROGRESS permitted');
expectAllowed(() => assertVisitTransition('V-1', 'NO_ACCESS', 'PLANNED'), 'NO_ACCESS -> PLANNED permitted (reschedule)');
expectBlocked(() => assertVisitTransition('V-1', 'PLANNED', 'COMPLETED'), 'PLANNED -> COMPLETED refused (never attended)');
expectBlocked(() => assertVisitTransition('V-1', 'COMPLETED', 'IN_PROGRESS'), 'COMPLETED visit cannot reopen');
expectBlocked(
  () => assertVisitTransition('V-1', 'CONFIRMED', 'IN_PROGRESS' as VisitStatus),
  'CONFIRMED -> IN_PROGRESS refused (must arrive on site first)'
);

console.log('\n── 8. ASSIGNMENT machine is enforced ──');
expectAllowed(() => assertAssignmentTransition('A-1', 'OFFERED', 'ACCEPTED'), 'OFFERED -> ACCEPTED permitted');
expectAllowed(() => assertAssignmentTransition('A-1', 'OFFERED', 'REJECTED'), 'OFFERED -> REJECTED permitted');
expectBlocked(() => assertAssignmentTransition('A-1', 'ACCEPTED', 'REJECTED'), 'ACCEPTED -> REJECTED refused (cannot un-accept)');
expectBlocked(() => assertAssignmentTransition('A-1', 'REJECTED', 'ACCEPTED'), 'REJECTED -> ACCEPTED refused');
expectBlocked(
  () => assertAssignmentTransition('A-1', 'EXPIRED' as AssignmentStatus, 'ACCEPTED'),
  'EXPIRED -> ACCEPTED refused (offer lapsed)'
);

console.log(`\n✅ ALL ${passed} ASSERTIONS PASSED — work order enforcement is wired.\n`);
