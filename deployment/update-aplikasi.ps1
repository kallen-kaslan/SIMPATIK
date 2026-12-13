[CmdletBinding()]
param([string]$Version = 'candidate', [switch]$Apply, [switch]$ConfirmApproval)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output "DRY_RUN: update side-by-side version $Version; checkpoint dan readiness gate belum dijalankan."; exit $script:DeploymentExit.Peringatan }
Write-Output 'APPROVAL_RECEIVED: update tidak mengubah release atau service pada simulasi lokal.'; exit $script:DeploymentExit.Ditolak
