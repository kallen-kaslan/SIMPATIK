[CmdletBinding()]
param([switch]$DatabaseRollback, [string]$Version = 'previous', [switch]$Apply, [switch]$ConfirmApproval)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
if ($DatabaseRollback) { [Console]::Error.WriteLine('Database rollback ditolak; gunakan prosedur DBA terpisah.'); exit $script:DeploymentExit.Ditolak }
try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output "DRY_RUN: rollback aplikasi ke $Version; data, config, logs, dan backup dipertahankan."; exit $script:DeploymentExit.Peringatan }
Write-Output 'APPROVAL_RECEIVED: rollback aplikasi belum dilakukan pada simulasi lokal.'; exit $script:DeploymentExit.Ditolak
