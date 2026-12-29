#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"

# Import every curated upstream as a pinned Git submodule. This keeps each
# complete upstream Git repository intact and avoids copying source into a
# monolithic application tree. Submodules are checked out under third_party/.
mkdir -p third_party
: > third_party/REPOSITORY_IMPORT_MANIFEST.tsv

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
  "vxc0ntrol/pentagi"
  "gr33n37/gr33n37-ip-changer"
  "antoniaci/blackbird"
  "affaan-m/ECC"
)

for repo in "${repos[@]}"; do
  path="third_party/$repo"
  url="https://github.com/$repo.git"
  if [[ -e "$path/.git" || -f "$path" ]]; then
    echo "Already present: $repo"
    sha="$(git -C "$path" rev-parse HEAD)"
    printf 'PRESENT\t%s\t%s\t%s\n' "$repo" "$sha" "$path" >> third_party/REPOSITORY_IMPORT_MANIFEST.tsv
    continue
  fi
  echo "Importing complete repository history: $repo"
  git submodule add "$url" "$path" || {
    echo "FAILED"
done

git submodule sync --recursive
git submodule update --init --recursive
git submodule status --recursive

failed="$(grep -c '^FAILED\t' third_party/REPOSITORY_IMPORT_MANIFEST.tsv || true)"
if [[ "$failed" -ne 0 ]]; then
  echo "$failed upstream repositories failed to import."
  exit 1
fi
\t'"$repo" >> third_party/REPOSITORY_IMPORT_MANIFEST.tsv
    continue
  }
  sha="$(git -C "$path" rev-parse HEAD)"
  printf 'IMPORTED\t%s\t%s\t%s\n' "$repo" "$sha" "$path" >> third_party/REPOSITORY_IMPORT_MANIFEST.tsv
done

git submodule sync --recursive
git submodule status --recursive
