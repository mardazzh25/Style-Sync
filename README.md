# StyleSync

StyleSync adalah aplikasi web yang merekomendasikan kombinasi outfit dari pakaian yang sudah dimiliki pengguna. Pengguna mengunggah foto pakaiannya, lalu model AI menyusun kombinasi, memberi skor kecocokan, dan menampilkan lima rekomendasi teratas.


## Fitur

- Registrasi dan login dengan token JWT
- Lemari pakaian digital (atasan, bawahan, sepatu, outerwear)
- Preferensi gaya (opsional)
- Rekomendasi outfit beserta persentase kecocokan
- Simpan outfit favorit dan beri rating

## Arsitektur

```mermaid
flowchart LR
    U[Pengguna] --> F[Frontend<br>React + Nginx]
    F --> B[Backend<br>FastAPI :8000]
    B --> M[ML Service<br>CLIP + MLP :8001]
    B --> D[(MySQL)]
```

| Komponen | Teknologi |
|---|---|
| Frontend | React, Vite, Nginx |
| Backend | FastAPI, SQLAlchemy, PyMySQL |
| ML Service | PyTorch, CLIP ViT-B/32, MLP |
| Database | MySQL 8.4 |
| Container dan orkestrasi | Docker, Docker Compose, Kubernetes (Minikube) |
| MLOps dan monitoring | MLflow, Prometheus, Grafana |

## Model AI

CLIP ViT-B/32 (pretrained) mengubah foto pakaian menjadi embedding. MLP dengan pendekatan pairwise ranking kemudian menilai kecocokan kombinasi. MLP dilatih menggunakan dataset Polyvore (split disjoint).

| Metrik (data uji) | Nilai |
|---|---|
| Pairwise accuracy | 0,7503 |
| nDCG@5 | 0,5393 |
| Precision@5 | 0,1736 |
| Recall@5 | 0,8681 |

Setiap data uji memiliki 1 outfit asli di antara 10 kandidat, sehingga nilai maksimum Precision@5 adalah 0,2.

## Menjalankan Aplikasi

Prasyarat: Docker Desktop, Minikube, kubectl, dan PowerShell. Siapkan file `.env` berisi password dan kunci rahasia sebelum menjalankan aplikasi.

### Docker Compose

```bash
docker compose up -d --build
docker compose ps
docker compose down
```

### Kubernetes (Minikube)

```powershell
minikube start
minikube addons enable metrics-server
powershell -ExecutionPolicy Bypass -File .\deploy.ps1
minikube service frontend -n stylesync
```

## Kubernetes

- Deployment dan Service untuk tiap layanan
- ConfigMap dan Secret untuk konfigurasi
- PersistentVolumeClaim untuk data MySQL, foto unggahan, dan cache model CLIP
- Liveness, readiness, dan startup probe
- Horizontal Pod Autoscaler pada ML Service (1 sampai 3 pod, target CPU 60%)

## MLOps dan Monitoring

- MLflow mencatat parameter, metrik, file model, serta versi model dan dataset (`localhost:5000`)
- Prometheus dan Grafana memantau jumlah request, latensi p95/p99, dan error 5xx

## Eksperimen Resource

ML Service diuji dengan load test pada tiga konfigurasi CPU (request/limit): 250m/500m, 500m/1 core, dan 1/2 core. Metrik yang dicatat meliputi throughput, latensi, penggunaan CPU dan memori, CPU throttling, restart, dan OOM. Hasilnya tersedia di `experiments/results/hasil.csv`.

## Tim

Kelompok 7, kelas 2025C.

| Nama | NIM | Peran |
|---|---|---|
| Daniys Faizah Athaillah | 25032014036 | AI/Machine Learning, Kubernetes, MLOps |
| Nur Faizatul Lailiyah | 25032014049 | Resource Management, Kubernetes, MLOps |
| Marda Azzah Taqiyyah | 25032014074 | Docker, Kubernetes, MLOps |


# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
