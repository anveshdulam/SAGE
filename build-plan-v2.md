# SAGE — Build Plan V2 (Post-Development Audit)

## Thinking as: PM · Architect · UI/UX Designer · QA Lead · Senior Full Stack Developer

---

## 🎯 EXECUTIVE SUMMARY

**SAGE** (Study Assistant with Generative Explanations) is a RAG-based EdTech app where students upload their PDFs and get cited answers, auto-quizzes, mind maps, audio summaries, and gamified progression — all grounded in their own material.

**Build Plan V1** was the original vision written before any code was written.
**Build Plan V2** (this document) is the reality-checked version — reflecting what has actually been built, what works, what's broken, and what remains. This is the single source of truth for the remainder of the project.

---

## 📊 PROJECT STATUS AUDIT

### ✅ What Has Been Built & Works

| Feature | Status | Notes |
|---------|--------|-------|
| Auth (Clerk) | ✅ Working | Using Clerk instead of Supabase Auth. Google OAuth supported. |
| PDF Upload + Parse + Chunk + Embed | ✅ Working | pdfplumber → chunker → OpenAI embeddings → pgvector |
| RAG Chat with Citations | ✅ Working | SSE streaming, citations with filename + page number |
| Socratic Tutor Mode | ✅ Working | Toggle in chat that forces guiding questions |
| Summary Generation | ✅ Working | Complexity slider (High School / College / Post-Grad) |
| Quiz Generation | ✅ Working | MCQs with difficulty levels, cognitive levels, tiered hints |
| Quiz Submission + Scoring | ✅ Working | Confidence tracking, results with explanations |
| Mind Map Generation | ✅ Working | React Flow + Dagre auto-layout, emoji nodes |
| Audio Room | ✅ Working | 2-speaker dialogue script + TTS playback |
| Gamification Banner (XP/Streaks) | ✅ Working | Dashboard shows XP, streak, rank |
| SRS Weakness Workouts | ✅ Working | Missed questions trigger spaced repetition reviews |
| Battle Arena (AI Opponent) | ✅ Working | Mock AI opponent, health bar combat, radar matchmaking |
| Pomodoro Timer | ✅ Working | Timer in topbar with session tracking |
| Digital Whiteboard | ✅ Working | tldraw canvas integrated in Notebook |
| Study Notes Editor | ✅ Working | Rich text editor in Notebook |
| Landing Page | ✅ Working | Animated marketing page with Framer Motion |
| Dark Mode | ✅ Working | Slate-950 dark theme, theme toggle |
| Mobile Responsiveness | ✅ Working | Sidebar overlay, scrollable dock, responsive grids |
| Error Handling (Toasts) | ✅ Working | react-hot-toast on all API calls |
| Chat Persistence (localStorage) | ✅ Working | Chat survives page refresh |
| Accessibility (a11y) | ✅ Working | aria-labels, role="tablist", role="navigation" |

### ⚠️ What's Built But Incomplete

| Feature | Issue |
|---------|-------|
| PDF Viewer in Context Panel | Placeholder only — says "coming soon" |
| Citation Click-to-Source | `alert()` placeholder — doesn't jump to PDF page |
| Server-Side Chat Persistence | Only localStorage — not saved to `messages` table in DB |
| Progress/Analytics Page | No dedicated `/progress` route — stats only on Dashboard banner |
| Real Multiplayer Battles | Arena uses mock AI data — no real WebSocket PvP |
| Whiteboard OCR | tldraw canvas exists but no OCR processing |
| Prompts Directory | `backend/app/prompts/` directory exists but is empty — prompts are inline |

### ❌ What's Not Built Yet

| Feature | From Original Plan |
|---------|-------------------|
| Flashcard Mode | From quiz mistakes → swipeable cards |
| Export Features | Summary → PDF, Mind Map → PNG, Quiz → printable |
| Onboarding Flow | First-time user walkthrough |
| Notebook Thumbnails | PDF preview on dashboard cards |
| Settings Page | User preferences |
| Keyboard Shortcuts | Ctrl+K command palette, etc. |
| Notification System | SRS reminders, browser notifications |

