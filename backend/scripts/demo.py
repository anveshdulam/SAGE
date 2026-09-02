import requests
import json
import os

# 1. Create Notebook
res = requests.post('http://127.0.0.1:8000/api/notebooks/', json={"title": "Demo Notebook"})
notebook_id = res.json()['notebook']['id']
# 2. Convert markdown to PDF and Upload
from fpdf import FPDF

md_path = "../build-plan.md"
with open(md_path, "r", encoding="utf-8") as f:
    text = f.read()

pdf = FPDF()
pdf.add_page()
pdf.set_font("Arial", size=12)
# Clean up unsupported characters for simple FPDF
text = text.encode('latin-1', 'replace').decode('latin-1')
for line in text.split('\n'):
    pdf.cell(200, 10, txt=line, ln=1, align="L")
pdf.output("build-plan.pdf")

print("Uploading PDF...")
with open("build-plan.pdf", "rb") as f:
    files = {"file": ("build-plan.pdf", f, "application/pdf")}
    res = requests.post(f'http://127.0.0.1:8000/api/notebooks/{notebook_id}/upload', files=files)
    print("Upload response:", res.json())

# 3. Test Chat
print("Testing Chat Endpoint...")
import time
time.sleep(2) # Give it a second to be ready

headers = {"Content-Type": "application/json"}
body = {"message": "What is the project described in this document?"}
# Using streaming request
with requests.post(f'http://127.0.0.1:8000/api/notebooks/{notebook_id}/chat', json=body, headers=headers, stream=True) as r:
    for line in r.iter_lines():
        if line:
            print(line.decode('utf-8'))

# 4. Test Summary
print("\nTesting Summary Endpoint...")
res_sum = requests.post(f'http://127.0.0.1:8000/api/notebooks/{notebook_id}/summary', json={"complexity_level": "College"})
print("Summary response status:", res_sum.status_code)
if res_sum.status_code == 200:
    print(res_sum.json().get('summary', '')[:200] + "...\n")

# 5. Test Mindmap
print("Testing Mindmap Endpoint...")
res_mm = requests.post(f'http://127.0.0.1:8000/api/notebooks/{notebook_id}/mindmap')
print("Mindmap response status:", res_mm.status_code)
if res_mm.status_code == 200:
    mm_data = res_mm.json()
    print(f"Generated {len(mm_data.get('nodes', []))} nodes and {len(mm_data.get('edges', []))} edges.")
    if mm_data.get('nodes'):
        print("First node sample:", mm_data['nodes'][0])
# 6. Test Quiz
print("\nTesting Quiz Generation Endpoint...")
res_quiz = requests.post(f'http://127.0.0.1:8000/api/notebooks/{notebook_id}/quiz/generate', json={"num_questions": 2, "difficulty": "Medium"})
print("Quiz generation status:", res_quiz.status_code)
if res_quiz.status_code == 200:
    q_data = res_quiz.json()
    quizzes = q_data.get("quizzes", [])
    print(f"Generated {len(quizzes)} quiz questions.")
    if quizzes:
        first_q = quizzes[0]
        print(f"First question: {first_q['question']}")
        
        # Test Submission
        print("\nTesting Quiz Submission Endpoint...")
        answers = []
        for i, q in enumerate(quizzes):
            answers.append({
                "quiz_id": q["id"],
                "selected_answer": "A", # arbitrary selection
                "confidence": "High"
            })
            
        res_submit = requests.post(f'http://127.0.0.1:8000/api/notebooks/{notebook_id}/quiz/submit', json={"answers": answers})
        print("Quiz submission status:", res_submit.status_code)
        if res_submit.status_code == 200:
            print("Submission results:", json.dumps(res_submit.json(), indent=2))
