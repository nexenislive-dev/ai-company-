FROM pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime
ENV DEBIAN_FRONTEND=noninteractive PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends git ffmpeg libgl1 libglib2.0-0 libsm6 libxext6 libxrender1 ca-certificates && rm -rf /var/lib/apt/lists/*
ARG COMFYUI_REF=cf82f2ac9899a04303c1b7cdbbfb17e5c74d0733
RUN git init /app \
    && git -C /app remote add origin https://github.com/Comfy-Org/ComfyUI.git \
    && git -C /app fetch --depth 1 origin "$COMFYUI_REF" \
    && git -C /app checkout FETCH_HEAD \
    && grep -vE '^(torch|torchvision)$' /app/requirements.txt > /tmp/requirements-no-torch.txt \
    && python -m pip install --no-cache-dir -r /tmp/requirements-no-torch.txt
WORKDIR /app
RUN useradd --create-home --uid 10001 worker && mkdir -p /app/models /app/input /app/output /app/temp \
    && chown -R worker:worker /app
USER worker
EXPOSE 8188
CMD ["python","main.py","--listen","0.0.0.0","--port","8188"]
