import { NextRequest, NextResponse } from "next/server";
import { getAdminSession, logAdminAction } from "@/lib/admin/auth";
import { prisma } from "@/lib/db/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const twentyFourHoursAgo = new Date(
      Date.now() - 24 * 60 * 60 * 1000
    );

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        isDisabled: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            monitors: true,
            collections: true,
            alertChannels: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Count checks in last 24h for this user's monitors
    const checkCount = await prisma.monitorCheck.count({
      where: {
        monitor: { userId: id },
        createdAt: { gte: twentyFourHoursAgo },
      },
    });

    return NextResponse.json({
      ...user,
      checkCount24h: checkCount,
    });
  } catch (error) {
    console.error("Admin get user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    const body = await request.json();

    // Only allow updating specific fields
    const allowedFields: Record<string, unknown> = {};
    const changes: Record<string, unknown> = {};

    if (body.isDisabled !== undefined && typeof body.isDisabled === "boolean") {
      allowedFields.isDisabled = body.isDisabled;
      changes.isDisabled = body.isDisabled;
    }

    if (body.isAdmin !== undefined && typeof body.isAdmin === "boolean") {
      allowedFields.isAdmin = body.isAdmin;
      changes.isAdmin = body.isAdmin;
    }

    if (Object.keys(allowedFields).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { id },
      select: { id: true, isDisabled: true, isAdmin: true },
    });

    if (!existingUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: allowedFields,
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        isDisabled: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (changes.isDisabled !== undefined) {
      await logAdminAction(
        admin.adminId,
        changes.isDisabled ? "disable_user" : "enable_user",
        id,
        { isDisabled: changes.isDisabled },
        ip
      );
    }

    if (changes.isAdmin !== undefined) {
      await logAdminAction(
        admin.adminId,
        changes.isAdmin ? "grant_admin" : "revoke_admin",
        id,
        { isAdmin: changes.isAdmin },
        ip
      );
    }

    return NextResponse.json(updatedUser);
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    // Prevent self-deletion
    if (id === admin.adminId) {
      return NextResponse.json(
        { error: "Cannot delete your own account" },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Delete user (cascades to all related data)
    await prisma.user.delete({ where: { id } });

    await logAdminAction(
      admin.adminId,
      "delete_user",
      id,
      { email: user.email, name: user.name },
      ip
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
