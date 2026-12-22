"""
loadtest.py - Load test untuk StyleSync (endpoint /recommendations/generate).

Contoh:
  python loadtest.py --username dan --password RAHASIA --users 4 --duration 120

Hanya memakai library bawaan Python.
"""
import argparse
import json
import statistics
import threading
import time
import urllib.error
import urllib.request


def post(url, body=None, headers=None, timeout=180):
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


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--base", default="http://127.0.0.1:8000")
    p.add_argument("--username", required=True)
    p.add_argument("--password", required=True)
    p.add_argument("--users", type=int, default=4, help="jumlah pengguna paralel")
    p.add_argument("--duration", type=int, default=120, help="lama tes (detik)")
    p.add_argument("--top-k", type=int, default=5)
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

    # Uji satu request dulu agar kesalahan data langsung terlihat
    status, body = post(url, None, headers)
    if status != 200:
        raise SystemExit(
            f"Request uji gagal (status {status}): {body[:300]!r}\n"
            "Pastikan wardrobe akun ini berisi atasan, bawahan, dan sepatu."
        )
    print("Request uji OK. Memulai load test...")

    results = []  # (status, latency)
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

    while any(t.is_alive() for t in threads):
        time.sleep(10)
        with lock:
            done = len(results)
        print(f"[{int(time.time() - start):>4}s] request selesai: {done}")

    elapsed = time.time() - start
    ok = [lat for code, lat in results if code == 200]
    err = len(results) - len(ok)
    print("\n===== HASIL =====")
    print(f"Pengguna paralel : {args.users}")
    print(f"Durasi           : {elapsed:.0f} detik")
    print(f"Total request    : {len(results)}  (sukses {len(ok)}, gagal {err})")
    if ok:
        ok.sort()
        p95 = ok[max(0, int(len(ok) * 0.95) - 1)]
        print(f"Throughput       : {len(ok) / elapsed:.2f} request/detik")
        print(f"Latensi rata-rata: {statistics.mean(ok):.2f} detik")
        print(f"Latensi p95      : {p95:.2f} detik")


if __name__ == "__main__":
    main()
