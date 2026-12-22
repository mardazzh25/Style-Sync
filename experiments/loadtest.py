"""
loadtest.py - Load test StyleSync (endpoint /recommendations/generate).

Contoh:
  python loadtest.py --username dan --password RAHASIA --users 4 --duration 120

Opsi tambahan:
  --sample-top   catat CPU dan memori pod ml-service lewat "kubectl top"
  --json-out F   simpan ringkasan hasil ke file JSON

Hanya memakai library bawaan Python.
"""
import argparse
import json
import math
import statistics
import subprocess
import threading
import time
import urllib.error
import urllib.request


def post(url, body=None, headers=None, timeout=300):
    data = json.dumps(body).encode("utf-8") if body is not None else b""
    req = urllib.request.Request(url, data=data, method="POST")
    req.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


def percentile(sorted_vals, q):
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, math.ceil(q * len(sorted_vals)) - 1))
    return sorted_vals[idx]


def parse_cpu(text):
    if text.endswith("m"):
        return float(text[:-1])
    return float(text) * 1000


def parse_mem(text):
    if text.endswith("Mi"):
        return float(text[:-2])
    if text.endswith("Gi"):
        return float(text[:-2]) * 1024
    if text.endswith("Ki"):
        return float(text[:-2]) / 1024
    return 0.0


def sample_top(namespace):
    """Kembalikan (cpu_m, mem_mi) tertinggi dari pod ml-service, atau None."""
    try:
        out = subprocess.run(
            ["kubectl", "top", "pod", "-n", namespace, "-l", "app=ml-service", "--no-headers"],
            capture_output=True, text=True, timeout=20,
        )
        if out.returncode != 0:
            return None
        cpus, mems = [], []
        for line in out.stdout.strip().splitlines():
            parts = line.split()
            if len(parts) >= 3:
                cpus.append(parse_cpu(parts[1]))
                mems.append(parse_mem(parts[2]))
        if cpus:
            return max(cpus), max(mems)
    except Exception:
        return None
    return None


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--base", default="http://127.0.0.1:8000")
    p.add_argument("--username", required=True)
    p.add_argument("--password", required=True)
    p.add_argument("--users", type=int, default=4, help="jumlah pengguna paralel")
    p.add_argument("--duration", type=int, default=120, help="lama tes (detik)")
    p.add_argument("--top-k", type=int, default=5)
    p.add_argument("--namespace", default="stylesync")
    p.add_argument("--sample-top", action="store_true")
    p.add_argument("--json-out", default="")
    args = p.parse_args()

    status, body = post(
        f"{args.base}/auth/login",
        {"username": args.username, "password": args.password},
    )
    if status != 200:
        raise SystemExit(f"Login gagal (status {status}): {body[:200]!r}")
    token = json.loads(body)["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    url = f"{args.base}/recommendations/generate?top_k={args.top_k}"

    status, body = post(url, None, headers)
    if status != 200:
        raise SystemExit(
            f"Request uji gagal (status {status}): {body[:300]!r}\n"
            "Pastikan wardrobe akun ini berisi atasan, bawahan, dan sepatu."
        )
    print("Request uji OK. Memulai load test...")

    results = []
    lock = threading.Lock()
    stop_at = time.time() + args.duration

    def worker():
        while time.time() < stop_at:
            t0 = time.time()
            try:
                code, _ = post(url, None, headers)
            except Exception:
                code = 0
            with lock:
                results.append((code, time.time() - t0))

    start = time.time()
    threads = [threading.Thread(target=worker, daemon=True) for _ in range(args.users)]
    for t in threads:
        t.start()

    max_cpu, max_mem = 0.0, 0.0
    while any(t.is_alive() for t in threads):
        time.sleep(5)
        if args.sample_top:
            s = sample_top(args.namespace)
            if s:
                max_cpu = max(max_cpu, s[0])
                max_mem = max(max_mem, s[1])
        with lock:
            done = len(results)
        print(f"[{int(time.time() - start):>4}s] request selesai: {done}"
              + (f"  | cpu maks {max_cpu:.0f}m, mem maks {max_mem:.0f}Mi" if args.sample_top else ""))

    elapsed = time.time() - start
    ok = sorted(lat for code, lat in results if code == 200)
    err = len(results) - len(ok)
    summary = {
        "users": args.users,
        "duration_s": round(elapsed),
        "total": len(results),
        "ok": len(ok),
        "errors": err,
        "rps": round(len(ok) / elapsed, 3) if elapsed else 0,
        "avg_s": round(statistics.mean(ok), 3) if ok else 0,
        "p50_s": round(percentile(ok, 0.50), 3),
        "p95_s": round(percentile(ok, 0.95), 3),
        "p99_s": round(percentile(ok, 0.99), 3),
        "max_s": round(ok[-1], 3) if ok else 0,
        "max_cpu_m": round(max_cpu),
        "max_mem_mi": round(max_mem),
    }
    print("\n===== HASIL =====")
    for k, v in summary.items():
        print(f"{k:<12}: {v}")
    if args.json_out:
        with open(args.json_out, "w", encoding="utf-8") as f:
            json.dump(summary, f, indent=2)


if __name__ == "__main__":
    main()
