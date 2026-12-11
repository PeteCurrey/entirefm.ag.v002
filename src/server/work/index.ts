/**
 * TAFM WORK DOMAIN MODULE (Phase 0B-R Operational Hardening)
 * =============================================================
 * Hardened Operational State Machines, Disposition States, Completed vs Closed distinction,
 * Hierarchical SLA Engine with Operating Calendars & Pause/Resume, and Evidence Gate Policy.
 */

import { dbQuery } from '../db/client';
import { recordAuditEvent } from '../audit';
import type { UserSession } from '../identity';
import { validateInternalEngineer } from './engineers';
import {
  scopeToFilter,
  type QueryScope,
  type TenantColumns,
} from '@/server/identity/scope';

export type WorkStatus =
  | 'DRAFT'
  | 'OPEN'
  | 'ISSUED'
  | 'ACCEPTED'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETION_PENDING'
  | 'COMPLETED'
  | 'CLOSED'
  | 'CANCELLED';

export type WorkDispositionState =
  | 'NONE'
  | 'AWAITING_CONTRACTOR'
  | 'AWAITING_ENGINEER'
  | 'AWAITING_PARTS'
  | 'AWAITING_QUOTE'
  | 'AWAITING_CLIENT_APPROVAL'
  | 'AWAITING_ACCESS'
  | 'RETURN_VISIT_REQUIRED'
  | 'NO_ACCESS'
  | 'ON_HOLD'
  | 'ESCALATED';

export type WorkPriority = 'P1_CRITICAL' | 'P2_HIGH' | 'P3_MEDIUM' | 'P4_LOW' | 'P5_SCHEDULED';

export type ServiceRequestStatus =
  | 'NEW'
  | 'TRIAGE'
  | 'ACCEPTED'
  | 'CONVERTED'
  | 'RESOLVED'
  | 'REJECTED'
  | 'DUPLICATE'
  | 'CANCELLED';

export type AssignmentStatus =
  | 'DRAFT'
  | 'OFFERED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'SUPERSEDED'
  | 'COMPLETED';

export type VisitStatus =
  | 'PLANNED'
  | 'CONFIRMED'
  | 'EN_ROUTE'
  | 'ON_SITE'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_ACCESS'
  | 'ABORTED';

export type TaskStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'NOT_APPLICABLE'
  | 'BLOCKED'
  | 'FAILED';

export type DefectStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'ACTION_REQUIRED'
  | 'MONITORING'
  | 'RESOLVED'
  | 'DISMISSED'
  | 'SUPERSEDED';

export interface PriorityDefinition {
  id: string;
  code: WorkPriority;
  label: string;
  severity_level: number;
  target_response_mins: number;
  target_attendance_mins: number;
  target_resolution_hours: number;
  operating_hours: string; // '24_7' | 'UK_STANDARD_BUSINESS'
  warning_pct: number;
  at_risk_pct: number;
  is_active: boolean;
}

export const CANONICAL_PRIORITIES: Record<WorkPriority, PriorityDefinition> = {
  P1_CRITICAL: {
    id: 'p1',
    code: 'P1_CRITICAL',
    label: 'P1 - Critical / Emergency Hazard',
    severity_level: 1,
    target_response_mins: 15,
    target_attendance_mins: 120,
    target_resolution_hours: 4,
    operating_hours: '24_7',
    warning_pct: 50,
    at_risk_pct: 25,
    is_active: true,
  },
  P2_HIGH: {
    id: 'p2',
    code: 'P2_HIGH',
    label: 'P2 - High / Urgent Operational Impact',
    severity_level: 2,
    target_response_mins: 30,
    target_attendance_mins: 240,
    target_resolution_hours: 12,
    operating_hours: '24_7',
    warning_pct: 50,
    at_risk_pct: 25,
    is_active: true,
  },
  P3_MEDIUM: {
    id: 'p3',
    code: 'P3_MEDIUM',
    label: 'P3 - Medium / Routine Maintenance',
    severity_level: 3,
    target_response_mins: 60,
    target_attendance_mins: 1440,
    target_resolution_hours: 48,
    operating_hours: 'UK_STANDARD_BUSINESS',
    warning_pct: 50,
    at_risk_pct: 25,
    is_active: true,
  },
  P4_LOW: {
    id: 'p4',
    code: 'P4_LOW',
    label: 'P4 - Low / Minor Rectification',
    severity_level: 4,
    target_response_mins: 120,
    target_attendance_mins: 2880,
    target_resolution_hours: 120,
    operating_hours: 'UK_STANDARD_BUSINESS',
    warning_pct: 50,
    at_risk_pct: 25,
    is_active: true,
  },
  P5_SCHEDULED: {
    id: 'p5',
    code: 'P5_SCHEDULED',
    label: 'P5 - Scheduled / Planned Maintenance',
    severity_level: 5,
    target_response_mins: 480,
    target_attendance_mins: 10080,
    target_resolution_hours: 336,
    operating_hours: 'UK_STANDARD_BUSINESS',
    warning_pct: 50,
    at_risk_pct: 25,
    is_active: true,
  },
};

export interface ServiceRequest {
  id: string;
  reference: string;
  organisation_id: string;
  client_account_id?: string;
  site_id: string;
  building_id?: string;
  space_id?: string;
  asset_id?: string;
  title: string;
  description: string;
  category: string;
  priority: WorkPriority;
  status: ServiceRequestStatus;
  source: 'MANUAL' | 'PHONE' | 'EMAIL' | 'PORTAL' | 'AI_HELPDESK';
  requester_name?: string;
  requester_email?: string;
  trade_id?: string;
  safety_hazard?: boolean;
  triage_notes?: string;
  converted_work_order_id?: string;
  created_at: string;
  organisation?: { name: string };
  site?: { name: string; site_code: string; postcode?: string };
}

export interface WorkOrder {
  id: string;
  work_order_number: string;
  service_request_id?: string;
  organisation_id: string;
  site_id: string;
  building_id?: string;
  space_id?: string;
  asset_id?: string;
  contract_id?: string;
  trade_id?: string;
  provider_organisation_id?: string;
  title: string;
  description: string;
  work_type: 'REACTIVE' | 'PPM' | 'STATUTORY' | 'QUOTED' | 'PROJECT';
  priority: WorkPriority;
  status: WorkStatus;
  disposition_state: WorkDispositionState;
  hold_reason?: string;
  target_start_at?: string;
  target_completion_at?: string;
  sla_response_due_at?: string;
  sla_attendance_due_at?: string;
  sla_resolution_due_at?: string;
  actual_start_at?: string;
  actual_completion_at?: string;
  closed_at?: string;
  closed_by_id?: string;
  closure_notes?: string;
  lead_engineer_id?: string;
  quote_id?: string;
  billing_status: 'UNBILLED' | 'WIP' | 'READY_TO_INVOICE' | 'INVOICED';
  total_cost_gbp?: number;
  total_revenue_gbp?: number;
  sla_snapshot?: Record<string, any>;
  created_at: string;
  organisation?: { name: string };
  site?: { name: string; site_code: string; postcode?: string; city?: string; latitude?: number; longitude?: number };
  asset?: { name: string; asset_reference: string };
  provider_organisation?: { name: string; code: string };
}

