#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

# Keep each upstream as a complete, pinned Git submodule under third_party/.
mkdir -p third_party

# Normalize nested SSH submodule URLs to HTTPS for CI runners.
git config --global --add url."https://github.com/".insteadOf git@github.com:
git config --global --add url."https://github.com/".insteadOf ssh://git@github.com/
# Some upstreams store large Git LFS assets; keep source checkouts deterministic.
export GIT_LFS_SKIP_SMUDGE=1
export GIT_LFS_SKIP_DOWNLOAD_ERRORS=1
manifest="third_party/REPOSITORY_IMPORT_MANIFEST.tsv"
tmp_manifest="$(mktemp)"
trap 'rm -f "$tmp_manifest"' EXIT
printf 'STATUS\tREPOSITORY\tCOMMIT\tPATH\n' > "$tmp_manifest"

repos=(
  "remotion-dev/remotion"
  "heygen-com/hyperframes"
  "greensock/GSAP"
  "FFmpeg/FFmpeg"
  "mrdoob/three.js"
  "blender/blender"
  "comfyanonymous/ComfyUI"
  "rany2/edge-tts"
  "openai/whisper"
  "hexgrad/kokoro"
  "SWivid/F5-TTS"
  "coqui-ai/TTS"
  "myshell-ai/OpenVoice"
  "resemble-ai/chatterbox"
  "pipecat-ai/pipecat"
  "AgriciDaniel/claude-youtube"
  "Anil-matcha/AI-Youtube-Shorts-Generator"
  "jdepoix/youtube-transcript-api"
  "yt-dlp/yt-dlp"
  "googleapis/google-api-python-client"
  "vercel/next.js"
  "withastro/astro"
  "tailwindlabs/tailwindcss"
  "shadcn-ui/ui"
  "magicuidesign/magicui"
  "expo/expo"
  "nativewind/nativewind"
  "callstack/react-native-paper"
  "nextlevelbuilder/ui-ux-pro-max-skill"
  "anthropics/skills"
  "anthropics/claude-code"
  "openai/codex"
  "All-Hands-AI/OpenHands"
  "Aider-AI/aider"
  "obra/superpowers"
  "Panniantong/Agent-Reach"
  "googlemaps/google-maps-services-python"
  "praw-dev/praw"
  "python-telegram-bot/python-telegram-bot"
  "microsoft/playwright"
  "context-dot-dev/blood-browser"
  "mem0ai/mem0"
  "supabase/supabase"
  "semgrep/semgrep"
  "BitterSecurity/Decepticon"
  "vxcontrol/pentagi"
  "gr33n37/gr33n37-ip-changer"
  "antoniaci/blackbird"
  "affaan-m/ECC",
  "Tencent-Hunyuan/HunyuanVideo",
  "Lightricks/LTX-Video",
  "Wan-Video/Wan2.1",
  "OpenTalker/SadTalker",
  "Rudrabha/Wav2Lip",
  "RVC-Project/Retrieval-based-Voice-Conversion-WebUI",
  "ggml-org/llama.cpp",
  "ollama/ollama",
  "vllm-project/vllm",
  "huggingface/transformers",
  "huggingface/diffusers",
  "langchain-ai/langchain",
  "crewAIInc/crewAI",
  "microsoft/autogen",
  "browser-use/browser-use",
  "firecrawl/firecrawl",
  "scrapy/scrapy",
  "projectdiscovery/nuclei",
  "zaproxy/zaproxy",
  "continuedev/continue",
  "SWE-agent/SWE-agent",
  "getumbrel/llama-gpt",
  "BerriAI/litellm",
  "FlowiseAI/Flowise",
  "n8n-io/n8n",
  "modelcontextprotocol/servers",
  "anthropics/anthropic-cookbook",
  "googleapis/python-genai",
  "NVIDIA/TensorRT-LLM",
  "NVIDIA/NeMo",
  "KhronosGroup/glTF",
  "godotengine/godot",
  "opencv/opencv"
)

failed=0
for upstream in "${repos[@]}"; do
  path="third_party/$upstream"
  url="https://github.com/$upstream.git"
  echo "::group::Import $upstream"

  if git -C "$path" rev-parse --verify HEAD >/dev/null 2>&1; then
    sha="$(git -C "$path" rev-parse HEAD)"
    printf 'PRESENT\t%s\t%s\t%s\n' "$upstream" "$sha" "$path" >> "$tmp_manifest"
    echo "Already present at $sha"
    echo "::endgroup::"
    continue
  fi

  if [[ -e "$path" ]] && ! git -C "$path" rev-parse --show-toplevel >/dev/null 2>&1; then
    echo "Refusing to overwrite non-Git path: $path" >&2
    printf 'FAILED\t%s\t-\t%s\n' "$upstream" "$path" >> "$tmp_manifest"
    failed=$((failed + 1))
    echo "::endgroup::"
    continue
  fi

  # A shallow clone contains the complete current source tree without fetching
  # every upstream commit and tag across dozens of very large repositories.
  if git -c filter.lfs.smudge= -c filter.lfs.process= submodule add --depth 1 "$url" "$path"; then
    sha="$(git -C "$path" rev-parse HEAD)"
    printf 'IMPORTED\t%s\t%s\t%s\n' "$upstream" "$sha" "$path" >> "$tmp_manifest"
    echo "Imported full repository at $sha"
  else
    echo "Import failed: $upstream" >&2
    printf 'FAILED\t%s\t-\t%s\n' "$upstream" "$path" >> "$tmp_manifest"
    failed=$((failed + 1))
  fi
  echo "::endgroup::"
done

mv "$tmp_manifest" "$manifest"
trap - EXIT

git submodule sync --recursive
if ! git submodule update --init --depth 1; then
  echo "One or more submodules could not be checked out." >&2
  failed=$((failed + 1))
fi
git submodule status --recursive

if (( failed > 0 )); then
  echo "$failed of ${#repos[@]} upstream imports/checkouts failed." >&2
  exit 1
fi

echo "Successfully imported all ${#repos[@]} upstream repositories."
