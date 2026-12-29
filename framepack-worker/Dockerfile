FROM nvidia/cuda:12.6.3-cudnn-devel-ubuntu22.04

ENV DEBIAN_FRONTEND=noninteractive PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 FRAMEPACK_REPO=/opt/FramePack FRAMEPACK_DATA_DIR=/data HF_HOME=/data/huggingface
RUN apt-get update && apt-get install -y --no-install-recommends python3.10 python3.10-venv python3-pip git ffmpeg libgl1 libglib2.0-0 libsm6 libxext6 libxrender1 && rm -rf /var/lib/apt/lists/*
ARG FRAMEPACK_REPO_REF=97fe5dbe06ac1f337ece08935b1076a35eefeeb9
RUN git clone https://github.com/lllyasviel/FramePack.git /opt/FramePack \
    && git -C /opt/FramePack checkout "$FRAMEPACK_REPO_REF" \
    && python3.10 -m pip install --upgrade pip \
    && python3.10 -m pip install torch==2.6.0 torchvision==0.21.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cu126 \
    && python3.10 -m pip install -r /opt/FramePack/requirements.txt \
    && python3.10 -m pip install fastapi uvicorn gradio_client requests pydantic
COPY framepack-worker/app.py /app/app.py
RUN useradd --create-home --uid 10002 worker && mkdir -p /data/jobs /data/inputs /data/outputs /data/huggingface /opt/FramePack/hf_download /opt/FramePack/outputs && chown -R worker:worker /data /opt/FramePack/hf_download /opt/FramePack/outputs
USER worker
EXPOSE 8080
CMD ["python3.10", "-m", "uvicorn", "app:APP", "--app-dir", "/app", "--host", "0.0.0.0", "--port", "8080"]