export interface WorkAssignment {
  id: string;
  work_order_id: string;
  visit_id?: string;
  provider_org_id: string;
  provider_resource_id?: string;
  status: AssignmentStatus;
  source: 'MANUAL' | 'AI_DISPATCH' | 'AUTO_ESCALATION';
  ranking_context?: Record<string, any>;
  reason?: string;
  rejection_reason?: string;
  assigned_at: string;
  accepted_at?: string;
  rejected_at?: string;
  cancelled_at?: string;
  completed_at?: string;
  is_ai_assigned: boolean;
  provider_organisation?: { name: string; code: string };
  provider_resource?: { first_name: string; last_name: string };
}

export interface Visit {
  id: string;
  work_order_id: string;
  visit_number: number;
  assigned_resource_id?: string;
  scheduled_start_at?: string;
  scheduled_end_at?: string;
  actual_check_in_at?: string;
  actual_check_out_at?: string;
  status: VisitStatus;
  site_notes?: string;
  created_at: string;
  assigned_resource?: { first_name: string; last_name: string };
}

export interface Task {
  id: string;
  visit_id?: string;
  work_order_id: string;
  title: string;
  description?: string;
  is_mandatory: boolean;
  sequence_order: number;
  status: TaskStatus;
  completed_at?: string;
  completion_notes?: string;
  evidence_required?: string;
  created_at: string;
}

export interface SLAPauseRecord {
  id: string;
  work_order_id: string;
  pause_reason: string;
  started_at: string;
  resumed_at?: string;
  total_paused_minutes: number;
  authorized_by_id?: string;
  notes?: string;
}

export interface SLAMilestoneHistory {
  id: string;
  work_order_id: string;
  milestone_type: 'RESPONSE' | 'ACCEPTANCE' | 'ATTENDANCE' | 'MAKE_SAFE' | 'RESOLUTION' | 'COMPLETION_REPORT';
  target_at: string;
  achieved_at?: string;
  is_breached: boolean;
  variance_minutes: number;
  exception_reason?: string;
}

// --------------------------------------------------------------------------
// 1. STATE MACHINE TRANSITION VALIDATORS
// --------------------------------------------------------------------------

/**
 * Raised when a write would break an operational rule: an illegal state
 * transition, an unmet evidence gate, or an unsatisfied closure prerequisite.
 *
 * This is a *client* error, not a server fault. API routes map it to HTTP 409
 * Conflict with the specific reasons, so the caller learns what is blocking
 * rather than seeing a generic 500.
 */
export class WorkflowViolationError extends Error {
  readonly code = 'WORKFLOW_VIOLATION';
  readonly httpStatus = 409;
  readonly reasons: string[];

  constructor(message: string, reasons: string[] = []) {
    super(reasons.length ? `${message}: ${reasons.join(' ')}` : message);
    this.name = 'WorkflowViolationError';
    this.reasons = reasons;
  }
}

export function isWorkflowViolation(err: unknown): err is WorkflowViolationError {
  return err instanceof WorkflowViolationError;
}

const VALID_WORK_ORDER_TRANSITIONS: Record<WorkStatus, WorkStatus[]> = {
  DRAFT: ['OPEN', 'ISSUED', 'CANCELLED'],
  OPEN: ['ISSUED', 'ACCEPTED', 'SCHEDULED', 'IN_PROGRESS', 'CANCELLED'],
  ISSUED: ['ACCEPTED', 'OPEN', 'SCHEDULED', 'CANCELLED'],
  ACCEPTED: ['SCHEDULED', 'IN_PROGRESS', 'OPEN', 'CANCELLED'],
  SCHEDULED: ['IN_PROGRESS', 'OPEN', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETION_PENDING', 'COMPLETED', 'OPEN', 'CANCELLED'],
  COMPLETION_PENDING: ['COMPLETED', 'IN_PROGRESS', 'CANCELLED'],
  COMPLETED: ['CLOSED'], // Must go to CLOSED via formal close check
  CLOSED: [],           // Terminal state
  CANCELLED: [],        // Terminal state
};

export function validateWorkOrderStatusTransition(
  currentStatus: WorkStatus,
  targetStatus: WorkStatus
): { valid: boolean; error?: string } {
  if (currentStatus === targetStatus) return { valid: true };
  const allowed = VALID_WORK_ORDER_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return {
      valid: false,
      error: `Invalid transition from '${currentStatus}' to '${targetStatus}'. Allowed transitions: [${allowed.join(', ')}]`,
    };
  }
  return { valid: true };
}

export function validateServiceRequestTransition(
  currentStatus: ServiceRequestStatus,
  targetStatus: ServiceRequestStatus
): { valid: boolean; error?: string } {
  if (currentStatus === targetStatus) return { valid: true };
  const allowedMap: Record<ServiceRequestStatus, ServiceRequestStatus[]> = {
    NEW: ['TRIAGE', 'ACCEPTED', 'REJECTED', 'DUPLICATE', 'CANCELLED'],
    TRIAGE: ['ACCEPTED', 'REJECTED', 'DUPLICATE', 'CANCELLED'],
    ACCEPTED: ['CONVERTED', 'CANCELLED'],
    CONVERTED: ['RESOLVED', 'CANCELLED'],
    RESOLVED: [],
    REJECTED: [],
    DUPLICATE: [],
    CANCELLED: [],
  };
  const allowed = allowedMap[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return {
      valid: false,
      error: `Invalid Service Request transition: '${currentStatus}' -> '${targetStatus}'`,
    };
  }
  return { valid: true };
}

