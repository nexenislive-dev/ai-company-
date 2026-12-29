FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && useradd -m -u 10001 worker
COPY app.py guarded_security.py ./
RUN mkdir -p /data && chown -R worker:worker /data
USER worker
EXPOSE 8790
CMD ["uvicorn","app:app","--host","0.0.0.0","--port","8790"]
