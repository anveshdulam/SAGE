# SAGE: AI-Powered Academic Super-Assistant 🧠

Welcome to **SAGE**! SAGE is an intelligent, multi-modal, and gamified academic super-assistant engineered to eliminate "blank page syndrome" and passive reading fatigue for high-performing students and researchers.

By ingesting raw academic course materials—dense textbook chapters, lecture slide decks, syllabus PDFs, and research papers—SAGE automatically synthesizes a unified, interactive learning ecosystem.

## 🚀 Key Features

1. **RAG-Grounded Contextual Chat**: Get answers with verifiable, page-level citation anchors directly to your uploaded PDFs.
2. **Interactive Neural Knowledge Graphs**: Automatically parse document concepts into structured Node-Edge hierarchies and interactive mind maps.
3. **Multi-Speaker Audio Podcasts**: Translates complex lecture notes into an engaging conversational script between two AI personas powered by studio-grade neural TTS.
4. **Adaptive Active Recall & Spaced Repetition**: Intelligent flashcards automatically extracted from your course materials and scheduled using the SuperMemo (SM-2) algorithm.
5. **Real-Time 1v1 Scholar Battle Arena**: Fast matchmaking, synchronized combat timers, and real-time damage calculations based on answer speed.
6. **100% Real Database Analytics & Progress Tracking**: Dynamic XP curves, continuous study streaks, dynamic milestone badges, and an authentic 168-day academic engagement heatmap.
7. **Gemini Vision Whiteboard OCR**: Draw math equations, diagrams, and messy cursive on the digital whiteboard, and perfectly transcribe it to plain text using Google Gemini 3.1 Flash Lite Vision.

## 🏗 High-Level System Architecture

SAGE employs a decoupled, asynchronous microservices architecture engineered for high-throughput, low-latency AI streaming, vector similarity searches, and real-time multiplayer WebSocket communication.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Frontend)"]
        UI["React 18 + Vite SPA"]
        Theme["Glassmorphism Design System (Dark/Light)"]
        ClerkClient["Clerk Authentication SDK"]
        Router["React Router v6 + Protected Guards"]
    end

    subgraph SecurityGate ["Security & Defense Gateway"]
        SecMiddleware["SAGE Security Middleware"]
        LPDoS["LPDoS & Payload Capping (30MB Upload / 2MB JSON)"]
        Replay["Replay Attack Nonce + Timestamp Verification"]
        SSTI["SSTI & ReDoS Sanitization Filter"]
        SecretLeak["Outgoing Secret Key Interceptor"]
    end

    subgraph BackendServices ["Application Backend (FastAPI Async Core)"]
        UploadRouter["/api/notebooks/upload - Doc Ingestion & OCR"]
        ChatRouter["/api/notebooks/chat - RAG Streaming Chat"]
        QuizRouter["/api/notebooks/quiz - Adaptive Assessment Engine"]
        MindmapRouter["/api/notebooks/mindmap - Entity Relationship Graph"]
        AudioRouter["/api/notebooks/audio - Socratic Podcast Generator"]
        ProgressRouter["/api/progress - 100% Real Analytics & Heatmap"]
        ArenaRouter["/api/arena - Multiplayer Matchmaking & Leaderboard"]
    end

    subgraph AIEngines ["AI & LLM Orchestration Layer"]
        Gemini["Google Gemini 3.1 Flash Lite"]
        EmbeddingEngine["Gemini Embedding 2 (Dense Vectors)"]
        Deepgram["Deepgram Speech-to-Text & Neural Audio Synthesis"]
    end

    subgraph DataStorage ["Database & Vector Persistence (Supabase / PostgreSQL)"]
        UsersTable[("users")]
        ChunksTable[("chunks + pgvector (ivfflat index)")]
        GamificationTable[("gamification_stats (XP, Streaks, Badges)")]
        QuizzesTable[("quizzes & quiz_attempts")]
        SRSTable[("srs_reviews (SuperMemo SM-2 Scheduling)")]
    end

    UI -->|HTTPS / WSS| SecMiddleware
    SecMiddleware --> LPDoS
    LPDoS --> Replay
    Replay --> SSTI
    SSTI --> BackendServices
    BackendServices --> AIEngines
    BackendServices --> DataStorage
    BackendServices --> SecretLeak
    SecretLeak --> UI
