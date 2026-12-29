FROM node:22-bookworm-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip git ca-certificates curl && rm -rf /var/lib/apt/lists/*
RUN npm install -g @openai/codex @anthropic-ai/claude-code
RUN python3 -m pip install --break-system-packages --no-cache-dir aider-chat openhands
WORKDIR /app
COPY requirements.txt .
RUN python3 -m pip install --break-system-packages --no-cache-dir fastapi uvicorn pydantic requests
COPY app.py .
RUN useradd --create-home --uid 10001 worker && mkdir -p /work && chown -R worker:worker /app /work
USER worker
ENV HOME=/home/worker
EXPOSE 8791
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8791"]
