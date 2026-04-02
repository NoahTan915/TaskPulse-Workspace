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

const createTaskSchema = z.object({
  title: z.string().min(1, "Task title is required").max(200),
  description: z.string().max(2000).optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueDate: z.string().datetime().optional().nullable(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueDate: z.string().datetime().optional().nullable(),
  position: z.number().int().min(0).optional(),
  columnId: z.string().optional(),
});

const reorderSchema = z.object({
  taskId: z.string(),
  sourceColumnId: z.string(),
  destinationColumnId: z.string(),
  newPosition: z.number().int().min(0),
});

interface RouteParams {
  params: { boardId: string; columnId: string };
}

export async function POST(request: NextRequest, { params }: RouteParams) {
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

    // Handle reorder operation
    if (body.taskId && body.sourceColumnId !== undefined) {
      const reorderValidation = reorderSchema.safeParse(body);
      if (!reorderValidation.success) {
        return badRequest(reorderValidation.error.errors[0].message);
      }

      const { taskId, sourceColumnId, destinationColumnId, newPosition } =
        reorderValidation.data;

      // Verify both columns belong to this board
      const [sourceCol, destCol] = await Promise.all([
        prisma.column.findFirst({
          where: { id: sourceColumnId, boardId: params.boardId },
        }),
        prisma.column.findFirst({
          where: { id: destinationColumnId, boardId: params.boardId },
        }),
      ]);

      if (!sourceCol || !destCol) {
        return notFound("Column not found");
      }

      if (sourceColumnId === destinationColumnId) {
        // Reorder within the same column
        const tasks = await prisma.task.findMany({
          where: { columnId: sourceColumnId },
          orderBy: { position: "asc" },
        });

        const taskIndex = tasks.findIndex((t) => t.id === taskId);
        if (taskIndex === -1) return notFound("Task not found");

        const [movedTask] = tasks.splice(taskIndex, 1);
        tasks.splice(newPosition, 0, movedTask);

        await prisma.$transaction(
          tasks.map((task, index) =>
            prisma.task.update({
              where: { id: task.id },
              data: { position: index },
            })
          )
        );
      } else {
        // Move to a different column
        const task = await prisma.task.findFirst({
          where: { id: taskId, columnId: sourceColumnId },
        });

        if (!task) return notFound("Task not found");

        // Remove from source and reorder
        const sourceTasks = await prisma.task.findMany({
          where: { columnId: sourceColumnId, id: { not: taskId } },
          orderBy: { position: "asc" },
        });

        // Get destination tasks and insert
        const destTasks = await prisma.task.findMany({
          where: { columnId: destinationColumnId },
          orderBy: { position: "asc" },
        });

        destTasks.splice(newPosition, 0, task);

        await prisma.$transaction([
          // Update moved task's column
          prisma.task.update({
            where: { id: taskId },
            data: {
              columnId: destinationColumnId,
              position: newPosition,
            },
          }),
          // Reorder source column
          ...sourceTasks.map((t, index) =>
            prisma.task.update({
              where: { id: t.id },
              data: { position: index },
            })
          ),
          // Reorder destination column
          ...destTasks
            .filter((t) => t.id !== taskId)
            .map((t, index) =>
              prisma.task.update({
                where: { id: t.id },
                data: {
                  position: index >= newPosition ? index + 1 : index,
                },
              })
            ),
        ]);
      }

      // Return updated board data
      const updatedBoard = await prisma.board.findFirst({
        where: { id: params.boardId },
        include: {
          columns: {
            include: {
              tasks: { orderBy: { position: "asc" } },
            },
            orderBy: { position: "asc" },
          },
        },
      });

      return NextResponse.json(updatedBoard);
    }

    // Handle normal task creation
    const validation = createTaskSchema.safeParse(body);
    if (!validation.success) {
      return badRequest(validation.error.errors[0].message);
    }

    const maxPosition = await prisma.task.aggregate({
      where: { columnId: params.columnId },
      _max: { position: true },
    });

    const nextPosition = (maxPosition._max.position ?? -1) + 1;

    const task = await prisma.task.create({
      data: {
        title: validation.data.title,
        description: validation.data.description || null,
        priority: validation.data.priority || "MEDIUM",
        dueDate: validation.data.dueDate
          ? new Date(validation.data.dueDate)
          : null,
        position: nextPosition,
        columnId: params.columnId,
      },
    });

    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    console.error("Error in tasks route:", error);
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
    const { taskId, ...updateData } = body;

    if (!taskId) return badRequest("taskId is required");

    const validation = updateTaskSchema.safeParse(updateData);
    if (!validation.success) {
      return badRequest(validation.error.errors[0].message);
    }

    const task = await prisma.task.findFirst({
      where: { id: taskId },
      include: { column: true },
    });

    if (!task || task.column.boardId !== params.boardId) {
      return notFound("Task not found");
    }

    const data: Record<string, unknown> = { ...validation.data };
    if (data.dueDate !== undefined) {
      data.dueDate = data.dueDate ? new Date(data.dueDate as string) : null;
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating task:", error);
    return serverError();
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) return unauthorized();

    const board = await prisma.board.findFirst({
      where: { id: params.boardId, userId },
    });
    if (!board) return notFound("Board not found");

    const { searchParams } = new URL(request.url);
    const taskId = searchParams.get("taskId");

    if (!taskId) return badRequest("taskId is required");

    const task = await prisma.task.findFirst({
      where: { id: taskId },
      include: { column: true },
    });

    if (!task || task.column.boardId !== params.boardId) {
      return notFound("Task not found");
    }

    await prisma.task.delete({
      where: { id: taskId },
    });

    // Reorder remaining tasks
    const remainingTasks = await prisma.task.findMany({
      where: { columnId: task.columnId },
      orderBy: { position: "asc" },
    });

    if (remainingTasks.length > 0) {
      await prisma.$transaction(
        remainingTasks.map((t, index) =>
          prisma.task.update({
            where: { id: t.id },
            data: { position: index },
          })
        )
      );
    }

    return NextResponse.json({ message: "Task deleted" });
  } catch (error) {
    console.error("Error deleting task:", error);
    return serverError();
  }
}