export function validateAssignmentTransition(
  currentStatus: AssignmentStatus,
  targetStatus: AssignmentStatus
): { valid: boolean; error?: string } {
  if (currentStatus === targetStatus) return { valid: true };
  const allowedMap: Record<AssignmentStatus, AssignmentStatus[]> = {
    DRAFT: ['OFFERED', 'CANCELLED'],
    OFFERED: ['ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'SUPERSEDED'],
    ACCEPTED: ['COMPLETED', 'CANCELLED', 'SUPERSEDED'],
    REJECTED: ['SUPERSEDED'],
    EXPIRED: ['SUPERSEDED'],
    CANCELLED: ['SUPERSEDED'],
    SUPERSEDED: [],
    COMPLETED: [],
  };
  const allowed = allowedMap[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return {
      valid: false,
      error: `Invalid Assignment transition: '${currentStatus}' -> '${targetStatus}'`,
    };
  }
  return { valid: true };
}

export function validateVisitTransition(
  currentStatus: VisitStatus,
  targetStatus: VisitStatus
): { valid: boolean; error?: string } {
  if (currentStatus === targetStatus) return { valid: true };
  const allowedMap: Record<VisitStatus, VisitStatus[]> = {
    PLANNED: ['CONFIRMED', 'CANCELLED', 'ABORTED'],
    CONFIRMED: ['EN_ROUTE', 'ON_SITE', 'CANCELLED', 'NO_ACCESS', 'ABORTED'],
    EN_ROUTE: ['ON_SITE', 'CANCELLED', 'NO_ACCESS', 'ABORTED'],
    ON_SITE: ['IN_PROGRESS', 'NO_ACCESS', 'ABORTED', 'CANCELLED'],
    IN_PROGRESS: ['COMPLETED', 'NO_ACCESS', 'ABORTED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
    NO_ACCESS: ['PLANNED'], // Rescheduling
    ABORTED: ['PLANNED'],   // Rescheduling
  };
  const allowed = allowedMap[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return {
      valid: false,
      error: `Invalid Visit transition: '${currentStatus}' -> '${targetStatus}'`,
    };
  }
  return { valid: true };
}

export function validateDefectTransition(
  currentStatus: DefectStatus,
  targetStatus: DefectStatus
): { valid: boolean; error?: string } {
  if (currentStatus === targetStatus) return { valid: true };
  const allowedMap: Record<DefectStatus, DefectStatus[]> = {
    OPEN: ['UNDER_REVIEW', 'ACTION_REQUIRED', 'MONITORING', 'DISMISSED'],
    UNDER_REVIEW: ['ACTION_REQUIRED', 'MONITORING', 'RESOLVED', 'DISMISSED'],
    ACTION_REQUIRED: ['RESOLVED', 'MONITORING', 'SUPERSEDED'],
    MONITORING: ['ACTION_REQUIRED', 'RESOLVED', 'DISMISSED'],
    RESOLVED: [],
    DISMISSED: [],
    SUPERSEDED: [],
  };
  const allowed = allowedMap[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return {
      valid: false,
      error: `Invalid Defect transition: '${currentStatus}' -> '${targetStatus}'`,
    };
  }
  return { valid: true };
}

// --------------------------------------------------------------------------
// 1b. TRANSITION ENFORCEMENT (used by the write paths below)
// --------------------------------------------------------------------------

/**
 * Enforces a validator result at a write boundary.
 *
 * Unknown current status is deliberately permitted with a loud warning rather
 * than blocked. Live rows may carry statuses this build's union does not know
 * (legacy imports, a newer deployment writing first); refusing those writes
 * would strand real work orders with no way forward. A status the machine does
 * know is enforced strictly.
 */
function enforceTransition(
  entity: string,
  entityId: string,
  currentStatus: string,
  targetStatus: string,
  knownStatuses: readonly string[],
  validate: () => { valid: boolean; error?: string }
): void {
  if (!knownStatuses.includes(currentStatus)) {
    console.warn(
      `[work:transition] ${entity} ${entityId} holds unrecognised status '${currentStatus}'. ` +
        `Allowing transition to '${targetStatus}' because the state machine cannot reason about it.`
    );
    return;
  }

  const result = validate();
  if (!result.valid) {
    throw new WorkflowViolationError(
      `Illegal ${entity} transition`,
      [result.error || `'${currentStatus}' -> '${targetStatus}' is not permitted.`]
    );
  }
}

const KNOWN_WORK_ORDER_STATUSES = Object.keys(VALID_WORK_ORDER_TRANSITIONS) as WorkStatus[];

const KNOWN_VISIT_STATUSES: VisitStatus[] = [
  'PLANNED', 'CONFIRMED', 'EN_ROUTE', 'ON_SITE', 'IN_PROGRESS',
  'COMPLETED', 'CANCELLED', 'NO_ACCESS', 'ABORTED',
];

export const KNOWN_ASSIGNMENT_STATUSES: AssignmentStatus[] = [
  'DRAFT', 'OFFERED', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'SUPERSEDED', 'COMPLETED',
];

/** Throws WorkflowViolationError if the work order may not move to targetStatus. */
export function assertWorkOrderTransition(
  workOrderId: string,
  currentStatus: WorkStatus,
  targetStatus: WorkStatus
): void {
  enforceTransition('work order', workOrderId, currentStatus, targetStatus, KNOWN_WORK_ORDER_STATUSES, () =>
    validateWorkOrderStatusTransition(currentStatus, targetStatus)
  );
}

/** Throws WorkflowViolationError if the visit may not move to targetStatus. */
export function assertVisitTransition(
  visitId: string,
  currentStatus: VisitStatus,
  targetStatus: VisitStatus
): void {
  enforceTransition('visit', visitId, currentStatus, targetStatus, KNOWN_VISIT_STATUSES, () =>
    validateVisitTransition(currentStatus, targetStatus)
  );
}

/** Throws WorkflowViolationError if the assignment may not move to targetStatus. */
export function assertAssignmentTransition(
  assignmentId: string,
  currentStatus: AssignmentStatus,
  targetStatus: AssignmentStatus
): void {
  enforceTransition('assignment', assignmentId, currentStatus, targetStatus, KNOWN_ASSIGNMENT_STATUSES, () =>
    validateAssignmentTransition(currentStatus, targetStatus)
  );
}

// --------------------------------------------------------------------------
// 2. WORK ORDER CLOSURE VALIDATOR
// --------------------------------------------------------------------------

/**
 * Validates that a COMPLETED Work Order satisfies all commercial & operational requirements before becoming CLOSED.
 */
export async function validateWorkOrderClosure(
  workOrderId: string
): Promise<{ canClose: boolean; unresolvedReasons: string[] }> {
  const unresolvedReasons: string[] = [];

  // 1. Verify Work Order is currently in COMPLETED status
  const { data: orders } = await dbQuery<WorkOrder[]>(
    `work_orders?id=eq.${encodeURIComponent(workOrderId)}&select=*`
  );
  if (!orders || orders.length === 0) {
    return { canClose: false, unresolvedReasons: ['Work Order not found'] };
  }
  const wo = orders[0];
  if (wo.status !== 'COMPLETED') {
    unresolvedReasons.push(`Work order must be in 'COMPLETED' state before closing (current: ${wo.status}).`);
  }

  // 2. Check for unresolved critical defects
  const { data: defects } = await dbQuery<any[]>(
    `defects?work_order_id=eq.${encodeURIComponent(workOrderId)}&current_state=eq.OPEN&severity=eq.CRITICAL&select=*`
  );
  if (defects && defects.length > 0) {
    unresolvedReasons.push(`${defects.length} critical defect(s) remain open and must be resolved or separated.`);
  }

  // 3. Check billing readiness
  if (wo.billing_status === 'UNBILLED') {
    unresolvedReasons.push('Billing readiness record is missing or commercial review is pending.');
  }

  return {
    canClose: unresolvedReasons.length === 0,
    unresolvedReasons,
  };
}

// --------------------------------------------------------------------------
// 3. HIERARCHICAL SLA & OPERATING CALENDAR ENGINE
// --------------------------------------------------------------------------

/**
 * Calculates target dates using business hours, weekends, and holiday exclusions.
 */
export function calculateCalendarSla(
  priority: WorkPriority,
  startDate: Date = new Date(),
  customHours?: { is24x7: boolean; startHour: number; endHour: number; holidays: string[] }
): { responseDueAt: Date; attendanceDueAt: Date; resolutionDueAt: Date; snapshot: Record<string, any> } {
  const cfg = CANONICAL_PRIORITIES[priority] || CANONICAL_PRIORITIES.P3_MEDIUM;
  const is24x7 = customHours ? customHours.is24x7 : cfg.operating_hours === '24_7';

  if (is24x7) {
    const responseDueAt = new Date(startDate.getTime() + cfg.target_response_mins * 60 * 1000);
    const attendanceDueAt = new Date(startDate.getTime() + cfg.target_attendance_mins * 60 * 1000);
    const resolutionDueAt = new Date(startDate.getTime() + cfg.target_resolution_hours * 60 * 60 * 1000);

    return {
      responseDueAt,
      attendanceDueAt,
      resolutionDueAt,
      snapshot: {
        priority,
        operating_calendar: '24_7',
        target_response_mins: cfg.target_response_mins,
        target_attendance_mins: cfg.target_attendance_mins,
        target_resolution_hours: cfg.target_resolution_hours,
        calculated_at: new Date().toISOString(),
      },
    };
  }

  // Business Hours calculation (e.g. 08:00 to 17:00 Mon-Fri excluding weekends and bank holidays)
  const startHour = customHours?.startHour ?? 8;
  const endHour = customHours?.endHour ?? 17;
  const businessHoursPerDay = endHour - startHour;
  const holidays = customHours?.holidays ?? [
    '2026-01-01', // New Year
    '2026-04-03', // Good Friday
    '2026-04-06', // Easter Monday
    '2026-05-04', // Early May
    '2026-05-25', // Spring Bank Holiday
    '2026-08-31', // Summer Bank Holiday
    '2026-12-25', // Christmas
    '2026-12-28', // Boxing Day substitute
  ];

  function addBusinessMinutes(start: Date, minutesToAdd: number): Date {
    let current = new Date(start);
    let remainingMinutes = minutesToAdd;

    while (remainingMinutes > 0) {
      const dateStr = current.toISOString().slice(0, 10);
      const day = current.getDay(); // 0 is Sunday, 6 is Saturday
      const isWeekend = day === 0 || day === 6;
      const isHoliday = holidays.includes(dateStr);

      if (isWeekend || isHoliday) {
        // Advance to next day at startHour
        current.setDate(current.getDate() + 1);
        current.setHours(startHour, 0, 0, 0);
        continue;
      }

      const currentHour = current.getHours();
      if (currentHour < startHour) {
        current.setHours(startHour, 0, 0, 0);
      } else if (currentHour >= endHour) {
        current.setDate(current.getDate() + 1);
        current.setHours(startHour, 0, 0, 0);
        continue;
      }

      const endOfDay = new Date(current);
      endOfDay.setHours(endHour, 0, 0, 0);
      const minutesAvailableToday = Math.max(0, Math.floor((endOfDay.getTime() - current.getTime()) / 60000));

      if (remainingMinutes <= minutesAvailableToday) {
        current = new Date(current.getTime() + remainingMinutes * 60000);
        remainingMinutes = 0;
      } else {
        remainingMinutes -= minutesAvailableToday;
        current.setDate(current.getDate() + 1);
        current.setHours(startHour, 0, 0, 0);
      }
    }

    return current;
  }

  const responseDueAt = addBusinessMinutes(startDate, cfg.target_response_mins);
  const attendanceDueAt = addBusinessMinutes(startDate, cfg.target_attendance_mins);
  const resolutionDueAt = addBusinessMinutes(startDate, Math.round(cfg.target_resolution_hours * 60));

  return {
    responseDueAt,
    attendanceDueAt,
    resolutionDueAt,
    snapshot: {
      priority,
      operating_calendar: 'UK_STANDARD_BUSINESS',
      target_response_mins: cfg.target_response_mins,
      target_attendance_mins: cfg.target_attendance_mins,
      target_resolution_hours: cfg.target_resolution_hours,
      business_start_hour: startHour,
      business_end_hour: endHour,
      calculated_at: new Date().toISOString(),
    },
  };
}

export const calculateSlaTargets = calculateCalendarSla;

/**
 * SLA Status Computation with proportional percentage thresholds
 */
export function computeSlaStatus(
  resolutionDueAt: Date | string | undefined,
  isCompleted = false,
  totalTargetMinutes = 2880, // Default 48h
  warningPct = 50,
  atRiskPct = 25
): { status: 'ON_TRACK' | 'WARNING' | 'AT_RISK' | 'BREACHED' | 'COMPLETED'; remainingMinutes: number; percentRemaining: number } {
  if (isCompleted) {
    return { status: 'COMPLETED', remainingMinutes: 0, percentRemaining: 100 };
  }
  if (!resolutionDueAt) {
    return { status: 'ON_TRACK', remainingMinutes: 99999, percentRemaining: 100 };
  }

  const targetTime = new Date(resolutionDueAt).getTime();
  const now = Date.now();
  const remainingMinutes = Math.round((targetTime - now) / (1000 * 60));
  const percentRemaining = Math.max(0, Math.round((remainingMinutes / totalTargetMinutes) * 100));

  if (remainingMinutes <= 0) {
    return { status: 'BREACHED', remainingMinutes, percentRemaining: 0 };
  }
  if (percentRemaining <= atRiskPct || remainingMinutes <= 60) {
    return { status: 'AT_RISK', remainingMinutes, percentRemaining };
  }
  if (percentRemaining <= warningPct || remainingMinutes <= 180) {
    return { status: 'WARNING', remainingMinutes, percentRemaining };
  }
  return { status: 'ON_TRACK', remainingMinutes, percentRemaining };
}

// --------------------------------------------------------------------------
// 4. POLICY-DRIVEN EVIDENCE GATES & OVERRIDES
// --------------------------------------------------------------------------

export interface CompletionPolicyRule {
  requireBeforePhoto?: boolean;
  requireAfterPhoto?: boolean;
  requireEngineerNotes?: boolean;
  requireClientSignature?: boolean;
  requireCertUpload?: boolean;
  isSafetyCritical?: boolean;
}

export async function validateEvidenceGate(
  workOrderId: string,
  managerOverride = false,
  overrideReason?: string,
  overridingPersonId?: string
): Promise<{ allowed: boolean; blockingReasons: string[]; overrideApplied?: boolean }> {
  const blockingReasons: string[] = [];

  // 1. Check incomplete tasks
  const { data: tasks } = await dbQuery<Task[]>(
    `tasks?work_order_id=eq.${encodeURIComponent(workOrderId)}&select=*`
  );
  const pendingMandatoryTasks = (tasks || []).filter(
    (t) => t.is_mandatory && t.status !== 'COMPLETED' && t.status !== 'NOT_APPLICABLE'
  );
  if (pendingMandatoryTasks.length > 0) {
    blockingReasons.push(`${pendingMandatoryTasks.length} mandatory task(s) are incomplete.`);
  }

  // 2. Check submitted evidence
  const { data: evidences } = await dbQuery<any[]>(
    `completion_evidences?work_order_id=eq.${encodeURIComponent(workOrderId)}&select=*`
  );
  const rejectedEvidence = (evidences || []).filter((e) => e.validation_state === 'REJECTED');
  if (rejectedEvidence.length > 0) {
    blockingReasons.push(`${rejectedEvidence.length} submitted evidence item(s) were rejected.`);
  }

  // If there are blocking reasons and override is requested
  if (blockingReasons.length > 0) {
    if (managerOverride && overridingPersonId && overrideReason) {
      // Record audited override
      await dbQuery('completion_overrides', {
        method: 'POST',
        body: {
          work_order_id: workOrderId,
          violated_rule: blockingReasons.join('; '),
          reason: overrideReason,
          overridden_by_id: overridingPersonId,
        },
      });

      await recordAuditEvent({
        event_type: 'COMPLETION_GATE_OVERRIDDEN',
        object_type: 'WORK_ORDER',
        object_id: workOrderId,
        actor_id: overridingPersonId,
        reason: overrideReason,
      });

      return { allowed: true, blockingReasons: [], overrideApplied: true };
    }
    return { allowed: false, blockingReasons };
  }

  return { allowed: true, blockingReasons: [] };
}

// --------------------------------------------------------------------------
// 5. QUERY HELPERS
// --------------------------------------------------------------------------

export function generateReferenceNumber(prefix: string, sequenceNum: number): string {
  const year = new Date().getFullYear();
  const numStr = sequenceNum.toString().padStart(6, '0');
  return `EFM-${prefix}-${year}-${numStr}`;
}

// --------------------------------------------------------------------------
// TENANCY COLUMN MAPS
// Which columns on each table tie a row to a tenant. `assets` is absent on
// purpose: it carries only site_id, so it is scoped through resolved site ids
// (see scopeToSiteFilter) rather than a direct predicate.
// --------------------------------------------------------------------------

const WORK_ORDER_TENANCY: TenantColumns = {
  organisation: 'organisation_id',
  provider: 'provider_organisation_id',
  site: 'site_id',
};

const SERVICE_REQUEST_TENANCY: TenantColumns = {
  organisation: 'organisation_id',
  site: 'site_id',
};

export async function listServiceRequests(filters: {
  /** Required: the session this query is made for, or SYSTEM_SCOPE. */
  scope: QueryScope;
  status?: ServiceRequestStatus;
  priority?: WorkPriority;
  siteId?: string;
  limit?: number;
}): Promise<ServiceRequest[]> {
  const tenancy = scopeToFilter(filters.scope, SERVICE_REQUEST_TENANCY);
  if (tenancy.denyAll) return [];

  let endpoint =
    'service_requests?select=*,organisation:organisations(name),site:sites(name,site_code,postcode),asset:assets(name,asset_reference)&order=created_at.desc';
  endpoint += tenancy.filter;
  if (filters.status) endpoint += `&status=eq.${encodeURIComponent(filters.status)}`;
  if (filters.priority) endpoint += `&priority=eq.${encodeURIComponent(filters.priority)}`;
  if (filters.siteId) endpoint += `&site_id=eq.${encodeURIComponent(filters.siteId)}`;
  if (filters.limit) endpoint += `&limit=${filters.limit}`;
  const { data } = await dbQuery<ServiceRequest[]>(endpoint);
  return data || [];
}

export async function listWorkOrders(filters: {
  /** Required: the session this query is made for, or SYSTEM_SCOPE. */
  scope: QueryScope;
  status?: WorkStatus;
  priority?: WorkPriority;
  siteId?: string;
  quoteId?: string;
  leadEngineerId?: string;
  clientAccountId?: string;
  disposition?: WorkDispositionState;
  limit?: number;
}): Promise<WorkOrder[]> {
  const tenancy = scopeToFilter(filters.scope, WORK_ORDER_TENANCY);
  if (tenancy.denyAll) return [];

  let endpoint =
    'work_orders?select=*,organisation:organisations!work_orders_organisation_id_fkey(name),site:sites(name,site_code,postcode,city,latitude,longitude),asset:assets(name,asset_reference),provider_organisation:organisations!work_orders_provider_organisation_id_fkey(name,code)&order=created_at.desc';
  endpoint += tenancy.filter;
  if (filters.status) endpoint += `&status=eq.${encodeURIComponent(filters.status)}`;
  if (filters.priority) endpoint += `&priority=eq.${encodeURIComponent(filters.priority)}`;
  if (filters.siteId) endpoint += `&site_id=eq.${encodeURIComponent(filters.siteId)}`;
  if (filters.quoteId) endpoint += `&quote_id=eq.${encodeURIComponent(filters.quoteId)}`;
  if (filters.leadEngineerId) endpoint += `&lead_engineer_id=eq.${encodeURIComponent(filters.leadEngineerId)}`;
  if (filters.disposition) endpoint += `&disposition_state=eq.${encodeURIComponent(filters.disposition)}`;

  if (filters.clientAccountId) {
    const { data: clientSites } = await dbQuery<any[]>(
      `sites?client_account_id=eq.${encodeURIComponent(filters.clientAccountId)}&select=id`
    );
    const siteIds = (clientSites || []).map((s) => s.id);
    if (siteIds.length === 0) return [];
    endpoint += `&site_id=in.(${siteIds.map((id) => encodeURIComponent(id)).join(',')})`;
  }

  if (filters.limit) endpoint += `&limit=${filters.limit}`;
  const { data } = await dbQuery<WorkOrder[]>(endpoint);
  return data || [];
}

export async function listAssignments(workOrderId: string): Promise<WorkAssignment[]> {
  const { data } = await dbQuery<WorkAssignment[]>(
    `work_assignments?work_order_id=eq.${encodeURIComponent(workOrderId)}&select=*,provider_organisation:organisations(name,code)&order=assigned_at.desc`
  );
  return data || [];
}

export async function listVisits(workOrderId?: string): Promise<Visit[]> {
  let endpoint = 'visits?select=*,assigned_resource:persons(first_name,last_name)&order=scheduled_start_at.asc';
  if (workOrderId) endpoint += `&work_order_id=eq.${encodeURIComponent(workOrderId)}`;
  const { data } = await dbQuery<Visit[]>(endpoint);
  return data || [];
}

export async function listTasks(workOrderId: string): Promise<Task[]> {
  const { data } = await dbQuery<Task[]>(
    `tasks?work_order_id=eq.${encodeURIComponent(workOrderId)}&select=*&order=sequence_order.asc`
  );
  return data || [];
}

export async function listActiveSLARisks(scope: QueryScope): Promise<WorkOrder[]> {
  const tenancy = scopeToFilter(scope, WORK_ORDER_TENANCY);
  if (tenancy.denyAll) return [];
  const { data } = await dbQuery<WorkOrder[]>(
    `work_orders?status=not.in.(COMPLETED,CLOSED,CANCELLED)&sla_resolution_due_at=not.is.null${tenancy.filter}&select=*,organisation:organisations!work_orders_organisation_id_fkey(name),site:sites(name,site_code)&order=sla_resolution_due_at.asc&limit=20`
  );
  return data || [];
}

/**
 * Generate canonical Service Request reference: EFM-SR-YYYY-NNNNNN
 */
export function generateServiceRequestReference(): string {
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 900000) + 100000);
  return `EFM-SR-${year}-${rand}`;
}

