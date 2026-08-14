FROM python:3.11-slim

WORKDIR /app

# Install system dependencies for build and audio processing
RUN apt-get update && apt-get install -y \
    build-essential \
    ffmpeg \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install the reranker dependency directly in the dockerfile for convenience
RUN pip install --no-cache-dir sentence-transformers

COPY . .

# Create the static audio directory
RUN mkdir -p static/audio

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
