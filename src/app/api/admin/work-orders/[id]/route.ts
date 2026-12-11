import { NextRequest, NextResponse } from 'next/server';
import { getCurrentSession, hasPermission } from '@/server/identity';
import { getWorkOrder, updateWorkOrderStatus, deleteWorkOrder, isWorkflowViolation, WorkStatus } from '@/server/work';
import { dbQuery } from '@/server/db/client';
import { denyWithoutPermission } from '@/server/identity/api-guard';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    // Auth was previously conditional on NODE_ENV === 'production', which left
    // these handlers open in every other environment, preview deployments
    // included. Authorisation is not an environment-specific concern.
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (session.orgType !== 'ENTIREFM') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const permissionDenied = denyWithoutPermission(session, 'operations:read');
    if (permissionDenied) return permissionDenied;

    const { id } = await context.params;
    const workOrder = await getWorkOrder(id);

    if (!workOrder) {
      return NextResponse.json({ success: false, error: 'Work order not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, workOrder });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    // Auth was previously conditional on NODE_ENV === 'production', which left
    // these handlers open in every other environment, preview deployments
    // included. Authorisation is not an environment-specific concern.
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (session.orgType !== 'ENTIREFM') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const permissionDenied = denyWithoutPermission(session, 'operations:write');
    if (permissionDenied) return permissionDenied;

    const { id } = await context.params;
    const body = await request.json();
    const { status, notes, priority, title, description } = body;

    let updatedWo;

    if (status) {
      updatedWo = await updateWorkOrderStatus(id, status as WorkStatus, {
        session,
        notes,
        managerOverride: body.manager_override === true,
        overrideReason: body.override_reason,
      });
    }

    // If other fields need updating
    if (priority || title || description) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      const filter = isUuid ? `id=eq.${encodeURIComponent(id)}` : `work_order_number=eq.${encodeURIComponent(id)}`;
      const updates: Record<string, any> = { updated_at: new Date().toISOString() };
      if (priority) updates.priority = priority;
      if (title) updates.title = title.trim();
      if (description) updates.description = description.trim();

      const { data, error } = await dbQuery(`work_orders?${filter}`, {
        method: 'PATCH',
        body: updates,
      });

      if (error) {
        throw new Error(error);
      }
      if (data?.[0]) updatedWo = data[0];
    }

    return NextResponse.json({ success: true, workOrder: updatedWo });
  } catch (error: any) {
    // Illegal transition, blocked evidence gate, unmet closure prerequisite or
    // a concurrent change: a client conflict, not a server fault.
    if (isWorkflowViolation(error)) {
      return NextResponse.json(
        { success: false, error: error.message, code: error.code, reasons: error.reasons },
        { status: error.httpStatus }
      );
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    // Auth was previously conditional on NODE_ENV === 'production', which left
    // these handlers open in every other environment, preview deployments
    // included. Authorisation is not an environment-specific concern.
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }
    if (session.orgType !== 'ENTIREFM') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const permissionDenied = denyWithoutPermission(session, 'operations:write');
    if (permissionDenied) return permissionDenied;

    const { id } = await context.params;
    await deleteWorkOrder(id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
