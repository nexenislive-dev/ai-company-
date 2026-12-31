from pathlib import Path
import ast
import unittest

ROOT = Path(__file__).resolve().parents[1]

class CpuFirstVoiceTests(unittest.TestCase):
    def test_voice_worker_python_compiles(self):
        source = (ROOT / "voice-worker/app.py").read_text(encoding="utf-8")
        ast.parse(source)

    def test_gpu_engines_are_opt_in_and_blocked_by_default(self):
        source = (ROOT / "voice-worker/app.py").read_text(encoding="utf-8")
        self.assertIn('os.environ.get("VOICE_ENABLE_GPU_ENGINES", "false")', source)
        self.assertIn('if body.engine in GPU_ENGINES and not GPU_ENGINES_ENABLED:', source)
        self.assertIn('raise HTTPException(503, "This GPU TTS engine is isolated and disabled in the CPU-first runtime")', source)

    def test_auto_mode_always_has_cpu_kokoro_fallback(self):
        source = (ROOT / "voice-worker/app.py").read_text(encoding="utf-8")
        self.assertIn('candidates.append("kokoro")', source)
        self.assertIn('if GPU_ENGINES_ENABLED:', source)

    def test_compose_defaults_gpu_tts_to_disabled(self):
        source = (ROOT / "deploy/specialists/compose.yaml").read_text(encoding="utf-8")
        self.assertIn('VOICE_ENABLE_GPU_ENGINES: ${VOICE_ENABLE_GPU_ENGINES:-false}', source)

    def test_default_specialist_stack_does_not_require_gpu_network(self):
        source = (ROOT / "deploy/specialists/compose.yaml").read_text(encoding="utf-8")
        self.assertNotIn("networks: [default, hpc]", source)
        self.assertNotIn("external: true", source)

    def test_hpc_services_remain_in_gpu_profile(self):
        source = (ROOT / "deploy/hpc/compose.yaml").read_text(encoding="utf-8")
        self.assertGreaterEqual(source.count('profiles: ["gpu"]'), 6)
        self.assertIn('gpus: all', source)
        overlay = (ROOT / "deploy/hpc/gpu-overlay.yaml").read_text(encoding="utf-8")
        self.assertIn("specialist-worker:", overlay)
        self.assertIn("voice-worker:", overlay)

if __name__ == "__main__":
    unittest.main(verbosity=2)
