# SAGE: AI-Powered Academic Super-Assistant & Gamified EdTech Platform
> **Complete Technical Specification, System Architecture & Publication Overview**

---

## 1. Executive Summary

**SAGE** is an intelligent, multi-modal, and gamified academic super-assistant engineered to eliminate "blank page syndrome" and passive reading fatigue for high-performing students and researchers.

By ingesting raw academic course materials—dense textbook chapters, lecture slide decks, syllabus PDFs, and research papers—SAGE automatically synthesizes a unified, interactive learning ecosystem comprising:
1. **RAG-Grounded Contextual Chat** with verifiable, page-level citation anchors.
2. **Interactive Neural Knowledge Graphs & Mind Maps** for conceptual spatial navigation.
3. **Multi-Speaker Audio Podcasts & Socratic Dialogues** powered by neural TTS.
4. **Adaptive Active Recall & Spaced Repetition (SRS)** built on the SuperMemo (SM-2) algorithm.
5. **Real-Time 1v1 Multiplayer Scholar Battles** in a competitive gamified Arena.
6. **100% Real Database Analytics & Progress Tracking** featuring dynamic XP curves, continuous study streaks, dynamic milestone badges, and an authentic 168-day academic engagement heatmap.

---

## 2. High-Level System Architecture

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

---

## 3. Comprehensive Technology Stack

| Layer | Technologies | Purpose / Rationale |
| :--- | :--- | :--- |
| **Frontend Framework** | **React 18 (Vite Bundler)** | Zero-lag HMR, modular component structure, high performance single-page architecture. |
| **Styling & Design** | **Tailwind CSS v4 + Vanilla CSS Variables** | Curated HSL color system, seamless Dark/Light mode tokens, modern glassmorphism, responsive grid layouts. |
| **Animation & Micro-interactions** | **Framer Motion** | Physics-based fluid transitions, dynamic tilt showcases, expandable cards, interactive combat animations, and kinetic video rendering. |
| **Markdown & Math Rendering** | **React Markdown / KaTeX / remark-gfm** | Native rendering of complex LaTeX equations, scientific notation, tables, and lists across all AI responses and flashcards. |
| **Diagrams & Flowcharts** | **Mermaid.js / React Flow** | Dynamic generation and rendering of concept trees, mind maps, and workflow diagrams with robust error boundaries and invisible character sanitization. |
| **PDF Export Engine** | **html2canvas / jsPDF** | Client-side, high-resolution rendering of complex DOM elements (including interactive graphs and images) into downloadable study guides. |
| **Dynamic Image Generation** | **Pollinations AI** | On-the-fly generation of educational diagrams and visual metaphors embedded directly into AI markdown responses. |
| **Identity, Auth & Multi-Tenancy** | **Clerk** | Multi-factor authentication, secure JWT management, and deterministic UUID5 user generation for strict multi-tenant data isolation. |
| **Backend Core** | **Python 3.11 + FastAPI** | Native asynchronous concurrency (`async`/`await`), automatic OpenAPI/Swagger documentation, ultra-low latency response times. |
| **Database & Vector Store** | **Supabase (PostgreSQL + `pgvector`)** | Relational data persistence combined with high-speed vector embeddings and Cosine Similarity Indexing (`ivfflat`). |
| **LLM & Inference** | **Google Gemini 3.1 Flash Lite** | High context window, strict API key rotation support, superior reasoning for academic synthesis, low latency generation. |
| **Voice & Speech AI** | **Deepgram Aura / Nova-2** | Sub-300ms Speech-to-Text (STT) and multi-speaker studio-grade Text-to-Speech (TTS) synthesis. |
| **Real-Time Multiplayer** | **FastAPI WebSockets (`/ws/battle`)** | Bidirectional real-time matchmaking, duel synchronization, synchronized countdown timers, and combat arbitration. |

---

## 4. Core Feature Modules

### 4.1 Multi-Modal Document Ingestion & Chunking Pipeline
1. **Format Agnostic Parsing**: Ingests PDF documents, lecture presentations, and research papers up to 30 MB.
2. **Recursive Semantic Chunking**: Splits extracted text into overlapping, semantically coherent segments (approx. 500–1000 tokens) to preserve contextual boundaries.
3. **High-Dimensional Vector Embeddings**: Translates text chunks into vector representations and indexes them into Supabase via `pgvector`.
4. **Metadata Preservation**: Stores document ID, source page numbers, chunk offset, and creation timestamps for verbatim citation extraction.

