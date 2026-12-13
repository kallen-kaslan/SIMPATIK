[CmdletBinding()]
param(
  [string]$ReleaseRoot = 'D:\Apps\SIMPATIK',
  [string]$DataRoot = 'D:\Data\SIMPATIK',
  [string]$Version = 'candidate',
  [string]$ConfigPath,
  [string]$ExpectedTarget,
  [switch]$Apply,
  [switch]$ConfirmApproval
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
$roots = Get-DeploymentRoots -ReleaseRoot $ReleaseRoot -DataRoot $DataRoot
$target = Join-Path $roots.ReleaseRoot $Version
if (-not $approved) { Write-Output "DRY_RUN: release $target; config $($roots.ConfigRoot); logs $($roots.LogRoot)"; exit $script:DeploymentExit.Peringatan }
if ([string]::IsNullOrWhiteSpace($ConfigPath) -or [string]::IsNullOrWhiteSpace($ExpectedTarget)) { [Console]::Error.WriteLine('ConfigPath dan ExpectedTarget wajib saat apply.'); exit $script:DeploymentExit.Konfigurasi }
$exitCode = Invoke-DeploymentRuntime -Action build -ConfigPath $ConfigPath -ExpectedTarget $ExpectedTarget -Confirmed:$ConfirmApproval
exit $exitCode