/**
 * Generate canonical Work Order reference: EFM-WO-YYYY-NNNNNN
 */
export function generateWorkOrderNumber(): string {
  const year = new Date().getFullYear();
  const rand = String(Math.floor(Math.random() * 900000) + 100000);
  return `EFM-WO-${year}-${rand}`;
}

export async function createServiceRequest(params: {
  site_id: string;
  title: string;
  description: string;
  category?: string;
  priority?: WorkPriority;
  source?: 'MANUAL' | 'PHONE' | 'EMAIL' | 'PORTAL' | 'AI_HELPDESK';
  organisation_id?: string | null;
  client_account_id?: string | null;
  building_id?: string | null;
  space_id?: string | null;
  asset_id?: string | null;
  requester_name?: string | null;
  requester_email?: string | null;
  trade_id?: string | null;
  // AI triage metadata (from parseHelpdeskIntake) — nullable for backwards compat
  triage_status?: string | null;
  ai_summary?: string | null;
  ai_model_provider?: string | null;
  ai_model_name?: string | null;
  ai_confidence_score?: number | null;
  ai_disagreement_notes?: string | null; // JSON.stringify(string[])
  ai_candidate_count?: number | null;
  triage_exception_reason?: string | null;
  ai_suggested_trade?: string | null;
  ai_suggested_priority?: string | null;
  sla_due_at?: string | null;
}): Promise<ServiceRequest> {
  let orgId = params.organisation_id;
  if (!orgId) {
    const { data: siteData } = await dbQuery<any[]>(`sites?id=eq.${encodeURIComponent(params.site_id)}&select=organisation_id`);
    orgId = siteData?.[0]?.organisation_id;
  }
  if (!orgId) {
    const { data: orgs } = await dbQuery<any[]>('organisations?limit=1');
    orgId = orgs?.[0]?.id;
  }

  const ref = generateServiceRequestReference();

  // If requester_name or requester_email are supplied, ensure they are recorded in the description
  let enrichedDescription = params.description;
  const contactLines: string[] = [];
  if (params.requester_name) contactLines.push(`Requester: ${params.requester_name}`);
  if (params.requester_email) contactLines.push(`Email: ${params.requester_email}`);
  if (contactLines.length > 0 && !enrichedDescription.includes(params.requester_name || '')) {
    enrichedDescription = `${enrichedDescription}\n\n[Contact Details]\n${contactLines.join('\n')}`;
  }

  const { data, error } = await dbQuery<ServiceRequest[]>('service_requests', {
    method: 'POST',
    body: {
      organisation_id: orgId,
      reference: ref,
      site_id: params.site_id,
      building_id: params.building_id || null,
      space_id: params.space_id || null,
      asset_id: params.asset_id || null,
      title: params.title,
      description: enrichedDescription,
      category: params.category || 'GENERAL_MAINTENANCE',
      priority: params.priority || 'P3_MEDIUM',
      status: 'NEW',
      source: params.source || 'MANUAL',
      // AI triage metadata
      triage_status: params.triage_status || 'PENDING',
      ai_summary: params.ai_summary || null,
      ai_model_provider: params.ai_model_provider || null,
      ai_model_name: params.ai_model_name || null,
      ai_confidence_score: params.ai_confidence_score ?? null,
      ai_disagreement_notes: params.ai_disagreement_notes || null,
      ai_candidate_count: params.ai_candidate_count ?? 1,
      triage_exception_reason: params.triage_exception_reason || null,
      ai_suggested_trade: params.ai_suggested_trade || params.category || null,
      ai_suggested_priority: params.ai_suggested_priority || null,
      sla_due_at: params.sla_due_at || null,
    },
  });

  if (error || !data?.[0]) {
    throw new Error(`Failed to create service request: ${error || 'Unknown error'}`);
  }

  return {
    ...data[0],
    client_account_id: params.client_account_id || undefined,
    requester_name: params.requester_name || undefined,
    requester_email: params.requester_email || undefined,
    trade_id: params.trade_id || undefined,
  };
}


