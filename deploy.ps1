<#
  deploy.ps1 - Build image, masukkan ke Minikube, lalu deploy StyleSync ke Kubernetes.

  Cara pakai (dari folder stylesync_so):
    powershell -ExecutionPolicy Bypass -File .\deploy.ps1
    powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -SkipMl      # lewati image ml-service (besar dan lama)
    powershell -ExecutionPolicy Bypass -File .\deploy.ps1 -SkipBuild   # tanpa build, hanya apply YAML
#>

param(
    [switch]$SkipMl,
    [switch]$SkipBuild,
    [string]$Namespace = "stylesync"
)

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Run {
    param([string]$Desc, [scriptblock]$Cmd)
    Write-Host ""
    Write-Host "==> $Desc" -ForegroundColor Cyan
    & $Cmd
    if ($LASTEXITCODE -ne 0) { throw "Gagal: $Desc" }
}

# 1. Pastikan Docker dan Minikube siap
docker info *> $null
if ($LASTEXITCODE -ne 0) { throw "Docker belum menyala. Buka Docker Desktop dulu." }

minikube status *> $null
if ($LASTEXITCODE -ne 0) {
    Run "Menyalakan Minikube" { minikube start --driver=docker --cpus=4 --memory=6144 }
}

# 2. Build dan load image
$images = @(
    @{ Name = "stylesync-backend:latest";  Context = "./backend";    Deploy = "backend" },
    @{ Name = "stylesync-frontend:latest"; Context = ".";            Deploy = "frontend" },
    @{ Name = "stylesync-ml:latest";       Context = "./ml-service"; Deploy = "ml-service" }
)

$rebuilt = @()
foreach ($img in $images) {
    if ($SkipMl -and $img.Deploy -eq "ml-service") { continue }
    if (-not $SkipBuild) {
        Run "Build $($img.Name)" { docker build -t $img.Name $img.Context }
        Run "Load $($img.Name) ke Minikube (bisa lama untuk ml-service)" { minikube image load $img.Name }
        $rebuilt += $img.Deploy
    }
}

# 3. Terapkan manifest Kubernetes
Run "Membuat namespace" { kubectl apply -f kubernetes/namespace.yaml }
Run "Menerapkan semua manifest" { kubectl apply -f kubernetes/ }

# 4. Restart deployment yang image-nya baru dibuild (tag sama, jadi harus dipaksa)
foreach ($d in $rebuilt) {
    Run "Restart deployment $d" { kubectl rollout restart deployment/$d -n $Namespace }
}

# 5. Tunggu sampai siap
foreach ($d in @("mysql", "backend", "frontend")) {
    Run "Menunggu $d siap" { kubectl rollout status deployment/$d -n $Namespace --timeout=300s }
}
if (-not $SkipMl) {
    Run "Menunggu ml-service siap (memuat CLIP, bisa beberapa menit)" {
        kubectl rollout status deployment/ml-service -n $Namespace --timeout=1800s
    }
}

# 6. Ringkasan
Write-Host ""
Write-Host "==> Status akhir" -ForegroundColor Green
kubectl get pods -n $Namespace
kubectl get hpa -n $Namespace

Write-Host ""
Write-Host "Selesai. Buka aplikasi dengan:" -ForegroundColor Green
Write-Host "  minikube service frontend -n $Namespace"
Write-Host "Kalau tabel database belum ada (pertama kali):"
Write-Host "  kubectl exec -n $Namespace deploy/backend -- python -c ""from app.database import Base, engine; from app import models; Base.metadata.create_all(bind=engine)"""
