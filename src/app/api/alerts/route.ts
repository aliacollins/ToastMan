import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import {
  createAlertChannelSchema,
  updateAlertChannelSchema,
} from "@/lib/validators/alert";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const channels = await prisma.alertChannel.findMany({
      where: { userId: session.user.id },
      include: {
        _count: {
          select: { monitorAlerts: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(channels);
  } catch (error) {
    console.error("GET /api/alerts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createAlertChannelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const channel = await prisma.alertChannel.create({
      data: {
        userId: session.user.id,
        type: parsed.data.type,
        name: parsed.data.name,
        config: parsed.data.config,
        isActive: parsed.data.isActive,
      },
    });

    return NextResponse.json(channel, { status: 201 });
  } catch (error) {
    console.error("POST /api/alerts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...updateFields } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Alert channel id is required in body" },
        { status: 400 }
      );
    }

    const existing = await prisma.alertChannel.findUnique({ where: { id } });
    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const parsed = updateAlertChannelSchema.safeParse(updateFields);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const channel = await prisma.alertChannel.update({
      where: { id },
      data: {
        ...(parsed.data.type !== undefined && { type: parsed.data.type }),
        ...(parsed.data.name !== undefined && { name: parsed.data.name }),
        ...(parsed.data.config !== undefined && { config: parsed.data.config }),
        ...(parsed.data.isActive !== undefined && {
          isActive: parsed.data.isActive,
        }),
      },
    });

    return NextResponse.json(channel);
  } catch (error) {
    console.error("PUT /api/alerts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Accept id from query param or body
    let id: string | null = request.nextUrl.searchParams.get("id");

    if (!id) {
      try {
        const body = await request.json();
        id = body.id || null;
      } catch {
        // No body provided
      }
    }

    if (!id) {
      return NextResponse.json(
        { error: "Alert channel id is required (query param 'id' or body 'id')" },
        { status: 400 }
      );
    }

    const existing = await prisma.alertChannel.findUnique({ where: { id } });
    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.alertChannel.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/alerts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
