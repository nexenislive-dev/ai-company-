FROM python:3.12-slim
ARG BLACKBIRD_REF=471ef970b4cd45378de1270c1b2b06687aa158b7
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/blackbird
RUN git init . && git remote add origin https://github.com/antoniaci/blackbird.git && git fetch --depth 1 origin ${BLACKBIRD_REF} && git checkout --detach FETCH_HEAD
RUN pip install --no-cache-dir -r requirements.txt fastapi uvicorn
COPY app.py /app.py
RUN useradd --create-home --uid 10001 blackbird && mkdir -p /data/results && ln -s /data/results /opt/blackbird/results && chown -R blackbird:blackbird /opt/blackbird /data
USER blackbird
ENV BLACKBIRD_RESULTS=/data/results
EXPOSE 8087
CMD ["uvicorn","app:app","--app-dir","/","--host","0.0.0.0","--port","8087"]