export async function createWorkOrder(params: {
  site_id: string;
  title: string;
  description: string;
  work_type?: 'REACTIVE' | 'PPM' | 'STATUTORY' | 'QUOTED' | 'PROJECT';
  priority?: WorkPriority;
  service_request_id?: string;
  quote_id?: string;
  organisation_id?: string;
  building_id?: string;
  space_id?: string;
  asset_id?: string;
  contract_id?: string;
  trade_id?: string;
  provider_organisation_id?: string;
  target_start_at?: string;
  target_completion_at?: string;
  total_revenue_gbp?: number;
  total_cost_gbp?: number;
  client_contact_email?: string;
}): Promise<WorkOrder> {
  let orgId = params.organisation_id;
  if (!orgId) {
    const { data: siteData } = await dbQuery<any[]>(`sites?id=eq.${encodeURIComponent(params.site_id)}&select=organisation_id`);
    orgId = siteData?.[0]?.organisation_id;
  }
  if (!orgId) {
    const { data: orgs } = await dbQuery<any[]>('organisations?limit=1');
    orgId = orgs?.[0]?.id;
  }

  const priority = params.priority || 'P3_MEDIUM';
  const priorityDef = CANONICAL_PRIORITIES[priority];
  const now = new Date();
  const slaResponseDue = new Date(now.getTime() + priorityDef.target_response_mins * 60000).toISOString();
  const slaAttendanceDue = new Date(now.getTime() + priorityDef.target_attendance_mins * 60000).toISOString();
  const slaResolutionDue = new Date(now.getTime() + priorityDef.target_resolution_hours * 3600000).toISOString();

  const woNumber = generateWorkOrderNumber();

  const { data, error } = await dbQuery<WorkOrder[]>('work_orders', {
    method: 'POST',
    body: {
      organisation_id: orgId,
      work_order_number: woNumber,
      service_request_id: params.service_request_id || null,
      quote_id: params.quote_id || null,
      site_id: params.site_id,
      building_id: params.building_id || null,
      space_id: params.space_id || null,
      asset_id: params.asset_id || null,
      contract_id: params.contract_id || null,
      provider_organisation_id: params.provider_organisation_id || null,
      title: params.title,
      description: params.description,
      work_type: params.work_type || 'REACTIVE',
      priority,
      status: 'OPEN',
      disposition_state: params.provider_organisation_id ? 'AWAITING_CONTRACTOR' : 'NONE',
      target_start_at: params.target_start_at || now.toISOString(),
      target_completion_at: params.target_completion_at || slaResolutionDue,
      sla_response_due_at: slaResponseDue,
      sla_resolution_due_at: slaResolutionDue,
      billing_status: 'UNBILLED',
      total_revenue_gbp: params.total_revenue_gbp || null,
      total_cost_gbp: params.total_cost_gbp || null,
      ...(params.client_contact_email ? { client_contact_email: params.client_contact_email } : {}),
    },
  });

  if (error || !data?.[0]) {
    throw new Error(`Failed to create work order: ${error || 'Unknown error'}`);
  }

  // If created from a service request, mark request as CONVERTED
  if (params.service_request_id) {
    await dbQuery(`service_requests?id=eq.${encodeURIComponent(params.service_request_id)}`, {
      method: 'PATCH',
      body: {
        status: 'CONVERTED',
      },
    });
  }

  return {
    ...data[0],
    trade_id: params.trade_id || undefined,
    sla_attendance_due_at: slaAttendanceDue,
  };
}

