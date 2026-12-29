import importlib.util
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
TEMP = tempfile.TemporaryDirectory(prefix="hpc-contract-")
os.environ.update({
    "LTX_WORKER_TOKEN": "test-ltx-token",
    "LTX_DATA_DIR": str(Path(TEMP.name) / "ltx"),
    "SUPABASE_URL": "https://example.supabase.co",
    "SUPABASE_PUBLISHABLE_KEY": "test-publishable-key",
    "FRAMEPACK_WORKER_TOKEN": "test-framepack-token",
    "FRAMEPACK_DATA_DIR": str(Path(TEMP.name) / "framepack"),
    "FRAMEPACK_MAX_SECONDS": "10",
})

def load_module(name: str, path: Path):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
    return module

ltx = load_module("hpc_ltx_worker", ROOT / "ltx-worker" / "app.py")
framepack = load_module("hpc_framepack_worker", ROOT / "framepack-worker" / "app.py")

def fake_torch(available: bool):
    return SimpleNamespace(cuda=SimpleNamespace(
        is_available=lambda: available,
        get_device_name=lambda index: "CI mocked CUDA device",
    ))

class Background:
    def add_task(self, *args, **kwargs):
        raise AssertionError("Invalid requests must be rejected before queueing")

class HPCWorkerContracts(unittest.TestCase):
    def test_ltx_dimensions_are_deterministic(self):
        self.assertEqual(ltx.dimensions("9:16", "480p"), (448, 768))
        self.assertEqual(ltx.dimensions("16:9", "720p"), (1280, 704))

    def test_ltx_health_fails_closed_without_cuda(self):
        with patch.dict(sys.modules, {"torch": fake_torch(False)}):
            result = ltx.health("Bearer test-ltx-token")
        self.assertFalse(result["ok"])
        self.assertFalse(result["gpu_available"])

    def test_framepack_health_fails_closed_without_cuda(self):
        with patch.dict(sys.modules, {"torch": fake_torch(False)}):
            with self.assertRaises(framepack.HTTPException) as error:
                framepack.health("Bearer test-framepack-token")
        self.assertEqual(error.exception.status_code, 503)

    def test_ltx_health_reports_mock_cuda_only_as_contract(self):
        with patch.dict(sys.modules, {"torch": fake_torch(True)}):
            result = ltx.health("Bearer test-ltx-token")
        self.assertTrue(result["ok"])
        self.assertEqual(result["gpu_name"], "CI mocked CUDA device")

    def test_framepack_health_reports_mock_cuda_only_as_contract(self):
        with patch.dict(sys.modules, {"torch": fake_torch(True)}):
            result = framepack.health("Bearer test-framepack-token")
        self.assertTrue(result["ok"])
        self.assertEqual(result["gpu_name"], "CI mocked CUDA device")

    def test_ltx_rejects_owner_path_escape_before_queueing(self):
        owner = "12345678-1234-1234-1234-123456789012"
        request = ltx.GenerateRequest(
            job_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
            owner_id=owner, prompt="test video", output_path="../outside/file.mp4",
            upload_token="test-upload-token-long",
        )
        with self.assertRaises(ltx.HTTPException) as error:
            ltx.generate(request, Background(), "Bearer test-ltx-token")
        self.assertEqual(error.exception.status_code, 400)

    def test_framepack_rejects_owner_path_escape_before_queueing(self):
        owner = "12345678-1234-1234-1234-123456789012"
        request = framepack.GenerateRequest(
            job_id="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
            owner_id=owner, prompt="test video", image_base64="A" * 32,
            output_path="../outside/file.mp4", upload_token="test-upload-token-long",
        )
        with self.assertRaises(framepack.HTTPException) as error:
            framepack.generate(request, Background(), "Bearer test-framepack-token")
        self.assertEqual(error.exception.status_code, 400)

    def test_framepack_rejects_duration_above_configured_limit(self):
        owner = "12345678-1234-1234-1234-123456789012"
        request = framepack.GenerateRequest(
            job_id="bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
            owner_id=owner, prompt="test video", image_base64="A" * 32,
            duration=11, output_path=owner + "/generated-videos/test.mp4",
            upload_token="test-upload-token-long",
        )
        with self.assertRaises(framepack.HTTPException) as error:
            framepack.generate(request, Background(), "Bearer test-framepack-token")
        self.assertEqual(error.exception.status_code, 400)

if __name__ == "__main__":
    unittest.main(verbosity=2)
