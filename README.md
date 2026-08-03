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
        Gemini["Google Gemini 1.5 Pro / Flash"]
        EmbeddingEngine["Google Text Embeddings (768-dim / 1536-dim)"]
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
    SecMiddleware --> LPDoS --> Replay --> SSTI --> BackendServices
    BackendServices --> AIEngines
    BackendServices --> DataStorage
    AIEngines --> BackendServices
    DataStorage --> BackendServices
    BackendServices --> SecretLeak --> UI
```

## 🛠 Comprehensive Technology Stack

- **Frontend Framework**: React 18, Vite, Tailwind CSS v4, Framer Motion
- **Markdown & Diagrams**: React Markdown, KaTeX, Mermaid.js, React Flow
- **Identity & Auth**: Clerk (JWT & Multi-Tenancy)
- **Backend Core**: Python 3.11, FastAPI, WebSockets
- **Database & Vector Store**: Supabase (PostgreSQL + `pgvector`)
- **LLM & Inference**: Google Gemini 1.5 Flash / Pro, Google Text Embeddings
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
The API will run at `LINK WILL BE ADDED SOON`.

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
Open your browser and navigate to `http://localhost:5173`. Sign in via Clerk to access your Dashboard, upload your first document, and start learning!

---
*Built with modern AI tools to transform passive reading into active, competitive, and interactive learning.*
