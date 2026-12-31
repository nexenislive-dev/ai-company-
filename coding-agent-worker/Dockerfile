FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_CONSTRAINT=/app/constraints.txt
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl git \
    && curl -fsSL https://deb.nodesource.com/setup_22.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*
RUN npm install -g @openai/codex @anthropic-ai/claude-code
WORKDIR /app
COPY requirements.txt constraints.txt ./
RUN python -m pip install --no-cache-dir --prefer-binary -r requirements.txt
COPY app.py .
RUN useradd --create-home --uid 10001 worker && mkdir -p /work && chown -R worker:worker /app /work
USER worker
ENV HOME=/home/worker
EXPOSE 8791
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8791"]
