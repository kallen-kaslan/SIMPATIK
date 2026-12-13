[CmdletBinding()]
param(
  [string]$DatabaseUrl,
  [switch]$QaOnly,
  [string]$OutputPath
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

if (-not $DatabaseUrl) {
  $result = [pscustomobject]@{ Status = 'CONFIGURATION_MISSING'; Detail = 'DATABASE_URL tidak diberikan. Tidak ada koneksi default.'; ReadOnly = $true }
} else {
  try { $url = [Uri]$DatabaseUrl } catch { throw 'DATABASE_URL tidak valid.' }
  if ($url.Scheme -notin @('postgresql','postgres')) { throw 'DATABASE_URL harus PostgreSQL.' }
  if ($QaOnly -and ($url.Host -ne '127.0.0.1' -or $url.Port -ne 55432 -or $url.AbsolutePath -ne '/simpatik_qa')) {
    throw 'Mode QA hanya menerima 127.0.0.1:55432/simpatik_qa.'
  }
  if ($url.Port -eq 5432) { throw 'Port 5432 ditolak toolkit deployment.' }
  $result = [pscustomobject]@{
    Status = 'TARGET_ACCEPTED_FOR_EXPLICIT_CHECK'
    Detail = "Target terverifikasi secara bentuk: $($url.Scheme)://$($url.Host):$($url.Port)$($url.AbsolutePath)"
    ReadOnly = $true
    Probe = 'Tidak dijalankan oleh modul ini; gunakan db:check setelah target disetujui.'
  }
}
$text = $result | ConvertTo-Json -Depth 5
if ($OutputPath) { Set-Content -LiteralPath $OutputPath -Value $text -Encoding UTF8 } else { $text }
if ($result.Status -eq 'CONFIGURATION_MISSING') { exit $DeploymentExit.Konfigurasi }
exit $DeploymentExit.Peringatan
