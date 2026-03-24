import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import {
  createStatusPageSchema,
  updateStatusPageSchema,
} from "@/lib/validators/status-page";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const statusPages = await prisma.statusPage.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(statusPages);
  } catch (error) {
    console.error("GET /api/status-pages error:", error);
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
    const parsed = createStatusPageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Check slug uniqueness
    const existingSlug = await prisma.statusPage.findUnique({
      where: { slug: parsed.data.slug },
    });
    if (existingSlug) {
      return NextResponse.json(
        { error: "A status page with this slug already exists" },
        { status: 409 }
      );
    }

    // Verify all monitorIds belong to the user
    if (parsed.data.monitorIds.length > 0) {
      const monitors = await prisma.monitor.findMany({
        where: {
          id: { in: parsed.data.monitorIds },
          userId: session.user.id,
        },
      });
      if (monitors.length !== parsed.data.monitorIds.length) {
        return NextResponse.json(
          { error: "One or more monitors not found" },
          { status: 400 }
        );
      }
    }

    const statusPage = await prisma.statusPage.create({
      data: {
        userId: session.user.id,
        slug: parsed.data.slug,
        title: parsed.data.title,
        description: parsed.data.description,
        monitorIds: parsed.data.monitorIds,
        isPublic: parsed.data.isPublic,
        customDomain: parsed.data.customDomain,
      },
    });

    return NextResponse.json(statusPage, { status: 201 });
  } catch (error) {
    console.error("POST /api/status-pages error:", error);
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
        { error: "Status page id is required in body" },
        { status: 400 }
      );
    }

    const existing = await prisma.statusPage.findUnique({ where: { id } });
    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const parsed = updateStatusPageSchema.safeParse(updateFields);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Check slug uniqueness if slug is being changed
    if (parsed.data.slug && parsed.data.slug !== existing.slug) {
      const existingSlug = await prisma.statusPage.findUnique({
        where: { slug: parsed.data.slug },
      });
      if (existingSlug) {
        return NextResponse.json(
          { error: "A status page with this slug already exists" },
          { status: 409 }
        );
      }
    }

    // Verify monitorIds ownership if provided
    if (parsed.data.monitorIds && parsed.data.monitorIds.length > 0) {
      const monitors = await prisma.monitor.findMany({
        where: {
          id: { in: parsed.data.monitorIds },
          userId: session.user.id,
        },
      });
      if (monitors.length !== parsed.data.monitorIds.length) {
        return NextResponse.json(
          { error: "One or more monitors not found" },
          { status: 400 }
        );
      }
    }

    const statusPage = await prisma.statusPage.update({
      where: { id },
      data: {
        ...(parsed.data.slug !== undefined && { slug: parsed.data.slug }),
        ...(parsed.data.title !== undefined && { title: parsed.data.title }),
        ...(parsed.data.description !== undefined && {
          description: parsed.data.description,
        }),
        ...(parsed.data.monitorIds !== undefined && {
          monitorIds: parsed.data.monitorIds,
        }),
        ...(parsed.data.isPublic !== undefined && {
          isPublic: parsed.data.isPublic,
        }),
        ...(parsed.data.customDomain !== undefined && {
          customDomain: parsed.data.customDomain,
        }),
      },
    });

    return NextResponse.json(statusPage);
  } catch (error) {
    console.error("PUT /api/status-pages error:", error);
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
        { error: "Status page id is required (query param 'id' or body 'id')" },
        { status: 400 }
      );
    }

    const existing = await prisma.statusPage.findUnique({ where: { id } });
    if (!existing || existing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await prisma.statusPage.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/status-pages error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
