FROM pytorch/pytorch:2.6.0-cuda12.4-cudnn9-runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libsndfile1 espeak-ng ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY app.py .
RUN useradd --create-home --uid 10001 worker && mkdir -p /home/worker/.cache/huggingface && chown -R worker:worker /home/worker/.cache
USER worker
ENV HOME=/home/worker
EXPOSE 8096
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8096","--workers","1"]
