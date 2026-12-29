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

RUN git clone --depth 1 https://github.com/Lightricks/LTX-Video.git /opt/LTX-Video \
    && python3.10 -m pip install --upgrade pip \
    && python3.10 -m pip install torch==2.5.1 torchvision==0.20.1 --index-url https://download.pytorch.org/whl/cu124 \
    && python3.10 -m pip install -e "/opt/LTX-Video[inference]"

COPY ltx-worker/requirements.txt /tmp/requirements.txt
RUN python3.10 -m pip install -r /tmp/requirements.txt

COPY ltx-worker/app.py /app/app.py
RUN mkdir -p /data/jobs /data/outputs

EXPOSE 8080
RUN useradd --create-home --uid 10001 worker
USER worker
CMD ["python3.10", "-m", "uvicorn", "app:APP", "--app-dir", "/app", "--host", "0.0.0.0", "--port", "8080"]