export async function getWorkOrder(id: string): Promise<WorkOrder | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const filter = isUuid ? `id=eq.${encodeURIComponent(id)}` : `work_order_number=eq.${encodeURIComponent(id)}`;
  const { data } = await dbQuery<WorkOrder[]>(
    `work_orders?${filter}&select=*,organisation:organisations!work_orders_organisation_id_fkey(name),site:sites(name,site_code,postcode,address_line1),asset:assets(name,asset_reference),provider_organisation:organisations!work_orders_provider_organisation_id_fkey(name,code),lead_engineer:persons!work_orders_lead_engineer_id_fkey(first_name,last_name,email)&limit=1`
  );
  return data?.[0] || null;
}

export async function createWorkAssignment(params: {
  work_order_id: string;
  provider_org_id: string;
  provider_resource_id?: string;
  source?: 'MANUAL' | 'AI_DISPATCH' | 'AUTO_ESCALATION';
}): Promise<WorkAssignment> {
  const { data, error } = await dbQuery<WorkAssignment[]>('work_assignments', {
    method: 'POST',
    body: {
      work_order_id: params.work_order_id,
      provider_org_id: params.provider_org_id,
      provider_resource_id: params.provider_resource_id || null,
      status: 'ACCEPTED',
      source: params.source || 'MANUAL',
      assigned_at: new Date().toISOString(),
      accepted_at: new Date().toISOString(),
    },
  });

  if (error || !data?.[0]) {
    throw new Error(`Failed to create work assignment: ${error || 'Unknown error'}`);
  }

  // Update work order status and provider
  await dbQuery(`work_orders?id=eq.${encodeURIComponent(params.work_order_id)}`, {
    method: 'PATCH',
    body: {
      status: 'ISSUED',
      provider_organisation_id: params.provider_org_id,
      disposition_state: 'NONE',
    },
  });

  return data[0];
}