```

## 🛠 Comprehensive Technology Stack

- **Frontend Framework**: React 18, Vite, Tailwind CSS v4, Framer Motion
- **Markdown & Diagrams**: React Markdown, KaTeX, Mermaid.js, React Flow
- **Identity & Auth**: Clerk (JWT & Multi-Tenancy)
- **Backend Core**: Python 3.11, FastAPI, WebSockets
- **Database & Vector Store**: Supabase (PostgreSQL + `pgvector`)
- **LLM & Inference**: Google Gemini 3.1 Flash Lite, Gemini Embedding 2
- **Voice AI**: Deepgram Aura / Nova-2

## 💻 How to Run Locally

### Prerequisites
- Node.js (v18+)
- Python 3.11
- API Keys for: Supabase, Clerk, Google Gemini, Deepgram

### 1. Clone the Repository
```bash
git clone https://github.com/anveshdulam/SAGE.git
cd SAGE
```

### 2. Setup the FastAPI Backend
```bash
cd backend
python -m venv venv
# On macOS/Linux: source venv/bin/activate
# On Windows: venv\Scripts\activate
pip install -r requirements.txt
```
Create a `.env` file in the `backend/` directory:
```env
gemini_api_key=your_gemini_key
deepgram_api_key=your_deepgram_key
supabase_url=your_supabase_url
supabase_key=your_supabase_service_role_key
```
Start the backend server:
```bash
uvicorn app.main:app --reload
```
The API will run at `http://localhost:5173` if you run in local.

### 3. Setup the React Frontend
Open a new terminal window:
```bash
cd frontend
npm install
```
Create a `.env.local` file in the `frontend/` directory:
```env
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_key
```
Start the frontend development server:
```bash
npm run dev
```

### 4. Access the Application
Open your browser and navigate to `Will be add soon `. Sign in via Clerk to access your Dashboard, upload your first document, and start learning!

---

## 👥 Team & Roles

Building SAGE required a highly coordinated effort across specialized technical domains. Here is a detailed breakdown of the team members and their exact engineering contributions to the platform:

### 1. Noman — Frontend Architecture & UI/UX Lead
*   **Architecture Setup:** Initialized the React 18 + Vite Single Page Application (SPA), defining the component folder structure, global state management patterns, and asset pipelines.
*   **Design System Engineering:** Built the custom Tailwind CSS v4 design system from the ground up. This included defining the core SAGE color palette (signature green against neutral dark surfaces), implementing the dark-mode aesthetic, and coding reusable CSS tokens for glassmorphism effects, shadows, and refined typography.
*   **Routing & Security:** Implemented React Router v6 for client-side navigation and seamlessly integrated the Clerk Authentication SDK for protected routes, user session management, and identity verification.
*   **Core Interfaces:** Designed and built the Landing Page, the main Study Command Center (Dashboard), Settings views, and ensured the entire application maintained a premium, highly responsive, and accessible user experience across all devices.

### 2. Manusri & Riya — Frontend Interactive Workspace
*   **The Notebook Environment:** Spearheaded the development of the highly complex `Notebook.jsx` workspace, which acts as the core interface where students study. Designed the split-screen UI that allows simultaneous reading and AI interaction.
*   **Document Rendering Engine:** Integrated and optimized `react-pdf` to allow users to smoothly render, view, and navigate uploaded textbooks and syllabus PDFs directly within the browser without performance degradation.
*   **Interactive Tools & Visualizers:** Built the dynamic Markdown chat interface with KaTeX math rendering, the interactive Mind Map visualizer utilizing Mermaid.js and React Flow, and the 3D flip-card UI for active recall flashcard sessions.
*   **Real-Time State Management:** Managed the complex frontend state required to keep the chat logs, PDF page synchronization, and quiz progress updating in real-time, ensuring a lag-free experience during intensive study sessions.

