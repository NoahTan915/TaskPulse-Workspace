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

const updateBoardSchema = z.object({
  title: z.string().min(1, "Board title is required").max(100),
});

interface RouteParams {
  params: { boardId: string };
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const board = await prisma.board.findFirst({
      where: { id: params.boardId, userId },
      include: {
        columns: {
          include: {
            tasks: {
              orderBy: { position: "asc" },
            },
          },
          orderBy: { position: "asc" },
        },
      },
    });

    if (!board) return notFound("Board not found");

    return NextResponse.json(board);
  } catch (error) {
    console.error("Error fetching board:", error);
    return serverError();
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const board = await prisma.board.findFirst({
      where: { id: params.boardId, userId },
    });

    if (!board) return notFound("Board not found");

    const body = await request.json();
    const validation = updateBoardSchema.safeParse(body);

    if (!validation.success) {
      return badRequest(validation.error.errors[0].message);
    }

    const updated = await prisma.board.update({
      where: { id: params.boardId },
      data: { title: validation.data.title },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating board:", error);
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

    await prisma.board.delete({
      where: { id: params.boardId },
    });

    return NextResponse.json({ message: "Board deleted" });
  } catch (error) {
    console.error("Error deleting board:", error);
    return serverError();
  }
}