### 4.2 RAG Grounded Academic Chat with Verifiable Citations
- **Zero Hallucination Architecture**: Queries are vector-embedded and matched against document chunks using Cosine Distance (`chunk.embedding <=> query_embedding`).
- **Citation Anchors**: Every AI claim is grounded with clickable badge citations (e.g., `[Page 14]`) allowing students to instantly inspect source context.
- **Mathematical & Code Precision**: Built-in support for LaTeX formulas ($E = mc^2$, calculus, matrix math) and highlighted code snippets.

### 4.3 Neural Mind Maps & Interactive Knowledge Graphs
- Automatically parses exhaustive document concepts into structured Node-Edge hierarchies, guaranteeing complete coverage of the syllabus.
- Visualizes prerequisite concept trees, parent-child relationships, and inter-topic dependencies.
- Fully interactive canvas with panning, zooming, node expansion, and search highlighting.
- **Mobile-Responsive Architecture**: Features a responsive sidebar drawer on mobile devices and a side-by-side split view on desktops.

### 4.4 Socratic AI Podcast & Audio Studio
- **Multi-Speaker Dialogue Engine**: Translates complex lecture notes into an engaging conversational script between two AI personas (*The Socratic Inquirer* and *The Expert Scholar*).
- **Neural Voice Synthesis**: Streams studio-grade audio via Deepgram TTS with natural inflections, pauses, and cadence.

### 4.5 Active Recall & Spaced Repetition (SRS) Gym
- **SuperMemo-2 (SM-2) Implementation**: Calculates dynamic retention decay intervals:
  $$\text{Interval}(n) = \text{Interval}(n-1) \times \text{Ease Factor}$$
- **Syllabus Flashcards**: Automatically extracts real flashcards directly from user course materials.
- **Weak Spot Diagnostic**: Identifies recurring conceptual errors from quiz attempts (< 70% accuracy) and surfaces targeted remediation cards.

### 4.6 Scholar Battle Arena & Real-Time Multiplayer PvP
- **Domain-Specific Matchmaking**: Select your preferred academic domain (e.g., Data Structures, Engineering Physics) tailored to the VIT Bhopal curriculum before queuing.
- **Fast Matchmaking**: Connects two scholars in real time or pairs against an Adaptive Level-Matched AI Challenger if no match is found within 30 seconds.
- **Synchronized Combat Timers**: 30-second rapid-fire rounds testing speed and conceptual accuracy.
- **Dynamic Arena HP & Combat Animations**: Real-time damage calculations based on answer speed and streak multipliers.
- **Global Scholar Leaderboard**: 100% real database rankings querying live XP points, win rates, and consecutive streaks.

### 4.7 Scholar Profile & Dynamic Gamification
- **XP Progression Curve**: XP points earned across quizzes, battles, and flashcards feed into a multi-tiered rank ladder:
  $$\text{Novice} \longrightarrow \text{Scholar} \longrightarrow \text{Master} \longrightarrow \text{Grandmaster} \longrightarrow \text{Sage}$$
- **168-Day (24-Week) Activity Heatmap**: Real visual calendar tracking daily interactions, quiz attempts, and document ingestions.
- **Dynamic Badge System**: Real milestone-backed achievements (*First Step*, *Novice Scholar*, *Spaced Prodigy*, *Arena Gladiator*, *Archivist Master*, *Sage Grandmaster*).

---

## 5. Security & System Stability Architecture

SAGE implements multi-layered enterprise defensive security to guarantee privacy, reliability, and code execution safety:

```mermaid
graph LR
    subgraph Defenses ["SAGE Security Defense Suite"]
        A["1. LPDoS Mitigation"] --> |Content-Length Gating| G["Backend Core"]
        B["2. Replay Protection"] --> |Nonce + 300s Timestamp Drift| G
        C["3. SSTI Sanitization"] --> |Template Marker Neutralization| G
        D["4. ReDoS Safeguards"] --> |Strict Linear Regex Bounds| G
        E["5. SQLi Immunity"] --> |Parameterized Supabase Queries| G
        F["6. Secret Leak Interceptor"] --> |Outgoing Response Regex Scan| G
    end
```

