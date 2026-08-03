import re

def chunk_text(text: str, chunk_size: int = 2000, overlap: int = 200) -> list[str]:
    """
    Splits text semantically across paragraph/sentence boundaries without mid-word or mid-formula breaks.
    """
    if len(text) <= chunk_size:
        return [text]

    # Split by double newlines or major structural markers first
    paragraphs = re.split(r'(\n\s*\n)', text)
    chunks = []
    current_chunk = []
    current_length = 0

    for part in paragraphs:
        part_len = len(part)
        if current_length + part_len > chunk_size and current_chunk:
            combined = "".join(current_chunk).strip()
            if combined:
                chunks.append(combined)
            
            # Keep overlap from the end of current_chunk
            overlap_buffer = []
            overlap_len = 0
            for prev_part in reversed(current_chunk):
                if overlap_len + len(prev_part) <= overlap:
                    overlap_buffer.insert(0, prev_part)
                    overlap_len += len(prev_part)
                else:
                    break
            
            current_chunk = list(overlap_buffer)
            current_length = overlap_len

        current_chunk.append(part)
        current_length += part_len

    if current_chunk:
        combined = "".join(current_chunk).strip()
        if combined:
            chunks.append(combined)

    return chunks

def process_pages(pages: list[dict], chunk_size: int = 2000, overlap: int = 200) -> list[dict]:
    """
    Processes all pages into indexed semantic chunks with page numbers and chapter headings.
    """
    chunks = []
    for page in pages:
        page_num = page.get("page_number", 1)
        headings = page.get("headings", [])
        page_chunks = chunk_text(page.get("content", ""), chunk_size, overlap)
        
        for c in page_chunks:
            chunks.append({
                "page_number": page_num,
                "content": c,
                "headings": headings
            })
    return chunks
