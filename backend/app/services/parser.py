import pdfplumber
import io
import re

def extract_text_from_file(file_bytes: bytes, filename: str = "document.pdf") -> list[dict]:
    """
    High-throughput text and structural extraction for PDF, Markdown (.md), and plain text (.txt) files.
    Preserves page boundaries, headings, formulas, and tabular structures.
    """
    filename_lower = filename.lower()
    
    if filename_lower.endswith('.pdf'):
        pages = []
        try:
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for i, page in enumerate(pdf.pages):
                    page_text = page.extract_text(layout=True) or page.extract_text() or ""
                    
                    # Extract and append markdown tables if present
                    try:
                        tables = page.extract_tables()
                        if tables:
                            table_strings = []
                            for table in tables:
                                if table and len(table) > 1:
                                    header = [str(cell or "").strip() for cell in table[0]]
                                    separator = ["---" for _ in header]
                                    rows = [[str(cell or "").strip() for cell in row] for row in table[1:]]
                                    md_table = "\n| " + " | ".join(header) + " |\n| " + " | ".join(separator) + " |\n"
                                    for r in rows:
                                        md_table += "| " + " | ".join(r) + " |\n"
                                    table_strings.append(md_table)
                            if table_strings:
                                page_text += "\n\n### Extracted Tables:\n" + "\n".join(table_strings)
                    except Exception as table_err:
                        pass # Non-fatal table extraction fallback
                    
                    # Identify section headings in page
                    headings = []
                    for line in page_text.split('\n')[:10]:
                        line_clean = line.strip()
                        if re.match(r'^(Chapter|Section|\d+\.|\b[A-Z\s]{4,}\b)', line_clean) and len(line_clean) < 80:
                            headings.append(line_clean)

                    if page_text.strip():
                        pages.append({
                            "page_number": i + 1,
                            "content": page_text.strip(),
                            "headings": headings
                        })
        except Exception as e:
            print(f"Error parsing PDF with pdfplumber: {e}")
            # Fallback to basic pypdf if available
            try:
                import pypdf
                reader = pypdf.PdfReader(io.BytesIO(file_bytes))
                for idx, p in enumerate(reader.pages):
                    txt = p.extract_text() or ""
                    if txt.strip():
                        pages.append({
                            "page_number": idx + 1,
                            "content": txt.strip(),
                            "headings": []
                        })
            except Exception as pypdf_err:
                print(f"Fallback pypdf parser also failed: {pypdf_err}")

        return pages
    
    elif filename_lower.endswith(('.md', '.markdown', '.txt')):
        try:
            text = file_bytes.decode('utf-8')
        except UnicodeDecodeError:
            text = file_bytes.decode('latin-1', errors='ignore')
        
        # Split markdown/txt into logical sections or ~2500 char pages
        lines = text.split('\n')
        pages = []
        current_page = []
        current_headings = []
        current_len = 0
        page_num = 1
        
        for line in lines:
            if line.startswith('#'):
                current_headings.append(line.strip('# \t'))
            current_page.append(line)
            current_len += len(line) + 1
            if current_len > 2500 or (line.startswith('# ') and current_len > 800):
                page_content = '\n'.join(current_page).strip()
                if page_content:
                    pages.append({
                        "page_number": page_num,
                        "content": page_content,
                        "headings": list(current_headings)
                    })
                    page_num += 1
                current_page = []
                current_headings = []
                current_len = 0
                
        if current_page:
            page_content = '\n'.join(current_page).strip()
            if page_content:
                pages.append({
                    "page_number": page_num,
                    "content": page_content,
                    "headings": list(current_headings)
                })
        return pages
        
    return []

# Backward compatibility alias
def extract_text_from_pdf(file_bytes: bytes, filename: str = "document.pdf") -> list[dict]:
    return extract_text_from_file(file_bytes, filename)