1. **LPDoS (Large Payload Denial of Service)**:
   - Enforces rigid payload ceilings (30 MB for PDF uploads, 2 MB for JSON API payloads) before request processing.
2. **Replay Attack Defense**:
   - Critical state-modifying requests evaluate `X-Request-Nonce` and `X-Request-Timestamp` headers with an in-memory 300-second TTL cache, rejecting duplicated or expired requests.
3. **SSTI (Server-Side Template Injection)**:
   - Sanitizes and strips template delimiters (`{{...}}`, `{%...%}`, `${...}`) from incoming chat inputs and prompts.
4. **ReDoS (Regular Expression Denial of Service)**:
   - Restricts user input string lengths and utilizes linear time-complexity matching to prevent catastrophic backtracking.
5. **SQL Injection Prevention**:
   - Zero raw string concatenation. All database operations leverage Supabase/PostgreSQL parameterized query builders protected by Row-Level Security (RLS) policies.
6. **Secret Leak Interceptor**:
   - Outgoing response interceptor continuously inspects payloads for accidental leakage of API keys (`sk-...`, `sbp_...`, `service_role...`).
7. **Safe Clipboard & Security Headers**:
   - Frontend explicitly sanitizes copied Markdown code.
   - Backend injects `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`, and strict `Referrer-Policy`.
8. **Uvicorn Multiprocessing Logger Fallback**:
   - Implements a dual-stream custom application logger (`app.log` + unbuffered `sys.stdout`) to guarantee real-time observability and bypass Windows QuickEdit/Uvicorn child process terminal freezing during extended runtimes.
9. **RAG Retrieval Fallback Mechanism**:
   - If the primary Supabase `ivfflat` index RPC returns 0 matches (e.g., due to caching delays on small documents), the retriever automatically falls back to an exact cosine-similarity search executed natively in Python to guarantee context extraction.

---

## 6. Database Schema

```sql
-- 1. Users Profile
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Notebooks (Course Modules)
CREATE TABLE notebooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 3. Sources (Uploaded PDFs / Readings)
CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notebook_id UUID REFERENCES notebooks(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  file_path TEXT,
  upload_date TIMESTAMP DEFAULT NOW()
);

-- 4. Chunks (Semantic Vector Store)
CREATE TABLE chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID REFERENCES sources(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  page_number INTEGER,
  embedding VECTOR(768),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. Chat Messages & Verifiable Citations
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notebook_id UUID REFERENCES notebooks(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  citations JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 6. Quizzes & Adaptive Question Bank
CREATE TABLE quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notebook_id UUID REFERENCES notebooks(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_answer TEXT NOT NULL,
  topic TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 7. Quiz Attempts & Performance Logging
CREATE TABLE quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  quiz_id UUID REFERENCES quizzes(id) ON DELETE CASCADE,
  selected_answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  confidence TEXT DEFAULT 'medium',
  created_at TIMESTAMP DEFAULT NOW()
);

-- 8. Spaced Repetition System (SRS)
CREATE TABLE srs_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  chunk_id UUID REFERENCES chunks(id) ON DELETE CASCADE,
  next_review_date TIMESTAMP NOT NULL,
  interval_days INTEGER DEFAULT 1,
  ease_factor FLOAT DEFAULT 2.5,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 9. Gamification, XP & Ranks
CREATE TABLE gamification_stats (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp_points INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  last_study_date DATE,
  rank TEXT DEFAULT 'Novice',
  matches_played INTEGER DEFAULT 0,
  matches_won INTEGER DEFAULT 0,
  badges JSONB DEFAULT '[]'
);
```

---

## 7. REST & WebSocket API Directory

### Authentication & User
- `POST /auth/sync-user`: Syncs Clerk authenticated user to database and initializes gamification stats.

### Document Ingestion & RAG
- `POST /api/notebooks/upload`: Parses PDF, extracts text, performs semantic chunking, embeds vectors, and persists to Supabase.
- `GET /api/notebooks`: Returns all active notebooks for the authenticated user.
- `GET /api/notebooks/{id}`: Returns notebook details, uploaded sources, and chunk statistics.
- `POST /api/notebooks/{id}/chat`: RAG streaming chat endpoint returning answers with page citations.

