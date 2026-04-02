import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedUserId,
  unauthorized,
  notFound,
  badRequest,
  serverError,
} from "@/lib/utils";
import { z } from "zod";

const createColumnSchema = z.object({
  title: z.string().min(1, "Column title is required").max(50),
});

interface RouteParams {
  params: { boardId: string };
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const board = await prisma.board.findFirst({
      where: { id: params.boardId, userId },
    });

    if (!board) return notFound("Board not found");

    const body = await request.json();
    const validation = createColumnSchema.safeParse(body);

    if (!validation.success) {
      return badRequest(validation.error.errors[0].message);
    }

    const maxPosition = await prisma.column.aggregate({
      where: { boardId: params.boardId },
      _max: { position: true },
    });

    const nextPosition = (maxPosition._max.position ?? -1) + 1;

    const column = await prisma.column.create({
      data: {
        title: validation.data.title,
        position: nextPosition,
        boardId: params.boardId,
      },
      include: {
        tasks: true,
      },
    });

    return NextResponse.json(column, { status: 201 });
  } catch (error) {
    console.error("Error creating column:", error);
    return serverError();
  }
}
