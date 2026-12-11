/**
 * CONTRACTOR ASSIGNMENT ACCEPT API — /api/contractor/assignments/[id]/accept (Phase 0M Addendum)
 * ==============================================================================================
 * Updates assignment status to ACCEPTED and advances WorkOrder status to IN_PROGRESS / SCHEDULED.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession } from '@/server/identity';
import { dbQuery } from '@/server/db/client';
import { assertAssignmentTransition, isWorkflowViolation, updateWorkOrderStatus } from '@/server/work';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const isViewAs = !!session.viewAsContext?.isViewAs;
    if (session.orgType !== 'CONTRACTOR' && !isViewAs && session.orgType !== 'ENTIREFM') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id: assignmentId } = await params;

    // 1. Fetch assignment.
    // The canonical table is work_assignments. This route previously queried
    // work_order_assignments, which does not exist in the schema, inside a
    // try/catch that swallowed the failure — so no acceptance was ever recorded.
    const { data: assignments } = await dbQuery<any[]>(
      `work_assignments?id=eq.${encodeURIComponent(assignmentId)}&select=*,work_order:work_orders(*)`
    );
    const assignment = assignments?.[0];

    // If assignment table has no match or is legacy, check work_orders by ID
    let workOrderId = assignment?.work_order_id;
    if (!assignment) {
      const { data: woList } = await dbQuery<any[]>(
        `work_orders?id=eq.${encodeURIComponent(assignmentId)}&select=id,work_order_number,status`
      );
      if (woList && woList.length > 0) {
        workOrderId = woList[0].id;
      }
    }

    // 2. Authorise: a contractor may only act on its own assignment.
    if (assignment && session.orgType === 'CONTRACTOR' && !isViewAs) {
      if (assignment.provider_org_id !== session.orgId) {
        return NextResponse.json(
          { error: 'Forbidden: this assignment belongs to another organisation' },
          { status: 403 }
        );
      }
    }

    // 3. Update assignment status, enforcing the assignment state machine.
    if (assignment) {
      try {
        assertAssignmentTransition(assignmentId, assignment.status, 'ACCEPTED');
      } catch (err) {
        if (isWorkflowViolation(err)) {
          return NextResponse.json(
            { error: err.message, code: err.code, reasons: err.reasons },
            { status: err.httpStatus }
          );
        }
        throw err;
      }

      const { error: assignmentError } = await dbQuery(
        `work_assignments?id=eq.${encodeURIComponent(assignmentId)}&status=eq.${encodeURIComponent(assignment.status)}`,
        {
          method: 'PATCH',
          body: {
            status: 'ACCEPTED',
            accepted_at: new Date().toISOString(),
          },
        }
      );
      if (assignmentError) {
        return NextResponse.json({ error: `Failed to record acceptance: ${assignmentError}` }, { status: 500 });
      }
    }

    // 4. Advance the work order through the enforced state machine
    // (ACCEPTED, not IN_PROGRESS — fieldwork has not begun).
    if (workOrderId) {
      try {
        await updateWorkOrderStatus(workOrderId, 'ACCEPTED', { session });
      } catch (err) {
        if (isWorkflowViolation(err)) {
          return NextResponse.json(
            { error: err.message, code: err.code, reasons: err.reasons },
            { status: err.httpStatus }
          );
        }
        throw err;
      }

      await dbQuery(`work_orders?id=eq.${encodeURIComponent(workOrderId)}`, {
        method: 'PATCH',
        body: { disposition_state: 'AWAITING_ENGINEER', updated_at: new Date().toISOString() },
      });
    }

    return NextResponse.json({
      success: true,
      assignment_id: assignmentId,
      status: 'ACCEPTED',
      message: 'Assignment accepted. Please allocate an operative or schedule attendance.',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Server error' }, { status: 500 });
  }
}
