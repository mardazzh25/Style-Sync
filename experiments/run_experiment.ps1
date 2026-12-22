<#
  run_experiment.ps1 - Eksperimen resource ml-service dengan 3 konfigurasi.

  Untuk tiap konfigurasi: ubah requests/limits ml-service, tunggu siap, jalankan
  load test, lalu catat p95/p99, CPU, memori, CPU throttling, restart, dan OOM.
  Hasil disimpan di experiments\results\hasil.csv.

  Cara pakai (dari folder stylesync_so):
    powershell -ExecutionPolicy Bypass -File .\experiments\run_experiment.ps1 -Username USER -Password PASS

  Syarat: port 8000 di laptop kosong (matikan uvicorn manual), akun sudah punya
  atasan, bawahan, dan sepatu di wardrobe. Total waktu sekitar 15-20 menit.
#>

param(
    [Parameter(Mandatory = $true)][string]$Username,
    [Parameter(Mandatory = $true)][string]$Password,
    [int]$Users = 4,
    [int]$Duration = 120,
    [string]$Namespace = "stylesync"
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$outDir = Join-Path $PSScriptRoot "results"
New-Item -ItemType Directory -Force $outDir | Out-Null

# Konfigurasi yang dibandingkan. Terakhir "sedang" agar kembali ke nilai asli.
$configs = @(
    @{ Name = "kecil";  CpuReq = "250m"; CpuLim = "500m"; MemReq = "1Gi"; MemLim = "2Gi" },
    @{ Name = "besar";  CpuReq = "1";    CpuLim = "2";    MemReq = "1Gi"; MemLim = "2Gi" },
    @{ Name = "sedang"; CpuReq = "500m"; CpuLim = "1";    MemReq = "1Gi"; MemLim = "2Gi" }
)

function Get-Throttle {
    try {
        $txt = kubectl exec -n $Namespace deploy/ml-service -- sh -c "cat /sys/fs/cgroup/cpu.stat 2>/dev/null || cat /sys/fs/cgroup/cpu/cpu.stat"
        $map = @{}
        foreach ($line in $txt) {
            $p = "$line" -split '\s+'
            if ($p.Count -ge 2 -and $p[1] -match '^\d+$') { $map[$p[0]] = [double]$p[1] }
        }
        $periods = 0
        if ($map.ContainsKey('nr_throttled')) { $periods = $map['nr_throttled'] }
        $ms = 0
        if ($map.ContainsKey('throttled_usec')) { $ms = $map['throttled_usec'] / 1000 }
        elseif ($map.ContainsKey('throttled_time')) { $ms = $map['throttled_time'] / 1000000 }
        return @{ Periods = $periods; Ms = $ms }
    }
    catch {
        return @{ Periods = 0; Ms = 0 }
    }
}

$rows = @()
$pf = $null

try {
    Write-Host "==> Mematikan HPA sementara (agar jumlah pod tetap 1)" -ForegroundColor Cyan
    kubectl delete hpa ml-service-hpa -n $Namespace --ignore-not-found

    Write-Host "==> Membuka port-forward ke backend (port 8000)" -ForegroundColor Cyan
    $pf = Start-Process kubectl -ArgumentList "port-forward", "svc/backend", "8000:8000", "-n", $Namespace -PassThru -WindowStyle Hidden
    Start-Sleep -Seconds 5

    foreach ($c in $configs) {
        Write-Host ""
        Write-Host "================ Konfigurasi: $($c.Name) (CPU $($c.CpuReq)/$($c.CpuLim)) ================" -ForegroundColor Yellow

        $patch = '[{"op":"replace","path":"/spec/template/spec/containers/0/resources","value":{"requests":{"cpu":"' + $c.CpuReq + '","memory":"' + $c.MemReq + '"},"limits":{"cpu":"' + $c.CpuLim + '","memory":"' + $c.MemLim + '"}}}]'
        $tmp = Join-Path $env:TEMP "patch-ml.json"
        [System.IO.File]::WriteAllText($tmp, $patch, (New-Object System.Text.UTF8Encoding $false))

        kubectl patch deployment ml-service -n $Namespace --type=json --patch-file $tmp
        if ($LASTEXITCODE -ne 0) { throw "Gagal mengubah resources ml-service" }

        Write-Host "Menunggu ml-service siap (memuat CLIP)..."
        kubectl rollout status deployment/ml-service -n $Namespace --timeout=1800s
        if ($LASTEXITCODE -ne 0) { throw "ml-service tidak siap" }
        Start-Sleep -Seconds 20

        $before = Get-Throttle
        $jsonFile = Join-Path $outDir "$($c.Name).json"

        python (Join-Path $PSScriptRoot "loadtest.py") --username $Username --password $Password --users $Users --duration $Duration --namespace $Namespace --sample-top --json-out $jsonFile
        if ($LASTEXITCODE -ne 0) { throw "Load test gagal pada konfigurasi $($c.Name)" }

        $after = Get-Throttle
        $r = Get-Content $jsonFile -Raw | ConvertFrom-Json

        $restarts = kubectl get pod -n $Namespace -l app=ml-service -o jsonpath="{.items[0].status.containerStatuses[0].restartCount}"
        $oom = kubectl get pod -n $Namespace -l app=ml-service -o jsonpath="{.items[0].status.containerStatuses[0].lastState.terminated.reason}"

        $rows += [pscustomobject]@{
            konfigurasi     = $c.Name
            cpu_request     = $c.CpuReq
            cpu_limit       = $c.CpuLim
            mem_limit       = $c.MemLim
            users           = $r.users
            total_request   = $r.total
            gagal           = $r.errors
            rps             = $r.rps
            rata2_s         = $r.avg_s
            p95_s           = $r.p95_s
            p99_s           = $r.p99_s
            cpu_maks_m      = $r.max_cpu_m
            mem_maks_Mi     = $r.max_mem_mi
            throttled_kali  = [int]($after.Periods - $before.Periods)
            throttled_ms    = [int]($after.Ms - $before.Ms)
            restart         = $restarts
            oom             = $oom
        }
    }
}
finally {
    if ($pf) { Stop-Process -Id $pf.Id -ErrorAction SilentlyContinue }
    Write-Host ""
    Write-Host "==> Mengembalikan HPA dan resources asli" -ForegroundColor Cyan
    kubectl apply -f kubernetes/ml-service.yaml
    kubectl apply -f kubernetes/hpa.yaml
}

$csv = Join-Path $outDir "hasil.csv"
$rows | Export-Csv -Path $csv -NoTypeInformation -Encoding UTF8
Write-Host ""
Write-Host "===== RINGKASAN =====" -ForegroundColor Green
$rows | Format-Table -AutoSize
Write-Host "Disimpan di: $csv"
