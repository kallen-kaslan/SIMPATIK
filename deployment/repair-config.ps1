[CmdletBinding()]
param([string]$ConfigPath = '', [switch]$Apply, [switch]$ConfirmApproval)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output "DRY_RUN: repair configuration; existing secrets and database target dipertahankan."; exit $script:DeploymentExit.Peringatan }
Write-Output 'APPROVAL_RECEIVED: repair belum dilakukan pada simulasi lokal.'; exit $script:DeploymentExit.Ditolak
