# Chatterbox multilingual inference service

Runs the upstream Chatterbox multilingual TTS model. It supports the language IDs listed by the upstream model, including Hindi. A reference recording may be supplied for authorized voice conditioning; without one, synthesis requires the model's bundled default conditioning assets.

The first request downloads the model files from Hugging Face. CUDA is recommended. The upstream repository is MIT licensed, but verify the exact model card and weight terms before commercial use. The upstream project currently describes itself as retired research; this container pins the published `chatterbox-tts==0.1.7` package and is not a promise of upstream maintenance.
