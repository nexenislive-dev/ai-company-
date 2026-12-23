import json, os, socket, subprocess, sys, tempfile, time, unittest
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parents[1]
SERVER = ROOT / "termux-bridge" / "server.py"

class BridgeIntegrationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        sock = socket.socket(); sock.bind(("127.0.0.1", 0)); cls.port = sock.getsockname()[1]; sock.close()
        cls.token = "test-token-" + ("x" * 48)
        env = {**os.environ, "HOME": cls.temp.name, "AICOMPANY_BRIDGE_TOKEN": cls.token, "AICOMPANY_BRIDGE_PORT": str(cls.port)}
        cls.proc = subprocess.Popen([sys.executable, str(SERVER)], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
        cls.base = f"http://127.0.0.1:{cls.port}"
        for _ in range(50):
            try:
                cls.call("GET", "/health")
                break
            except Exception:
                time.sleep(0.1)
        else:
            raise RuntimeError("Termux bridge did not start")

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate(); cls.proc.wait(timeout=5); cls.temp.cleanup()

    @classmethod
    def call(cls, method, path, body=None, token=None):
        data = json.dumps(body).encode() if body is not None else None
        headers = {"Authorization": "Bearer " + (token if token is not None else cls.token), "Content-Type": "application/json"}
        req = Request(cls.base + path, data=data, headers=headers, method=method)
        try:
            with urlopen(req, timeout=3) as response:
                return response.status, json.loads(response.read())
        except HTTPError as e:
            return e.code, json.loads(e.read())

    def test_health_requires_token(self):
        status, _ = self.call("GET", "/health", token="wrong")
        self.assertEqual(status, 401)
        status, body = self.call("GET", "/health")
        self.assertEqual(status, 200)
        self.assertTrue(body["ok"])

    def test_workspace_write_and_read(self):
        status, result = self.call("POST", "/files/write", {"path": "src/hello.txt", "content": "hello"})
        self.assertEqual(status, 200); self.assertTrue(result["ok"])
        target = Path(self.temp.name) / "ai-company-workspace" / "src" / "hello.txt"
        self.assertEqual(target.read_text(), "hello")
        status, result = self.call("POST", "/files/read", {"path": str(target)})
        self.assertEqual(status, 200); self.assertEqual(result["content"], "hello")

    def test_read_cannot_escape_approved_roots(self):
        outside = Path(self.temp.name) / "outside.txt"; outside.write_text("secret")
        status, _ = self.call("POST", "/files/read", {"path": str(outside)})
        self.assertEqual(status, 403)

    def test_only_allowlisted_commands_run(self):
        status, result = self.call("POST", "/commands/run", {"argv": ["python", "--version"]})
        self.assertEqual(status, 200); self.assertEqual(result["exit_code"], 0)
        status, _ = self.call("POST", "/commands/run", {"argv": ["rm", "-rf", "."]})
        self.assertEqual(status, 403)
        status, _ = self.call("POST", "/commands/run", {"argv": ["python", "-c", "print('unsafe')"]})
        self.assertEqual(status, 403)

if __name__ == "__main__":
    unittest.main()
