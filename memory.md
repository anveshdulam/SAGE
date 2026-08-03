# SAGE - Project Memory & Progress

## Current Status
Based on the `build-plan.md`, **Phase 0** and **Phase 1** are largely completed:
- **Phase 0 (Foundation)**: Supabase project configured (`.env` and `.env.example` setup), monorepo structure created (`/frontend` and `/backend` directories present).
- **Phase 1 (Core RAG & Auth)**: 
  - Supabase Auth endpoints implemented in `/backend/app/routers/auth.py`.
  - PDF upload, text parsing, chunking, and embeddings pipeline implemented in `/backend/app/routers/upload.py`.
  - Database migrations for pgvector setup are present (`001_create_tables.sql`).

## Recent Changes & Fixes
- **Tailwind CSS v4 Configuration**: Fixed the Vite error caused by using the older v3 config syntax in Tailwind v4. 
  - Updated `postcss.config.js` to use `@tailwindcss/postcss`.
  - Installed `@tailwindcss/postcss` dev dependency.
  - Replaced `@tailwind` directives with `@import "tailwindcss";` in `frontend/src/index.css`.
  - Fixed relative pathing for the Tailwind JS config using `@config "../tailwind.config.js";`. (Verified frontend build is now 100% error-free).
- **Backend Dependencies**: Fixed a crash in the FastAPI server (`ModuleNotFoundError: No module named 'dotenv'`).
  - Added `python-dotenv` and `python-multipart` to `backend/requirements.txt`.
  - Installed the missing dependencies into the Python virtual environment. Verified that the backend boots properly without import errors.
- **Frontend Authentication (Supabase to Clerk)**:
  - Initially implemented Supabase UI for authentication in `frontend/src/pages/Login.jsx` and added context state management.
  - Subsequently replaced Supabase authentication entirely with **Clerk**, removing the Supabase context.
  - Installed `@clerk/clerk-react` and added `<ClerkProvider>` to `App.jsx`.
  - Updated `ProtectedRoute.jsx` to use Clerk's `useAuth()` hook.
  - Rewrote the login flow using Clerk's official `<SignIn />` and `<SignUp />` pre-built UI components in `/login` and `/sign-up` pages to support seamless "Continue with Google" out of the box.
  - Updated `frontend/.env.local` to require `VITE_CLERK_PUBLISHABLE_KEY`.
- **Week 1 Finalization (Upload Pipeline Integration)**:
  - Created `backend/app/routers/notebooks.py` to handle notebook creation and fetching.
  - Configured Vite proxy in `vite.config.js` to route `/api` to the FastAPI backend.
  - Re-wired `Dashboard.jsx` to fetch real notebook data from the backend.
  - Connected `DropZone.jsx` to execute the full PDF upload pipeline (`POST` to create notebook, then `POST` `multipart/form-data` to chunk and embed).
- **Mind Map Node Details & Delete All Notebooks (UI & Backend)**:
  - Added a "Delete All Notebooks" button in the `Dashboard.jsx` with a custom Modal confirmation and Toast notification to avoid default browser alerts.
  - Added `DELETE /api/notebooks` endpoint in `backend/app/routers/notebooks.py` using `.neq("id", "00000000-0000-0000-0000-000000000000")` to wipe all notebooks for the user.
  - Implemented interactive mind map nodes in `MindMapCanvas.jsx`. Clicking a node fetches and displays structured details (formulas, definitions, examples).
  - Added `GET /api/notebooks/{notebook_id}/mindmap/node/{node_label}` endpoint in `mindmap.py`.
  - Added `generate_node_details` in `mindmap_gen.py` to extract topics using Gemini and return them as Markdown.