### Study & Learning Tools
- `POST /api/notebooks/{id}/summary`: Generates structured executive summary briefs driven by Custom User Requirements, featuring dynamically injected Pollinations images and Mermaid graphs, with client-side 1-click PDF Export.
- `POST /api/notebooks/{id}/quiz`: Synthesizes adaptive multiple-choice quizzes across 4 difficulty levels.
- `POST /api/notebooks/{id}/mindmap`: Extracts knowledge graph entities and relationship nodes for visual canvas rendering.
- `POST /api/notebooks/{id}/audio`: Synthesizes multi-speaker Socratic dialogue audio podcast scripts.
- `POST /api/notebooks/{id}/video`: Synthesizes a JSON script and Edge TTS audio for a kinetic typography video player.

### Analytics & Gamification
- `GET /api/progress/stats`: Fetches 100% real user study statistics (XP, level, streak, win rate, dynamic badges).
- `GET /api/progress/heatmap`: Returns the real 168-day activity heatmap grid.
- `GET /api/progress/srs`: Retrieves due spaced repetition cards and weak-spot diagnostics.
- `POST /api/progress/srs/review`: Submits SM-2 grades (0-5) to dynamically recalculate intervals and next review dates.
- `GET /api/arena/leaderboard`: Returns real global scholar rankings sorted by XP, win rate, and streak.
- `WS /api/arena/ws/battle/{match_id}`: Real-time bidirectional WebSocket duel arena.

---

## 8. Competitive Feature Comparison

| Capability | SAGE | Google NotebookLM | Quizlet | Anki |
| :--- | :---: | :---: | :---: | :---: |
| **Document Grounded RAG Chat** | ✅ Yes (Verifiable Page Citations) | ✅ Yes | ❌ No | ❌ No |
| **Interactive Concept Mind Maps** | ✅ Dynamic Graph Canvas | ❌ No | ❌ No | ❌ No |
| **Kinetic Video & Audio Podcasts** | ✅ Real-time Synthesis | ✅ Pre-generated Audio | ❌ No | ❌ No |
| **SuperMemo (SM-2) Spaced Repetition** | ✅ Automated from Uploads | ❌ No | ⚠️ Basic Flashcards | ✅ Manual Setup Only |
| **Real-Time 1v1 PvP Quiz Duels** | ✅ Live Multiplayer Arena | ❌ No | ⚠️ Match Mode Only | ❌ No |
| **Client-Side PDF Exports** | ✅ High-Res DOM Snapshot | ❌ No | ❌ No | ❌ No |
| **Dynamic Generative Images** | ✅ Pollinations AI injected | ❌ No | ❌ No | ❌ No |
| **Global Real-Time Leaderboards** | ✅ Real Database Ranks | ❌ No | ❌ No | ❌ No |
| **24-Week Engagement Heatmap** | ✅ Live Real Calendar | ❌ No | ❌ No | ⚠️ Plugin Required |
| **Multi-Tenant Data Isolation**| ✅ Strict RLS & Auth Mapping | ✅ Account Based | ✅ Account Based | ✅ Account Based |
| **Mobile-Responsive Architecture**| ✅ Unified Cross-Device UX | ⚠️ Desktop Optimized | ✅ Yes | ✅ Yes |
| **Modern Dark/Light Glassmorphism** | ✅ Custom HSL Design System | ⚠️ Minimalist | ⚠️ Standard | ❌ Outdated UI |

---

## 9. Local Setup & Execution Guide

### Prerequisites
- Node.js 18+ & npm
- Python 3.11+
- Supabase Project with `pgvector` enabled
- Clerk Application keys
- Google Gemini API Key

### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: .\venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Environment Configuration (`.env`)
```env
# Backend .env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-key
GEMINI_API_KEY=your-gemini-api-key
DEEPGRAM_API_KEY=your-deepgram-api-key

# Frontend .env.local
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...
VITE_BACKEND_URL=http://localhost:8000
```

---

## 10. Summary & Publication Value

SAGE unites advanced Retrieval-Augmented Generation, cognitive science learning algorithms (SM-2 Spaced Repetition), real-time multiplayer competition, and a state-of-the-art glassmorphic design into a cohesive, production-grade application. It provides an immediate, verifiable, and engaging learning companion capable of accelerating academic mastery.