export async function createVisit(params: {
  work_order_id: string;
  assigned_resource_id?: string;
  scheduled_start_at?: string;
  scheduled_end_at?: string;
}): Promise<Visit> {
  const now = new Date();
  const scheduledStart = params.scheduled_start_at || now.toISOString();
  const scheduledEnd = params.scheduled_end_at || new Date(now.getTime() + 7200000).toISOString();

  const { data, error } = await dbQuery<Visit[]>('visits', {
    method: 'POST',
    body: {
      work_order_id: params.work_order_id,
      assigned_resource_id: params.assigned_resource_id || null,
      status: 'CONFIRMED',
      scheduled_start_at: scheduledStart,
      scheduled_end_at: scheduledEnd,
    },
  });

  if (error || !data?.[0]) {
    throw new Error(`Failed to create visit: ${error || 'Unknown error'}`);
  }

  return data[0];
}

export async function updateVisitStatus(params: {
  visit_id: string;
  status: VisitStatus;
  notes?: string;
}): Promise<Visit> {
  const body: Record<string, any> = { status: params.status };
  const now = new Date().toISOString();

  if (params.status === 'EN_ROUTE') body.journey_started_at = now;
  if (params.status === 'ON_SITE' || params.status === 'IN_PROGRESS') {
    body.arrived_at = now;
    body.work_started_at = now;
  }
  if (params.status === 'COMPLETED') body.completed_at = now;

  const { data: existing } = await dbQuery<Visit[]>(
    `visits?id=eq.${encodeURIComponent(params.visit_id)}&select=id,status&limit=1`
  );
  const current = existing?.[0];
  if (!current) {
    throw new Error(`Visit not found: ${params.visit_id}`);
  }

  assertVisitTransition(current.id, current.status, params.status);

  const { data, error } = await dbQuery<Visit[]>(
    `visits?id=eq.${encodeURIComponent(current.id)}&status=eq.${encodeURIComponent(current.status)}`,
    {
      method: 'PATCH',
      body,
    }
  );

  if (error) {
    throw new Error(`Failed to update visit status: ${error}`);
  }
  if (!data?.[0]) {
    throw new WorkflowViolationError('Visit changed while this update was in flight', [
      `Expected status '${current.status}'; it no longer holds. Re-read the visit and retry.`,
    ]);
  }

  return data[0];
}

export async function createDefect(params: {
  asset_id?: string;
  work_order_id?: string;
  title: string;
  description: string;
  severity?: 'CRITICAL' | 'MAJOR' | 'MINOR' | 'ADVISORY';
  remedial_action_required?: string;
  estimated_cost_gbp?: number;
}): Promise<any> {
  const { data, error } = await dbQuery<any[]>('defects', {
    method: 'POST',
    body: {
      asset_id: params.asset_id || null,
      work_order_id: params.work_order_id || null,
      title: params.title,
      description: params.description,
      severity: params.severity || 'MAJOR',
      status: 'OPEN',
      remedial_action_required: params.remedial_action_required || null,
      estimated_cost_gbp: params.estimated_cost_gbp || null,
    },
  });

  if (error || !data?.[0]) {
    throw new Error(`Failed to create defect: ${error || 'Unknown error'}`);
  }

  return data[0];
}

export async function completeWorkOrder(params: {
  work_order_id: string;
  completion_notes?: string;
  actual_cost_gbp?: number;
  actual_revenue_gbp?: number;
  /** Manager override for the completion evidence gate. Audited when used. */
  managerOverride?: boolean;
  overrideReason?: string;
  overridingPersonId?: string;
}): Promise<WorkOrder> {
  const { data: existing } = await dbQuery<WorkOrder[]>(
    `work_orders?id=eq.${encodeURIComponent(params.work_order_id)}&select=id,work_order_number,status&limit=1`
  );
  const current = existing?.[0];
  if (!current) {
    throw new Error(`Work order not found: ${params.work_order_id}`);
  }

  assertWorkOrderTransition(current.work_order_number || current.id, current.status, 'COMPLETED');

  if (current.status !== 'COMPLETED') {
    const gate = await validateEvidenceGate(
      current.id,
      params.managerOverride === true,
      params.overrideReason,
      params.overridingPersonId
    );
    if (!gate.allowed) {
      throw new WorkflowViolationError('Completion blocked by the evidence gate', gate.blockingReasons);
    }
  }

  const now = new Date().toISOString();
  const { data, error } = await dbQuery<WorkOrder[]>(
    `work_orders?id=eq.${encodeURIComponent(current.id)}&status=eq.${encodeURIComponent(current.status)}`, {
    method: 'PATCH',
    body: {
      status: 'COMPLETED',
      disposition_state: 'NONE',
      actual_completion_at: now,
      closure_notes: params.completion_notes || 'Work completed in accordance with service specification.',
      total_cost_gbp: params.actual_cost_gbp || null,
      total_revenue_gbp: params.actual_revenue_gbp || null,
      billing_status: 'READY_TO_INVOICE',
    },
  });

  if (error) {
    throw new Error(`Failed to complete work order: ${error}`);
  }
  if (!data?.[0]) {
    throw new WorkflowViolationError('Work order changed while completion was in flight', [
      `Expected status '${current.status}'; it no longer holds. Re-read the work order and retry.`,
    ]);
  }

  return data[0];
}

/**
 * Assigns an internal TAFM engineer to a work order.
 * Validates engineer identity against canonical persons + organisation_memberships,
 * updates lead_engineer_id, schedules a visit, and records audit trail.
 */
export async function assignWorkOrderInternalEngineer(params: {
  work_order_id: string;
  engineer_person_id: string;
  scheduled_start_at?: string;
  scheduled_end_at?: string;
  session?: UserSession;
}): Promise<{ workOrder: WorkOrder; visit: Visit }> {
  // 1. Validate engineer is an active TAFM team member with eligible role
  const engineer = await validateInternalEngineer(params.engineer_person_id);
  if (!engineer) {
    throw new Error(
      'Invalid or ineligible internal engineer. Must be an active TAFM internal team member.'
    );
  }

  // 2. Update work order with lead_engineer_id and status SCHEDULED
  const { data: woData, error: woError } = await dbQuery<WorkOrder[]>(
    `work_orders?id=eq.${encodeURIComponent(params.work_order_id)}`,
    {
      method: 'PATCH',
      body: {
        lead_engineer_id: params.engineer_person_id,
        status: 'SCHEDULED',
        disposition_state: 'NONE',
      },
    }
  );

  if (woError || !woData?.[0]) {
    throw new Error(`Failed to assign engineer to work order: ${woError || 'Database error'}`);
  }

  // 3. Create or update visit for this work order and engineer
  const now = new Date();
  const scheduledStart = params.scheduled_start_at || now.toISOString();
  const scheduledEnd =
    params.scheduled_end_at || new Date(now.getTime() + 7200000).toISOString();

  const { data: existingVisits } = await dbQuery<Visit[]>(
    `visits?work_order_id=eq.${encodeURIComponent(params.work_order_id)}&order=created_at.desc&limit=1`
  );

  let visit: Visit;
  if (existingVisits && existingVisits.length > 0) {
    const { data: updatedVisit, error: vErr } = await dbQuery<Visit[]>(
      `visits?id=eq.${encodeURIComponent(existingVisits[0].id)}`,
      {
        method: 'PATCH',
        body: {
          assigned_resource_id: params.engineer_person_id,
          status: 'CONFIRMED',
          scheduled_start_at: scheduledStart,
          scheduled_end_at: scheduledEnd,
        },
      }
    );
    if (vErr || !updatedVisit?.[0]) {
      throw new Error(`Failed to update visit: ${vErr || 'Database error'}`);
    }
    visit = updatedVisit[0];
  } else {
    visit = await createVisit({
      work_order_id: params.work_order_id,
      assigned_resource_id: params.engineer_person_id,
      scheduled_start_at: scheduledStart,
      scheduled_end_at: scheduledEnd,
    });
  }

  // 4. Record audit event
  await recordAuditEvent({
    event_type: 'WORK_ORDER_ASSIGNED_INTERNAL_ENGINEER',
    object_type: 'work_order',
    object_id: params.work_order_id,
    actor_id: params.session?.personId,
    actor_type: params.session ? 'HUMAN' : 'SYSTEM',
    after_state: {
      lead_engineer_id: params.engineer_person_id,
      engineer_name: `${engineer.first_name} ${engineer.last_name}`,
      visit_id: visit.id,
    },
    reason: `Assigned internal engineer ${engineer.first_name} ${engineer.last_name}`,
    source: 'OPERATIONS',
  });

  return { workOrder: woData[0], visit };
}

