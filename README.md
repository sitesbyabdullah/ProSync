# ProSync — Teacher Academic Management System

This is the starter project for ProSync. It includes a React + TypeScript frontend and an Express + TypeScript backend scaffold.

## What is included
- Responsive teacher dashboard starter UI with sample/demo data
- Frontend and backend folder structure
- Prisma schema starter for PostgreSQL
- Environment variable examples
- Basic API health-check route
- Setup instructions

## Important
This is **Phase 1 (starter scaffold)**, not the complete production system. Login, admin approval, attendance persistence, reports, exports, backups and permissions still need to be implemented and tested in later phases.

Use fake student information while developing. Do not enter real student records until you have permission from the institution and appropriate security controls are in place.

## Requirements
- Node.js 20 LTS or newer
- npm
- VS Code (recommended)
- PostgreSQL database for the backend when you reach database setup

Python is not required for this React/Node version.

## Run the frontend
Open a terminal in the `frontend` folder:

```bash
npm install
npm run dev
```

Then open the local address printed in the terminal (usually http://localhost:5173).

## Run the backend
Open a second terminal in the `backend` folder:

```bash
npm install
cp .env.example .env
npm run dev
```

On Windows PowerShell, if `cp` does not work, use:
```powershell
Copy-Item .env.example .env
```

The backend health check is at `http://localhost:4000/api/health`.

## Database
The Prisma schema is in `backend/prisma/schema.prisma`. Configure `DATABASE_URL` in `backend/.env` before running Prisma commands. Do not commit `.env` files.

## Suggested build order
1. Install and run the starter project.
2. Implement secure signup/login and role permissions.
3. Add school/class/subject and teacher assignment records.
4. Build student directory and profiles.
5. Implement attendance with duplicate prevention and edit history.
6. Add exams, marks, homework and complaints.
7. Add reports and PDF/CSV/XLSX exports.
8. Add backup/restore, audit logs and deployment hardening.
