# F5-TTS inference service

Runs the upstream F5-TTS inference API in an isolated CUDA container. A user-supplied reference recording and its exact transcript are required for reference-voice synthesis. The worker never fetches reference audio from arbitrary URLs.

## License and usage restriction

The upstream source code is MIT, but the commonly used pretrained F5-TTS model weights are released under CC-BY-NC terms. This deployment is for non-commercial personal/research use only unless the exact model weights and terms you select separately grant broader rights. Do not use these weights for a commercial product.

## Runtime

Requires NVIDIA Container Toolkit and a CUDA-compatible GPU. The first synthesis downloads model weights from Hugging Face and may take several minutes. Set `F5_TTS_WORKER_TOKEN`; optional `F5_TTS_MODEL` and `F5_TTS_DEVICE`.
