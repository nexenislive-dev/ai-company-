# ComfyUI GPU worker

Runs the official Comfy-Org ComfyUI backend at a pinned upstream commit. It is reachable only on the private Docker network; do not publish port 8188 to the internet because ComfyUI's API is not authenticated by default.

The specialist worker uses `COMFYUI_URL=http://comfyui:8188` to submit workflows and poll prompt status. The `models` volume is persistent but starts empty. Install only model weights whose licenses and use terms you have checked; ComfyUI itself does not include image-generation model weights.

## Deployment

Start the optional GPU profile on an NVIDIA host with NVIDIA Container Toolkit:

```bash
docker compose --profile gpu up -d --build
```

The first image build installs the ComfyUI backend and its Python dependencies. The first inference still requires compatible model checkpoints, VAE/CLIP files and any custom nodes referenced by the submitted workflow. Model weights are not downloaded automatically or bundled in this image.
