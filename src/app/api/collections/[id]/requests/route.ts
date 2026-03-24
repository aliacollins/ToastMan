import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import {
  createRequestSchema,
  updateRequestSchema,
} from "@/lib/validators/collection";

type RouteContext = { params: Promise<{ id: string }> };

async function verifyCollectionOwnership(collectionId: string, userId: string) {
  const collection = await prisma.collection.findUnique({
    where: { id: collectionId },
  });
  if (!collection || collection.userId !== userId) {
    return null;
  }
  return collection;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const collection = await verifyCollectionOwnership(id, session.user.id);
    if (!collection) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const requests = await prisma.request.findMany({
      where: { collectionId: id },
      orderBy: { sortOrder: "asc" },
    });

    return NextResponse.json(requests);
  } catch (error) {
    console.error("GET /api/collections/[id]/requests error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const collection = await verifyCollectionOwnership(id, session.user.id);
    if (!collection) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = createRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const newRequest = await prisma.request.create({
      data: {
        collectionId: id,
        name: parsed.data.name,
        url: parsed.data.url,
        method: parsed.data.method,
        headers: parsed.data.headers ? JSON.parse(JSON.stringify(parsed.data.headers)) : undefined,
        body: parsed.data.body ? JSON.parse(JSON.stringify(parsed.data.body)) : undefined,
        sortOrder: parsed.data.sortOrder,
      },
    });

    return NextResponse.json(newRequest, { status: 201 });
  } catch (error) {
    console.error("POST /api/collections/[id]/requests error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const collection = await verifyCollectionOwnership(id, session.user.id);
    if (!collection) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const body = await request.json();
    const { id: requestId, ...updateFields } = body;

    if (!requestId) {
      return NextResponse.json(
        { error: "Request id is required in body" },
        { status: 400 }
      );
    }

    // Verify the request belongs to this collection
    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });
    if (!existingRequest || existingRequest.collectionId !== id) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    const parsed = updateRequestSchema.safeParse(updateFields);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.url !== undefined) data.url = parsed.data.url;
    if (parsed.data.method !== undefined) data.method = parsed.data.method;
    if (parsed.data.headers !== undefined) data.headers = parsed.data.headers;
    if (parsed.data.body !== undefined) data.body = parsed.data.body;
    if (parsed.data.sortOrder !== undefined) data.sortOrder = parsed.data.sortOrder;

    const updatedRequest = await prisma.request.update({
      where: { id: requestId },
      data,
    });

    return NextResponse.json(updatedRequest);
  } catch (error) {
    console.error("PUT /api/collections/[id]/requests error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;

    const collection = await verifyCollectionOwnership(id, session.user.id);
    if (!collection) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Accept request id from query param or body
    let requestId: string | null =
      request.nextUrl.searchParams.get("requestId");

    if (!requestId) {
      try {
        const body = await request.json();
        requestId = body.id || body.requestId || null;
      } catch {
        // No body provided
      }
    }

    if (!requestId) {
      return NextResponse.json(
        { error: "Request id is required (query param 'requestId' or body 'id')" },
        { status: 400 }
      );
    }

    // Verify the request belongs to this collection
    const existingRequest = await prisma.request.findUnique({
      where: { id: requestId },
    });
    if (!existingRequest || existingRequest.collectionId !== id) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    await prisma.request.delete({ where: { id: requestId } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/collections/[id]/requests error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
