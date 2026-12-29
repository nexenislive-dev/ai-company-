# Kokoro TTS inference service

Runs the upstream `hexgrad/kokoro` inference library and downloads the Apache-licensed Kokoro-82M model on first synthesis. It supports the upstream language codes and voice IDs; the service defaults to `af_heart` (American English).

The service is private and bearer-token protected. It returns WAV audio as base64 for the main voice worker's engine router. First request may be slow while model weights are downloaded and cached. CPU inference is supported but a GPU is recommended for throughput.

Required environment: `KOKORO_WORKER_TOKEN`. Optional: `KOKORO_DEFAULT_VOICE`.