---

## 🏗️ CONFIRMED TECH STACK

| Layer | Technology | Version |
|-------|-----------|---------|
| **Frontend** | React + Vite | React 19.2, Vite 8.1 |
| **Styling** | Tailwind CSS 4 + Custom CSS vars | v4.3.2 |
| **Animations** | Framer Motion | v12.42 |
| **Icons** | Lucide React + React Icons | |
| **Auth** | Clerk (NOT Supabase Auth) | v5.61 |
| **Routing** | React Router DOM | v7.18 |
| **Mind Map** | @xyflow/react + Dagre | v12.11 |
| **Markdown** | react-markdown + remark-gfm + remark-math + rehype-katex | |
| **Charts** | Recharts | v3.10 |
| **Toasts** | react-hot-toast | v2.6 |
| **Whiteboard** | tldraw | v5.2 |
| **OCR** | tesseract.js (installed, unused) | v7.0 |
| **Backend** | FastAPI (Python) | |
| **PDF Parsing** | pdfplumber | |
| **Database** | Supabase (PostgreSQL + pgvector) | |
| **Embeddings** | OpenAI text-embedding-3-small | 1536 dims |
| **LLM** | Google Gemini (primary) | via google-genai |
| **TTS** | Web Speech API / Deepgram | |

---

## 📁 CURRENT FILE STRUCTURE

```
sage/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Audio/
│   │   │   │   └── AudioRoom.jsx
│   │   │   ├── Gamification/
│   │   │   │   ├── GamificationBanner.jsx
│   │   │   │   ├── WeaknessWorkout.jsx
│   │   │   │   └── WeaknessWorkoutModal.jsx
│   │   │   ├── Layout/
│   │   │   │   ├── Layout.jsx          ← Main shell (sidebar + topbar + outlet)
│   │   │   │   ├── Sidebar.jsx         ← Collapsible, mobile overlay
│   │   │   │   └── Topbar.jsx          ← Hamburger menu, pomodoro, theme
│   │   │   ├── MindMap/
│   │   │   │   └── MindMapCanvas.jsx
│   │   │   ├── Quiz/
│   │   │   │   └── QuizResults.jsx
│   │   │   ├── Upload/
│   │   │   │   └── DropZone.jsx
│   │   │   ├── Workflows/
│   │   │   │   ├── NotesEditor.jsx
│   │   │   │   ├── PomodoroTimer.jsx
│   │   │   │   └── WhiteboardCanvas.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── ThemeContext.jsx
│   │   ├── pages/
│   │   │   ├── Arena.jsx               ← Gamified battle arena
│   │   │   ├── Dashboard.jsx           ← Notebooks + gamification
│   │   │   ├── Landing.jsx             ← Marketing page
│   │   │   ├── Login.jsx
│   │   │   ├── Notebook.jsx            ← Main workspace (600+ lines)
│   │   │   └── Signup.jsx
│   │   ├── App.jsx                     ← Routes + Clerk + Toaster
│   │   ├── App.css
│   │   ├── index.css                   ← Design system (18KB)
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── postcss.config.js
├── backend/
│   ├── app/
│   │   ├── main.py                     ← FastAPI app + all routers
│   │   ├── routers/
│   │   │   ├── arena.py
│   │   │   ├── audio.py
│   │   │   ├── auth.py
│   │   │   ├── chat.py
│   │   │   ├── mindmap.py
│   │   │   ├── notebooks.py
│   │   │   ├── progress.py
│   │   │   ├── quiz.py
│   │   │   ├── summary.py
│   │   │   └── upload.py
│   │   ├── services/
│   │   │   ├── chunker.py
│   │   │   ├── embedder.py
│   │   │   ├── generator.py
│   │   │   ├── mindmap_gen.py
│   │   │   ├── parser.py
│   │   │   ├── quiz_gen.py
│   │   │   ├── retriever.py
│   │   │   └── summary_gen.py
│   │   ├── prompts/                    ← EMPTY (prompts are inline)
│   │   ├── models/
│   │   └── utils/
│   └── requirements.txt
├── database/
│   └── migrations/
│       ├── 001_create_tables.sql
│       ├── 002_add_srs_gamification.sql
│       ├── 002_gemini_setup.sql
│       ├── 003_add_confidence_to_quiz_attempts.sql
│       └── 003_disable_rls.sql
├── build-plan.md                       ← V1 (original vision)
├── build-plan-v2.md                    ← V2 (this document)
├── .env.example
└── README.md
```

