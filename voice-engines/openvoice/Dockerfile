FROM pytorch/pytorch:2.1.0-cuda11.8-cudnn8-runtime
ENV DEBIAN_FRONTEND=noninteractive TZ=Etc/UTC PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends git ffmpeg libsndfile1 espeak-ng build-essential tzdata && rm -rf /var/lib/apt/lists/*
WORKDIR /opt
ARG OPENVOICE_REF=74a1d147b17a8c3092dd5430504bd83ef6c7eb23
ARG MELOTTS_REF=209145371cff8fc3bd60d7be902ea69cbdb7965a
RUN git init /opt/OpenVoice \
    && git -C /opt/OpenVoice remote add origin https://github.com/myshell-ai/OpenVoice.git \
    && git -C /opt/OpenVoice fetch --depth 1 origin "$OPENVOICE_REF" \
    && git -C /opt/OpenVoice checkout FETCH_HEAD \
    && python -m pip install --no-cache-dir -e /opt/OpenVoice \
    && python -m pip install --no-cache-dir "git+https://github.com/myshell-ai/MeloTTS.git@$MELOTTS_REF" \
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