/**
 * Assigns an external contractor organisation to a work order.
 * Creates canonical work_assignment and logs audit trail.
 */
export async function assignWorkOrderContractor(params: {
  work_order_id: string;
  contractor_org_id: string;
  session?: UserSession;
}): Promise<WorkAssignment> {
  const assignment = await createWorkAssignment({
    work_order_id: params.work_order_id,
    provider_org_id: params.contractor_org_id,
    source: 'MANUAL',
  });

  await recordAuditEvent({
    event_type: 'WORK_ORDER_ASSIGNED_CONTRACTOR',
    object_type: 'work_order',
    object_id: params.work_order_id,
    actor_id: params.session?.personId,
    actor_type: params.session ? 'HUMAN' : 'SYSTEM',
    after_state: {
      provider_org_id: params.contractor_org_id,
      assignment_id: assignment.id,
    },
    reason: `Assigned external contractor organisation ${params.contractor_org_id}`,
    source: 'OPERATIONS',
  });

  return assignment;
}

export async function updateWorkOrderStatus(
  id: string,
  status: WorkStatus,
  metadata?: {
    session?: UserSession;
    notes?: string;
    /** Manager override for the completion evidence gate. Audited when used. */
    managerOverride?: boolean;
    overrideReason?: string;
  }
): Promise<WorkOrder> {
  const isUuidRef = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  const lookupFilter = isUuidRef
    ? `id=eq.${encodeURIComponent(id)}`
    : `work_order_number=eq.${encodeURIComponent(id)}`;

  // Resolve current state before writing. The state machine, the evidence gate
  // and the closure check all need the status we are moving *from*; without
  // this read the rules below cannot be applied at all.
  const { data: existing } = await dbQuery<WorkOrder[]>(
    `work_orders?${lookupFilter}&select=id,work_order_number,status,billing_status&limit=1`
  );
  const current = existing?.[0];
  if (!current) {
    throw new Error(`Work order not found: ${id}`);
  }

  assertWorkOrderTransition(current.work_order_number || current.id, current.status, status);

  // Completion must satisfy the evidence gate (mandatory tasks done, no
  // rejected evidence) unless a manager records an audited override.
  if (status === 'COMPLETED' && current.status !== 'COMPLETED') {
    const gate = await validateEvidenceGate(
      current.id,
      metadata?.managerOverride === true,
      metadata?.overrideReason,
      metadata?.session?.personId
    );
    if (!gate.allowed) {
      throw new WorkflowViolationError('Completion blocked by the evidence gate', gate.blockingReasons);
    }
  }

  // Closure has commercial prerequisites beyond the transition itself.
  if (status === 'CLOSED' && current.status !== 'CLOSED') {
    const closure = await validateWorkOrderClosure(current.id);
    if (!closure.canClose) {
      throw new WorkflowViolationError('Work order cannot be closed', closure.unresolvedReasons);
    }
  }

  const now = new Date().toISOString();
  const patchBody: Record<string, any> = {
    status,
    updated_at: now,
  };

  if (status === 'COMPLETED') {
    patchBody.actual_completion_at = now;
    // READY_TO_INVOICE is the persisted vocabulary for work_orders.billing_status
    // (UNBILLED | WIP | READY_TO_INVOICE | INVOICED). This previously wrote
    // READY_FOR_BILLING, which is the orchestrator's in-memory BillingState
    // value and matches no billing query — completed work silently vanished
    // from the unbilled queues.
    patchBody.billing_status = 'READY_TO_INVOICE';
  } else if (status === 'CLOSED') {
    patchBody.closed_at = now;
    if (metadata?.session?.personId) {
      patchBody.closed_by_id = metadata.session.personId;
    }
    if (metadata?.notes) {
      patchBody.closure_notes = metadata.notes;
    }
  }

  // Write against the exact row AND the status we validated. If a concurrent
  // request moved the work order in between, zero rows match and we fail
  // rather than applying a transition that was never checked.
  const { data, error } = await dbQuery<WorkOrder[]>(
    `work_orders?id=eq.${encodeURIComponent(current.id)}&status=eq.${encodeURIComponent(current.status)}`,
    {
      method: 'PATCH',
      body: patchBody,
    }
  );

  if (error) {
    throw new Error(`Failed to update work order status: ${error}`);
  }
  if (!data?.[0]) {
    throw new WorkflowViolationError('Work order changed while this update was in flight', [
      `Expected status '${current.status}'; it no longer holds. Re-read the work order and retry.`,
    ]);
  }

  return data[0];
}

export async function deleteWorkOrder(id: string): Promise<boolean> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  let resolvedId = id;
  if (!isUuid) {
    const { data: wo } = await dbQuery<WorkOrder[]>(
      `work_orders?work_order_number=eq.${encodeURIComponent(id)}&select=id&limit=1`
    );
    if (!wo?.[0]?.id) return false;
    resolvedId = wo[0].id;
  }

  // Null out or remove non-cascading references
  await Promise.all([
    dbQuery(`quotes?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { work_order_id: null },
    }),
    dbQuery(`quotes?converted_work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { converted_work_order_id: null },
    }),
    dbQuery(`purchase_orders?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { work_order_id: null },
    }),
    dbQuery(`client_invoice_lines?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { work_order_id: null },
    }),
    dbQuery(`supplier_invoices?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { work_order_id: null },
    }),
    dbQuery(`supplier_invoices?matched_work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { matched_work_order_id: null },
    }),
    dbQuery(`supplier_invoice_lines?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { work_order_id: null },
    }),
    dbQuery(`maintenance_occurrences?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'PATCH',
      body: { work_order_id: null },
    }),
    dbQuery(`field_captures?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'DELETE',
    }),
    dbQuery(`revenue_exposures?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'DELETE',
    }),
    dbQuery(`cost_attributions?work_order_id=eq.${encodeURIComponent(resolvedId)}`, {
      method: 'DELETE',
    }),
  ]);

  const { error } = await dbQuery(`work_orders?id=eq.${encodeURIComponent(resolvedId)}`, {
    method: 'DELETE',
  });

  if (error) {
    throw new Error(`Failed to delete work order: ${error}`);
  }

  return true;
}

export * from './engineers';
export * from './sla-resolver';


