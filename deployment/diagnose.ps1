[CmdletBinding()]
param([string]$ConfigPath = '', [switch]$QaOnly)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
if ($ConfigPath -and -not (Test-Path -LiteralPath $ConfigPath)) { [Console]::Error.WriteLine('CONFIG_NOT_FOUND: file konfigurasi tidak ditemukan.'); exit $script:DeploymentExit.Konfigurasi }
Write-Output 'DRY_RUN: diagnose read-only; tidak mengakses server atau database tanpa target eksplisit.'
if ($QaOnly) { Write-Output 'QA_ONLY: target harus loopback port 55432; port 5432 ditolak.' }
exit $script:DeploymentExit.Peringatan
