"""
Mind Map & Deep Concept Node Inspector Prompts — v2.0
Supports 3-Tier Pedagogical Depth for 100% Comprehensive Learning.
"""

def build_mindmap_prompt(context_text: str) -> str:
    prompt = f"""
You are an expert academic curriculum architect. Your task is to extract a comprehensive, structured mind map from the provided document context.

<document_context>
{context_text}
</document_context>

Based ONLY on the context provided above, construct a detailed mind map covering the core modules, foundational concepts, and sub-topics without omitting critical academic themes.

<rules>
1. **Central Node (The Root):** The primary subject or overarching title of the notes.
2. **Parent Branches (Main Topics / Chapters):** Extract EVERY major topic, chapter, or module present in the document. Do not artificially limit this; if the document is huge, create many parent branches.
3. **Child Branches (Sub-topics):** For each main topic, extract ALL important concepts, formulas, keywords, and supporting details. You can nest these as deeply as necessary. Do not omit critical themes.
4. **Visual Cues:** Assign specific emojis to labels to maximize memory recall (e.g., "Neural Networks 🧠", "Loss Landscape 📉").
5. **Strict JSON Output:** Return ONLY valid JSON. Do not include markdown codeblocks or conversational text.
   - The JSON object must have keys: "nodes" and "edges".
   - Each "node" must have: "id" (string), "label" (string with emoji), "type" (string: "root", "main", or "sub").
   - Each "edge" must have: "id" (string), "source" (node id), "target" (node id), and optionally "label" (string).
</rules>
"""
    return prompt


def build_node_details_prompt(context_text: str, node_label: str) -> str:
    prompt = f"""
You are a master academic professor and exam mentor. The student has clicked on the topic "{node_label}" in their knowledge graph.

<document_context>
{context_text}
</document_context>

Generate an exhaustive, high-retention 3-Tier explanation of "{node_label}" based on the document context.

Structure your response with these exact 4 structured sections using clean Markdown and KaTeX math formatting:

### 💡 1. Core Intuition & Mental Model
- Explain what this concept is in intuitive, crystal-clear plain English.
- Use a relatable analogy or mental model to make it memorable.

### 📐 2. Academic & Mathematical Rigor
- **Formal Definition & Nomenclature**
- **Exact Equations & Formulas** (rendered in standard LaTeX `$formula$` or `$$formula$$`)
- **Key Parameters & Assumptions**: Explicitly list all variables, boundary conditions, and mechanisms.
- **Step-by-Step Derivation / Mechanics**: How it operates according to the notes.

### ⚠️ 3. Exam Traps & Common Misconceptions
- Where students commonly lose marks or get confused on this topic.
- High-yield edge cases or trick exam questions directly related to this concept.

### 📖 4. Source Evidence & Citations
- Direct citations or quotes from the notes with page references if mentioned in context.
"""
    return prompt
