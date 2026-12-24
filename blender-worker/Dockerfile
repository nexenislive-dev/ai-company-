FROM python:3.12-slim
ENV DEBIAN_FRONTEND=noninteractive PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN apt-get update && apt-get install -y --no-install-recommends blender ffmpeg ca-certificates libegl1 libgl1 libxrender1 libxi6 libxfixes3 libxkbcommon0 libsm6 && command -v blender && command -v ffmpeg && ffmpeg -version | head -n 1 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY main.py .
RUN useradd --system --uid 10001 blender && mkdir -p /tmp/blender && chown -R blender:blender /app /tmp/blender
USER blender
EXPOSE 8788
CMD ["uvicorn","main:app","--host","0.0.0.0","--port","8788","--workers","1"]
