"""
Quiz Generation Prompt — v1.0
Used by: services/quiz_gen.py → generate_quiz_questions()
"""


def build_quiz_prompt(num_questions: int, difficulty: str, chunks: list[dict]) -> str:
    context_text = ""
    for chunk in chunks:
        context_text += f"\n{chunk.get('content', '')}\n"

    diff_instruction = ""
    if difficulty.lower() == "easy":
        diff_instruction = "Make the questions straightforward and focused on basic facts."
    elif difficulty.lower() == "medium":
        diff_instruction = "Make the questions moderately challenging, testing conceptual understanding."
    elif difficulty.lower() == "hard":
        diff_instruction = "Make the questions difficult, requiring synthesis of multiple ideas."
    elif difficulty.lower() == "olympic":
        diff_instruction = "Make the questions extremely rigorous, at the level of a competitive Olympiad, demanding deep critical thinking."
    else:
        diff_instruction = "Make the questions moderately challenging."

    prompt = f"""
Task: Generate a multiple-choice quiz strictly from the provided text.

Rules:
1. Generate exactly {num_questions} questions.
2. {diff_instruction} Ensure you set the `difficulty` field strictly to one of: "easy", "medium", "hard", "olympic".
3. Base all questions strictly on the <context>. Do not test outside knowledge.
4. Provide exactly 4 options per question, including 1 correct answer and 3 highly plausible distractors based on common student misconceptions.
5. Cognitive Diversity: Ensure a balanced mix of questions (Recall, Application, Analysis).
6. HINTS RULE: ONLY generate the `hints` object for "hard" or "olympic" difficulty questions. Omit `hints` entirely for easy/medium questions.
   - tier_1: Conceptual nudge (no answers).
   - tier_2: Text location anchor + distractor warning.
7. Output STRICT JSON only. No markdown formatting outside the JSON block. DO NOT include trailing commas.

<context>
{context_text}
</context>

Output Schema MUST follow this exactly:
[
  {{
    "id": "q1",
    "topic_tag": "string",
    "cognitive_level": "Recall",
    "difficulty": "easy", // Must match the level requested or inferred
    "question_text": "string",
    "options": {{
      "A": "First",
      "B": "Second",
      "C": "Third",
      "D": "Fourth"
    }},
    "correct_answer": "A",
    "explanation": "string",
    "distractor_rationale": "string",
    "diagnostic_feedback": "string",
    "hints": {{
        "tier_1": "string",
        "tier_2": "string"
    }},
    "source_page": 1
  }}
]
"""
    return prompt