---

## 🗺️ DATABASE SCHEMA (Current)

```sql
-- Core Tables (001_create_tables.sql)
users, notebooks, sources, chunks (with VECTOR(1536)), messages, quizzes, quiz_attempts

-- Gamification (002_add_srs_gamification.sql)
srs_reviews, gamification_stats (xp_points, current_streak, badges)

-- Additions
quiz_attempts.confidence (003)
```

**Key Indexes:**
- `ivfflat` index on `chunks.embedding` for fast cosine similarity search
- RLS disabled for development (003_disable_rls.sql)

---

## 🚀 V2 ROADMAP: What To Build Next

### Phase 1: Core Polish (Priority — Do These First)

#### 1.1 PDF Viewer + Citation Click-to-Source
**Why:** This is the #1 feature evaluators expect from a RAG app. The "click citation → see source page" is the demo-day showstopper.

**Implementation:**
1. Install `react-pdf` (`npm install react-pdf`)
2. Store the uploaded PDF's Supabase Storage URL in the `sources` table
3. In `Notebook.jsx`, replace the Context Panel placeholder with a `<Document>` + `<Page>` component from react-pdf
4. When a citation is clicked, call `setCurrentPage(cit.page_number)` to scroll the viewer
5. Highlight the relevant text on the page if possible

**Files to modify:**
- `frontend/src/pages/Notebook.jsx` (Context Panel)
- `backend/app/routers/upload.py` (return storage URL)
- `backend/app/routers/notebooks.py` (include source file URLs)

#### 1.2 Server-Side Chat Persistence
**Why:** Evaluators will ask "where is the data stored?" localStorage is not a real answer.

**Implementation:**
1. After each assistant message completes streaming, POST the message pair to `/api/notebooks/{id}/messages`
2. On Notebook mount, GET `/api/notebooks/{id}/messages` to load history
3. Keep localStorage as a fallback cache

**Files to modify:**
- `frontend/src/pages/Notebook.jsx`
- `backend/app/routers/chat.py` (add GET + POST message endpoints)

#### 1.3 Extract Prompts to Files
**Why:** The build plan says prompts should be in `prompts/` but they're currently inline in service files. This is a code quality issue evaluators may flag.

**Files to create:**
- `backend/app/prompts/chat_prompt.py`
- `backend/app/prompts/summary_prompt.py`
- `backend/app/prompts/quiz_prompt.py`
- `backend/app/prompts/mindmap_prompt.py`
- `backend/app/prompts/audio_prompt.py`

---

### Phase 2: Analytics & Visualization

#### 2.1 Progress Analytics Page (`/progress`)
**Implementation:**
1. Create `frontend/src/pages/Progress.jsx`
2. Add route in `App.jsx`
3. Add "Progress" nav item in `Sidebar.jsx`
4. Build 4 sections using `recharts`:
   - **Quiz Performance Over Time** (line chart)
   - **Weak Topics** (horizontal bar chart)
   - **Study Streak Calendar** (GitHub-style heatmap grid)
   - **XP Progression** (area chart with rank milestones)
5. Backend: Add `/api/progress/analytics/{user_id}` endpoint that aggregates quiz_attempts, srs_reviews, and gamification_stats

#### 2.2 Loading Skeletons
**Implementation:**
1. Create a reusable `<Skeleton />` component (pulsing gray rectangles)
2. Replace all spinner-only loading states with contextual skeletons:
   - Dashboard: skeleton notebook cards
   - Quiz: skeleton question cards
   - Summary: skeleton text blocks
   - Mind Map: skeleton node graph