### 3. Nagesh — Backend Core & Database Architect
*   **API & Server Development:** Built the robust Python 3.11 + FastAPI asynchronous backend server, engineering all RESTful API endpoints required for user management, document tracking, quiz generation, gamification stats, and progress metrics.
*   **Database Schema Design:** Architected the highly relational database schema hosted on Supabase (PostgreSQL). Designed optimized tables for users, gamification (XP, streaks, and dynamically unlocked badges), and the data models for the SuperMemo (SM-2) spaced repetition algorithm.
*   **Security & Gateway Defense:** Engineered the critical security middleware. This included implementing payload capping (to prevent LPDoS attacks from oversized uploads), replay attack prevention (nonce and timestamp verification), and SSTI/ReDoS sanitization filters to ensure the platform remains secure.

### 4. Anvesh — RAG Pipeline & Document Processing
*   **Document Ingestion Engine:** Developed the `/api/notebooks/upload` pipeline, responsible for receiving raw PDF uploads, orchestrating text extraction, and applying Optical Character Recognition (OCR) fallback mechanisms.
*   **Gemini Vision OCR Integration:** Upgraded the interactive Whiteboard to capture Base64 snapshots and process them through Google's Gemini Vision models, entirely replacing outdated client-side Tesseract.js engines with highly accurate, server-side handwriting and math recognition.
*   **Vector Database & Chunking:** Implemented the intelligent text chunking algorithms that break down massive textbooks into semantically meaningful pieces. Set up and configured `pgvector` inside PostgreSQL (with `ivfflat` indexing) to store and instantly query the dense mathematical vector representations of the text.
*   **Citation Anchoring Logic:** Engineered the core retrieval system (Dense Vector Search) that fetches the most relevant textbook paragraphs when a user asks a question. Most importantly, developed the logic that maps these retrieved vector chunks back to their exact PDF page numbers, preventing AI hallucinations and allowing the frontend to generate clickable citation chips.

### 5. Jathin — AI Logic Developer & API Integration
*   **LLM Orchestration:** Acted as the bridge between SAGE's logic and external AI models. Managed the API integrations and orchestrations for Google Gemini 3.1 Flash Lite (for generation) and Gemini Embedding 2 (for vectorization).
*   **Advanced Prompt Engineering:** Wrote and refined the complex system prompts that strictly bound the AI's behavior. Created specialized prompts that force the AI to extract structured JSON entities for Mind Maps, generate curriculum-aligned adaptive SM-2 flashcards, and act strictly as an academic tutor rather than a generic chatbot.
*   **Audio Podcast Synthesis:** Integrated the Deepgram API (Aura/Nova-2) to convert dense academic text into natural, multi-speaker conversational audio podcasts with studio-grade neural TTS.
*   **Streaming Infrastructure:** Handled the Server-Sent Events (SSE) logic to ensure the AI's text streamed back to the frontend instantly, providing a real-time, ChatGPT-like conversational experience.

### 6. Anvesh — Real-Time Infrastructure Engineer
*   **WebSocket Engine:** Designed, deployed, and scaled the bidirectional WebSocket infrastructure required for instant, live communication between the React client and the FastAPI server.
*   **Scholar Battle Arena:** Engineered the backend for the live 1v1 multiplayer quiz arena (`/api/arena`). Built the matchmaking system that pairs students based on their subjects and Elo ratings.
*   **Live Game State Synchronization:** Handled the synchronization of combat timers across clients, real-time leaderboard updates via WebSocket broadcasts, and the complex live damage calculations based on response speed and accuracy during arena battles.
