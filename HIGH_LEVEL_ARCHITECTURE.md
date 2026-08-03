# High-Level System Architecture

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
        VideoRouter["/api/notebooks/video - Kinetic Video Generator"]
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
