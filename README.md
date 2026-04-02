# TaskFlow -- Fullstack Kanban Board

A drag-and-drop Kanban board for managing tasks across customizable columns.
Built with Next.js App Router, TypeScript, Prisma, and PostgreSQL.

## Tech Stack

| Layer    | Technology                              |
|----------|-----------------------------------------|
| Frontend | Next.js 14 (App Router), React 18       |
| Language | TypeScript                              |
| Styling  | Tailwind CSS                            |
| ORM      | Prisma                                  |
| Database | PostgreSQL 16                           |
| Auth     | NextAuth.js (credentials provider)      |
| DnD      | @hello-pangea/dnd                       |
| Infra    | Docker Compose (database)               |

## Features

- User authentication (sign up, sign in, sign out)
- Create, edit, and delete boards
- Create, edit, and delete columns within boards
- Create, edit, and delete tasks within columns
- Drag and drop tasks between columns
- Reorder tasks within a column
- Task priority levels (low, medium, high) and due dates
- Responsive design

## Architecture

```
taskflow/
|
|-- prisma/
|   +-- schema.prisma        Database schema
|
|-- src/
|   |-- app/
|   |   |-- api/
|   |   |   |-- auth/        NextAuth + signup endpoints
|   |   |   +-- boards/      CRUD for boards, columns, tasks
|   |   |-- (auth)/          Sign in / sign up pages
|   |   |-- layout.tsx       Root layout with providers
|   |   +-- page.tsx         Landing page
|   |-- components/          Board, Column, TaskCard, modals
|   |-- lib/                 Auth config, Prisma client, utils
|   +-- types/               TypeScript interfaces
|
|-- docker-compose.yml       PostgreSQL container
+-- .env.example             Environment variable template
```

### Data Model

```
User --(1:N)-- Board --(1:N)-- Column --(1:N)-- Task
                                                  |
                                          priority: LOW | MEDIUM | HIGH
                                          dueDate, position (for ordering)
```

## Getting Started

### Prerequisites

- Node.js >= 18
- Docker and Docker Compose
- npm

### 1. Clone and configure

```bash
git clone https://github.com/rodhfr/taskflow.git
cd taskflow
cp .env.example .env
```

### 2. Start the database

```bash
docker-compose up -d
```

### 3. Install dependencies and set up the database

```bash
npm install
npx prisma generate
npx prisma migrate dev --name init
```

### 4. Run the development server

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

## API Endpoints

All endpoints are under `/api`.

### Authentication

| Method | Path              | Description          |
|--------|-------------------|----------------------|
| POST   | /api/auth/signup  | Create account       |
| POST   | /api/auth/signin  | NextAuth sign in     |
| POST   | /api/auth/signout | NextAuth sign out    |

### Boards

| Method | Path                  | Auth | Description        |
|--------|-----------------------|------|--------------------|
| GET    | /api/boards           | Yes  | List user boards   |
| POST   | /api/boards           | Yes  | Create board       |
| GET    | /api/boards/:id       | Yes  | Get board detail   |
| PUT    | /api/boards/:id       | Yes  | Update board       |
| DELETE | /api/boards/:id       | Yes  | Delete board       |

### Columns

| Method | Path                                | Auth | Description        |
|--------|-------------------------------------|------|--------------------|
| GET    | /api/boards/:id/columns             | Yes  | List columns       |
| POST   | /api/boards/:id/columns             | Yes  | Create column      |
| PUT    | /api/boards/:id/columns/:columnId   | Yes  | Update column      |
| DELETE | /api/boards/:id/columns/:columnId   | Yes  | Delete column      |

### Tasks

| Method | Path                                              | Auth | Description     |
|--------|---------------------------------------------------|------|-----------------|
| POST   | /api/boards/:id/columns/:columnId/tasks           | Yes  | Create task     |
| PUT    | /api/boards/:id/columns/:columnId/tasks/:taskId   | Yes  | Update task     |
| DELETE | /api/boards/:id/columns/:columnId/tasks/:taskId   | Yes  | Delete task     |

## Environment Variables

| Variable       | Description                | Default                                                           |
|----------------|----------------------------|-------------------------------------------------------------------|
| DATABASE_URL   | PostgreSQL connection      | postgresql://taskflow:taskflow@localhost:5432/taskflow?schema=public |
| NEXTAUTH_SECRET| NextAuth encryption secret | (required)                                                        |
| NEXTAUTH_URL   | App base URL               | http://localhost:3000                                             |

## License

MIT
