# OpenVoice V2 inference service

Runs the official OpenVoice V2 tone-colour converter with MeloTTS base speakers. The service downloads the official V2 checkpoint archive on first use and extracts it into persistent `/models`. It supports the language codes exposed by this service: English, Spanish, French, Chinese, Japanese and Korean. User-supplied reference audio is used only for the current synthesis request and must be user-owned or explicitly authorized.

The service requires an NVIDIA GPU for practical inference. The OpenVoice V1/V2 source code is MIT licensed. MeloTTS and the exact downloaded model checkpoints have their own license terms; review all of them before commercial use. Keep the model volume persistent so the large checkpoint archive is not downloaded on every restart.
