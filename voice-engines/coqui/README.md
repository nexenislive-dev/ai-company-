# Coqui XTTS inference service

Runs the Coqui TTS API using the XTTS v2 multilingual model. A user-authorized reference recording is required for speaker conditioning; no reference audio is fetched from a URL. The worker accepts ISO language codes supported by XTTS.

## License and model terms

The upstream TTS code is MPL-2.0. XTTS v2 model weights have separate Coqui Public Model License terms; check those terms before use. Treat this deployment as non-commercial unless the exact model license explicitly grants commercial rights.

## Runtime

Python 3.10 is used for compatibility with the upstream package. The first request downloads model files. GPU is recommended; set `COQUI_WORKER_TOKEN`, optional `COQUI_MODEL` and `COQUI_DEVICE`.