---

### Phase 3: User Experience Enhancements

#### 3.1 Flashcard Mode
**Implementation:**
1. After quiz results, show a "Practice with Flashcards" button
2. Generate flashcards from incorrectly answered questions
3. Swipeable card UI: front = question, back = answer + explanation
4. "I knew it" / "Still learning" buttons feed into SRS

#### 3.2 Export Features
**Implementation:**
- Summary tab: "Copy as Markdown" + "Download as PDF" buttons
- Mind Map tab: "Export as PNG" button (React Flow's `toObject()` + html2canvas)
- Quiz tab: "Export as PDF" button (printable quiz format)

#### 3.3 Onboarding Flow
**Implementation:**
1. On first login (no notebooks exist), show a 3-step modal:
   - Step 1: "Welcome to SAGE! Upload your first PDF."
   - Step 2: "Ask a question to your AI tutor."
   - Step 3: "Generate a quiz to test yourself."
2. Store `hasSeenOnboarding` in localStorage

#### 3.4 Notebook Thumbnails
**Implementation:**
- Use react-pdf to render page 1 of each notebook's PDF as a small thumbnail on the Dashboard card
- Show metadata: page count, number of quizzes generated, last accessed

---

### Phase 4: Stretch Goals (Only If Time Permits)

#### 4.1 Real Multiplayer Battles
- Use Supabase Realtime channels for live PvP quiz battles
- Match two real users, sync question progression

#### 4.2 Whiteboard OCR
- Use the already-installed `tesseract.js` to OCR tldraw canvas exports
- Feed OCR text into the RAG pipeline as additional context chunks

#### 4.3 Keyboard Shortcuts
- `Ctrl+K` → Command palette
- `Ctrl+Enter` → Send chat
- `1-4` → Select quiz answer
- `Esc` → Close modals

#### 4.4 Settings Page
- Default quiz difficulty
- Default complexity level
- Global Socratic mode toggle
- Theme preference persistence

---

## 🎤 DEMO-DAY SCRIPT (Updated for V2)

### Pre-Demo Setup
1. **Pre-load 2 notebooks** (one technical CS PDF, one biology PDF)
2. **Have one notebook with existing chat history** to show persistence
3. **Have the Arena ready** with the mock fallback so you can show combat without needing real quiz data

### Demo Script (3 minutes)

**Opening (15 sec):**
> "This is SAGE — an AI study assistant powered by RAG. Unlike ChatGPT, every answer comes exclusively from YOUR notes, with verifiable citations."

**Core RAG Demo (60 sec):**
1. Open a pre-loaded notebook
2. Show the PDF viewer on the left panel *(Phase 1.1)*
3. Ask a question → watch the streaming answer appear with citations
4. **Click a citation** → PDF viewer jumps to that exact page
5. Toggle Socratic Mode → ask the same question → show it now guides instead of answering

**Learning Tools Demo (45 sec):**
6. Switch to Summary tab → Generate at "College" level → switch slider to "High School"
7. Switch to Quiz tab → Generate 5 Hard questions → answer one → show tiered hints
8. Switch to Mind Map tab → show the auto-generated visual with zoom/pan

**Gamification Demo (30 sec):**
9. Go to Dashboard → point out XP bar, streak counter, rank badge
10. Show the Weakness Workout notification
11. Go to Battle Arena → click "Find Match" → show the radar animation → play 2 questions with health bars

**Closing (15 sec):**
> "Every feature is grounded in the student's own material. The RAG architecture ensures zero hallucination, and the gamification keeps students engaged."

### Viva Questions (Updated)

| Question | Answer |
|----------|--------|
| "How is this different from ChatGPT?" | Grounded in student's OWN uploaded material. Citations prevent hallucination. ChatGPT uses internet knowledge; SAGE uses YOUR notes. |
| "What is RAG?" | Retrieval-Augmented Generation: retrieve top-k relevant chunks via cosine similarity, inject into LLM prompt as context, generate grounded response. |
| "Why pgvector over Pinecone?" | Single database for everything (users, chunks, embeddings, quiz history). Zero extra infra. Supabase free tier is sufficient for our scale. |
| "How do you prevent hallucination?" | System prompt forces LLM to ONLY use provided context. Relevance threshold (0.7) filters bad chunks. XML tag isolation prevents prompt injection. |
| "What's your embedding model?" | OpenAI text-embedding-3-small, 1536 dimensions, cosine similarity, top-5 retrieval. |
| "Why Clerk instead of Supabase Auth?" | Clerk provides a more polished auth UI out of the box (Google OAuth, user management dashboard) with less setup time. |
| "How does the gamification work?" | XP earned from quizzes (weighted by difficulty + confidence). Streaks tracked daily. SRS uses spaced repetition intervals (1, 3, 7 days) for missed questions. |
| "Is the multiplayer real-time?" | Currently uses AI simulation. Architecture supports Supabase Realtime for live PvP as a V2 feature. |

---

## 🧪 QA CHECKLIST (Pre-Demo)

### Critical Path Tests
- [ ] Upload a 30+ page PDF → verify chunks appear in DB
- [ ] Ask 5 questions → verify ALL have citations with correct page numbers
- [ ] Ask a question NOT in the notes → verify graceful refusal
- [ ] Toggle Socratic Mode → verify it asks guiding questions instead of answering
- [ ] Generate summary at all 3 complexity levels
- [ ] Generate quiz → answer all → submit → verify scoring + results
- [ ] Generate mind map → verify nodes render without overlap
- [ ] Play audio room → verify TTS playback
- [ ] Test Battle Arena → full flow: lobby → matchmaking → combat → resolution
- [ ] Refresh page during chat → verify messages persist
- [ ] Delete a notebook → verify clean deletion
- [ ] Resize to mobile → verify hamburger menu + responsive layout
- [ ] Test on a different browser (Firefox or Edge)

### Error Handling Tests
- [ ] Stop backend → verify toast error messages appear (not silent failures)
- [ ] Upload an invalid file (not PDF) → verify error handling
- [ ] Submit empty chat → verify input validation

---

## 📐 PRIORITY MATRIX

| Priority | Task | Impact | Effort |
|----------|------|--------|--------|
| 🔴 P0 | PDF Viewer + Citation Click | Critical for demo | Medium |
| 🔴 P0 | Server-Side Chat Persistence | Critical for viva | Medium |
| 🔴 P0 | Extract prompts to files | Code quality | Low |
| 🟡 P1 | Progress Analytics Page | High visual impact | Medium |
| 🟡 P1 | Loading Skeletons | Professional polish | Low |
| 🟡 P1 | Export Features | Practical utility | Medium |
| 🟢 P2 | Flashcard Mode | Nice to have | Medium |
| 🟢 P2 | Onboarding Flow | First impression | Low |
| 🟢 P2 | Notebook Thumbnails | Dashboard polish | Medium |
| 🟢 P2 | Keyboard Shortcuts | Power user feature | Low |
| ⚪ P3 | Real Multiplayer | Stretch goal | High |
| ⚪ P3 | Whiteboard OCR | Stretch goal | High |
| ⚪ P3 | Settings Page | Convenience | Low |

---

## 💰 CURRENT COST ESTIMATE

| Service | Usage | Cost |
|---------|-------|------|
| Supabase | Free tier (500MB DB, 1GB storage) | $0 |
| Clerk | Free tier (10K MAUs) | $0 |
| OpenAI Embeddings | ~$0.02 per 1M tokens | ~$1 |
| Gemini API | Free tier / minimal usage | ~$0-5 |
| Vercel (Frontend deploy) | Free tier | $0 |
| Railway (Backend deploy) | Free tier | $0 |
| **Total** | | **~$1-6** |

---

_Build Plan V2 — Written after full codebase audit. This is the single source of truth for the remainder of the SAGE project._
