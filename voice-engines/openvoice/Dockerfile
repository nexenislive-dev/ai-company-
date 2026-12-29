FROM pytorch/pytorch:2.1.0-cuda11.8-cudnn8-runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends git ffmpeg libsndfile1 espeak-ng build-essential && rm -rf /var/lib/apt/lists/*
WORKDIR /opt
RUN git clone --depth 1 https://github.com/myshell-ai/OpenVoice.git /opt/OpenVoice \
    && python -m pip install --no-cache-dir -e /opt/OpenVoice \
    && python -m pip install --no-cache-dir git+https://github.com/myshell-ai/MeloTTS.git \
    && python -m unidic download
WORKDIR /app
COPY requirements.txt .
RUN python -m pip install --no-cache-dir -r requirements.txt
COPY app.py .
RUN useradd --create-home --uid 10001 worker && mkdir -p /models && chown -R worker:worker /models
USER worker
ENV HOME=/home/worker OPENVOICE_MODEL_DIR=/models
EXPOSE 8097
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8097","--workers","1"]
