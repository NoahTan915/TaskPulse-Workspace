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

const updateColumnSchema = z.object({
  title: z.string().min(1).max(50).optional(),
  position: z.number().int().min(0).optional(),
});

interface RouteParams {
  params: { boardId: string; columnId: string };
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const board = await prisma.board.findFirst({
      where: { id: params.boardId, userId },
    });
    if (!board) return notFound("Board not found");

    const column = await prisma.column.findFirst({
      where: { id: params.columnId, boardId: params.boardId },
    });
    if (!column) return notFound("Column not found");

    const body = await request.json();
    const validation = updateColumnSchema.safeParse(body);

    if (!validation.success) {
      return badRequest(validation.error.errors[0].message);
    }

    const updated = await prisma.column.update({
      where: { id: params.columnId },
      data: validation.data,
      include: {
        tasks: {
          orderBy: { position: "asc" },
        },
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating column:", error);
    return serverError();
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const board = await prisma.board.findFirst({
      where: { id: params.boardId, userId },
    });
    if (!board) return notFound("Board not found");

    const column = await prisma.column.findFirst({
      where: { id: params.columnId, boardId: params.boardId },
    });
    if (!column) return notFound("Column not found");

    await prisma.column.delete({
      where: { id: params.columnId },
    });

    return NextResponse.json({ message: "Column deleted" });
  } catch (error) {
    console.error("Error deleting column:", error);
    return serverError();
  }
}
