export type Priority = "LOW" | "MEDIUM" | "HIGH";

export interface TaskType {
  id: string;
  title: string;
  description: string | null;
  priority: Priority;
  dueDate: string | null;
  position: number;
  columnId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ColumnType {
  id: string;
  title: string;
  position: number;
  boardId: string;
  tasks: TaskType[];
  createdAt: string;
  updatedAt: string;
}

export interface BoardType {
  id: string;
  title: string;
  userId: string;
  columns: ColumnType[];
  createdAt: string;
  updatedAt: string;
}

export interface BoardSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  _count: {
    columns: number;
  };
}
