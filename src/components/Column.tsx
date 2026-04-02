"use client";

import { useState } from "react";
import { Droppable } from "@hello-pangea/dnd";
import { ColumnType, TaskType, Priority } from "@/types";
import TaskCard from "./TaskCard";
import CreateTaskModal from "./CreateTaskModal";
import { cn } from "@/lib/utils";

interface ColumnProps {
  column: ColumnType;
  boardId: string;
  onAddTask: (
    columnId: string,
    task: {
      title: string;
      description?: string;
      priority: Priority;
      dueDate?: string;
    }
  ) => Promise<void>;
  onUpdateTask: (taskId: string, data: Partial<TaskType>) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onUpdateColumn: (columnId: string, title: string) => Promise<void>;
  onDeleteColumn: (columnId: string) => Promise<void>;
}

export default function Column({
  column,
  boardId,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateColumn,
  onDeleteColumn,
}: ColumnProps) {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState(column.title);
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  const handleTitleSave = async () => {
    if (!editTitle.trim() || editTitle.trim() === column.title) {
      setEditTitle(column.title);
      setIsEditingTitle(false);
      return;
    }
    await onUpdateColumn(column.id, editTitle.trim());
    setIsEditingTitle(false);
  };

  const handleDeleteColumn = async () => {
    const taskCount = column.tasks.length;
    const message =
      taskCount > 0
        ? `Delete "${column.title}" and its ${taskCount} task${taskCount > 1 ? "s" : ""}?`
        : `Delete column "${column.title}"?`;

    if (!confirm(message)) return;
    await onDeleteColumn(column.id);
  };

  return (
    <div className="flex w-72 flex-shrink-0 flex-col rounded-lg bg-gray-100">
      {/* Column Header */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        {isEditingTitle ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleTitleSave();
              if (e.key === "Escape") {
                setEditTitle(column.title);
                setIsEditingTitle(false);
              }
            }}
            className="input-field mr-2 text-sm font-semibold"
            autoFocus
            maxLength={50}
          />
        ) : (
          <div className="flex items-center gap-2">
            <h3
              className="cursor-pointer text-sm font-semibold text-gray-700"
              onDoubleClick={() => setIsEditingTitle(true)}
            >
              {column.title}
            </h3>
            <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-gray-200 px-1.5 text-xs font-medium text-gray-600">
              {column.tasks.length}
            </span>
          </div>
        )}

        <div className="relative flex items-center gap-1">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex h-7 w-7 items-center justify-center rounded text-gray-500 hover:bg-gray-200 hover:text-gray-700"
            title="Add task"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z" />
            </svg>
          </button>

          <button
            onClick={() => setShowColumnMenu(!showColumnMenu)}
            className="flex h-7 w-7 items-center justify-center rounded text-gray-500 hover:bg-gray-200 hover:text-gray-700"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-4 w-4"
            >
              <path d="M10 3a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM10 8.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM11.5 15.5a1.5 1.5 0 10-3 0 1.5 1.5 0 003 0z" />
            </svg>
          </button>

          {showColumnMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowColumnMenu(false)}
              />
              <div className="absolute right-0 top-8 z-20 w-36 rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
                <button
                  onClick={() => {
                    setShowColumnMenu(false);
                    setIsEditingTitle(true);
                  }}
                  className="block w-full px-3 py-1.5 text-left text-sm text-gray-700 hover:bg-gray-50"
                >
                  Rename
                </button>
                <button
                  onClick={() => {
                    setShowColumnMenu(false);
                    handleDeleteColumn();
                  }}
                  className="block w-full px-3 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  Delete Column
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Task List */}
      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={cn(
              "column-scroll flex-1 space-y-2 overflow-y-auto px-3 pb-3",
              snapshot.isDraggingOver && "bg-brand-50/50",
              column.tasks.length === 0 && "min-h-[80px]"
            )}
          >
            {column.tasks.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                boardId={boardId}
                onUpdate={onUpdateTask}
                onDelete={onDeleteTask}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <CreateTaskModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={(task) => onAddTask(column.id, task)}
        columnTitle={column.title}
      />
    </div>
  );
}
