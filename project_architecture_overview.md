# SAGE: Project Architecture & Technical Overview

This document provides a complete, end-to-end breakdown of how the SAGE platform works, the technologies used, and the core features. Use this guide to explain the project to your group mates and supervisor.

---

## 1. High-Level Concept
**SAGE** is an AI-powered, gamified study platform. It transforms static documents (like lecture slides or PDF notes) into interactive learning experiences. Instead of just reading, users can chat with their documents, view generated mind maps, listen to audio podcasts of their notes, and take dynamically generated quizzes—all tied together with a gamified progression system (XP, Leaderboards, Spaced Repetition).

---

## 2. Technology Stack
The platform uses a modern, decoupled architecture splitting the frontend and backend.

### Frontend (Client-Side)
* **Framework:** React.js (built with Vite for fast bundling)
* **Routing:** React Router (`react-router-dom`) for navigation between dashboards, notebooks, and arenas.
* **Styling:** Tailwind CSS v4 & custom CSS variables for a modern, glassmorphic UI.
* **Authentication:** Clerk (handles secure login, signup, and user session management).
* **Animations:** Framer Motion (used for smooth transitions, the landing page chat animation, and UI micro-interactions).
* **Icons:** Lucide React.
* **Diagrams:** React Flow (for rendering the interactive Mind Maps).

### Backend (Server-Side)
* **Framework:** FastAPI (Python) - Chosen for its high performance and native support for asynchronous code (`async`/`await`), which is critical when waiting for AI model responses.
* **Database & Vector Store:** Supabase (PostgreSQL). It stores standard relational data (users, quizzes, stats) and uses the `pgvector` extension to store mathematical representations (embeddings) of text.

### AI & Machine Learning Integrations
* **LLM Engine:** Google Gemini AI. Used for answering chat questions, generating quizzes, and extracting entities for mind maps.
* **Audio Processing:** Deepgram API (used for Speech-to-Text and Text-to-Speech in the Socratic Audio Room).

---

## 3. Core Workflows (How It Actually Works)

Here is the step-by-step breakdown of how the platform processes data under the hood.

### A. The Ingestion Pipeline (Uploading a PDF)
When a user uploads a PDF:
1. The file is sent to the **FastAPI backend**.
2. The backend extracts the raw text from the PDF.
3. **Chunking:** The text is split into smaller, manageable pieces (chunks) so the AI can process them efficiently.
4. **Embedding:** Each chunk is passed to the AI to generate a "Vector Embedding" (a massive array of numbers representing the semantic meaning of the text).
5. **Storage:** These embeddings are saved into **Supabase** alongside the original text.

### B. Retrieval-Augmented Generation (RAG) Chat
When a user asks a question in the chat:
1. The user's question is converted into a vector embedding.
2. The backend performs a **Similarity Search** in Supabase, finding the text chunks that mathematically match the question's embedding.
3. The backend sends the user's question *plus* the matching text chunks to **Google Gemini**.
4. Gemini generates a highly accurate answer based *only* on the provided context, preventing hallucinations.

---

## 4. Feature Modules (Topics to Present)

When presenting, you can break the project down into these specific "Modules" that your team worked on:

### 💡 Module 1: Interactive Learning Tools
* **Auto Mind Maps:** The AI scans the document, extracts key entities (like "Neuron", "Synapse"), determines their relationships, and the frontend plots them visually.
* **Socratic Audio Room:** An interactive podcast mode where users can speak their questions (Speech-to-Text) and the AI replies with a synthesized voice (Text-to-Speech).
* **Dynamic Quiz Generation:** The AI generates multiple-choice questions on the fly based on the document's content, featuring adjustable difficulties (Easy, Medium, Hard, Olympic).

### 📈 Module 2: Study Optimization
* **Spaced Repetition System (SRS):** A scientifically proven learning method. When a user gets a quiz question wrong, the algorithm schedules a review for the next day. If they get it right, the interval doubles (exponential backoff), ensuring long-term retention.
* **Pomodoro Timer:** A built-in focus timer that rewards users with XP points for completing uninterrupted study sessions.
* **Analytics Dashboard:** Heatmaps and charts showing daily study streaks and mastery over specific topics.

### 🎮 Module 3: Gamification Arena
* **XP & Ranking System:** Users earn XP for studying, taking quizzes, and reviewing SRS cards, which levels up their global rank.
* **Global Leaderboards:** Real-time competition among students.
* **1v1 Matches:** Users can challenge each other in the "Arena" to answer AI-generated questions under time pressure.

> [!TIP]
> **Key Selling Point for Supervisor:** Emphasize that SAGE solves the "blank page syndrome" of studying. Instead of forcing students to write their own flashcards and notes, SAGE instantly generates a personalized, gamified curriculum directly from their course materials using state-of-the-art RAG (Retrieval-Augmented Generation) architecture.
