[CmdletBinding()]
param(
  [string]$ConfigPath,
  [string]$ExpectedTarget,
  [switch]$Apply,
  [switch]$ConfirmApproval
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output 'DRY_RUN: database topology, PostGIS, backup, dan migration gate diperiksa; tidak ada koneksi atau perubahan.'; exit $script:DeploymentExit.Peringatan }
if ([string]::IsNullOrWhiteSpace($ConfigPath) -or [string]::IsNullOrWhiteSpace($ExpectedTarget)) { [Console]::Error.WriteLine('ConfigPath dan ExpectedTarget wajib saat apply.'); exit $script:DeploymentExit.Konfigurasi }
$exitCode = Invoke-DeploymentRuntime -Action migrate -ConfigPath $ConfigPath -ExpectedTarget $ExpectedTarget -Confirmed:$ConfirmApproval
exit $exitCode
