FROM python:3.10-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libsndfile1 espeak-ng build-essential gcc g++ && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --upgrade pip setuptools wheel && python -m pip install --no-cache-dir -r requirements.txt
COPY app.py .
RUN useradd --create-home --uid 10001 worker && mkdir -p /home/worker/.local/share/tts && chown -R worker:worker /home/worker/.local
USER worker
ENV HOME=/home/worker
EXPOSE 8094
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8094","--workers","1"]
