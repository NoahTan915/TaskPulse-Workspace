import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUserId, unauthorized, badRequest, serverError } from "@/lib/utils";
import { z } from "zod";

const createBoardSchema = z.object({
  title: z.string().min(1, "Board title is required").max(100),
});

export async function GET() {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const boards = await prisma.board.findMany({
      where: { userId },
      include: {
        _count: {
          select: { columns: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(boards);
  } catch (error) {
    console.error("Error fetching boards:", error);
    return serverError();
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const body = await request.json();
    const validation = createBoardSchema.safeParse(body);

    if (!validation.success) {
      return badRequest(validation.error.errors[0].message);
    }

    const board = await prisma.board.create({
      data: {
        title: validation.data.title,
        userId,
        columns: {
          create: [
            { title: "To Do", position: 0 },
            { title: "In Progress", position: 1 },
            { title: "Done", position: 2 },
          ],
        },
      },
      include: {
        columns: {
          include: { tasks: true },
          orderBy: { position: "asc" },
        },
      },
    });

    return NextResponse.json(board, { status: 201 });
  } catch (error) {
    console.error("Error creating board:", error);
    return serverError();
  }
}
