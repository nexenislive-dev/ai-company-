FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends tor && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN pip install --no-cache-dir fastapi uvicorn stem 'requests[socks]'
COPY app.py /app/app.py
RUN mkdir -p /var/lib/tor && chown -R debian-tor:debian-tor /var/lib/tor
EXPOSE 9050 8088
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8088"]
