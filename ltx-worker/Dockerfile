FROM nvidia/cuda:12.4.1-cudnn-devel-ubuntu22.04

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    LTX_REPO=/opt/LTX-Video \
    LTX_PIPELINE_CONFIG=configs/ltxv-2b-0.9.8-distilled.yaml \
    LTX_DATA_DIR=/data

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3.10 python3.10-venv python3-pip git ffmpeg libgl1 libglib2.0-0 libsm6 libxext6 libxrender1 \
    && rm -rf /var/lib/apt/lists/*

ARG LTX_REPO_REF=4b2d053057623ddd4d0a1d3e9cd28890e9ef487f
RUN git init /opt/LTX-Video \
    && git -C /opt/LTX-Video remote add origin https://github.com/Lightricks/LTX-Video.git \
    && git -C /opt/LTX-Video fetch --depth 1 origin "$LTX_REPO_REF" \
    && git -C /opt/LTX-Video checkout --detach FETCH_HEAD \
    && python3.10 -m pip install --upgrade pip \
    && python3.10 -m pip install torch==2.5.1 torchvision==0.20.1 --index-url https://download.pytorch.org/whl/cu124 \
    && python3.10 -m pip install -e "/opt/LTX-Video[inference]"

COPY ltx-worker/requirements.txt /tmp/requirements.txt
RUN python3.10 -m pip install -r /tmp/requirements.txt

COPY ltx-worker/app.py /app/app.py

EXPOSE 8080
RUN useradd --create-home --uid 10001 worker \
    && mkdir -p /data/jobs /data/outputs /data/cache/huggingface /data/cache/torch \
    && chown -R worker:worker /data
ENV HF_HOME=/data/cache/huggingface \
    TORCH_HOME=/data/cache/torch \
    XDG_CACHE_HOME=/data/cache
USER worker
CMD ["python3.10", "-m", "uvicorn", "app:APP", "--app-dir", "/app", "--host", "0.0.0.0", "--port", "8080"]
