[CmdletBinding()]
param([string]$ServiceName = 'SIMPATIK', [switch]$Apply, [switch]$ConfirmApproval)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output "DRY_RUN: service $ServiceName disiapkan; tidak ada registration, replacement, atau perubahan service."; exit $script:DeploymentExit.Peringatan }
Write-Output 'APPROVAL_RECEIVED: service registration tidak dilakukan oleh toolkit lokal.'; exit $script:DeploymentExit.Ditolak
