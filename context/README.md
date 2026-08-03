# SAGE Project Context (Token-Optimized for LLMs)

This directory contains dense, structured JSON files designed to feed full project knowledge into another LLM or a new session with minimal token consumption.

---

## 📁 Files Included

| File | Purpose | Size / Token Density |
| :--- | :--- | :--- |
| **[`sage_project_context.json`](file:///d:/anvesh/sage/context/sage_project_context.json)** | **Master All-In-One Context**: Tech stack, full file directory, DB schema, API routes, subsystems, bug fixes, and development history from Day 1 to present. | Highly Recommended (Complete Overview) |
| **[`architecture.json`](file:///d:/anvesh/sage/context/architecture.json)** | Tech stack, frontend/backend directory mapping, and dev server configurations. | Minimal tokens |
| **[`database_and_apis.json`](file:///d:/anvesh/sage/context/database_and_apis.json)** | Supabase schema, table structures, RPC functions, and all API endpoints. | Minimal tokens |
| **[`subsystems_and_rules.json`](file:///d:/anvesh/sage/context/subsystems_and_rules.json)** | Full-Knowledge Mastery Engine, 3-Tier MindMap, Level-Scaled AI Bot logic, and user rules. | Minimal tokens |

---

## 💡 How to Pass to Another LLM

Simply copy the content of **[`sage_project_context.json`](file:///d:/anvesh/sage/context/sage_project_context.json)** and paste it with the prompt:
> *"Here is the complete JSON specification of my project SAGE. Use this as full context for all subsequent tasks."*
