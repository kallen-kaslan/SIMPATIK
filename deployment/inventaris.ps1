[CmdletBinding()]
param(
  [string]$ReleaseRoot = 'D:\Apps\SIMPATIK',
  [string]$DataRoot = 'D:\Data\SIMPATIK',
  [string]$OutputPath = '',
  [string]$DatabaseUrl = ''
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

$roots = Get-DeploymentRoots -ReleaseRoot $ReleaseRoot -DataRoot $DataRoot
function Get-FolderInventory([string]$Path) {
  if (-not (Test-Path -LiteralPath $Path)) { return [pscustomobject]@{ Path=$Path; Exists=$false; Files=0; SizeMB=0 } }
  $files = @(Get-ChildItem -LiteralPath $Path -File -Recurse -ErrorAction SilentlyContinue)
  [pscustomobject]@{ Path=$Path; Exists=$true; Files=$files.Count; SizeMB=[math]::Round((($files | Measure-Object Length -Sum).Sum / 1MB), 2) }
}
$target = if ($DatabaseUrl) {
  try { $url = [Uri]$DatabaseUrl; "{0}://{1}:{2}/{3}" -f $url.Scheme, $url.Host, $url.Port, $url.AbsolutePath.Trim('/') } catch { 'INVALID_REDACTED_TARGET' }
} else { 'NOT_CONFIGURED' }
$result = [pscustomobject]@{
  Tool='SIMPATIK inventory'; ReadOnly=$true; GeneratedAt=(Get-Date).ToUniversalTime().ToString('o');
  DatabaseOperational='NOT_ACCESSED'; DatabaseRestore='NOT_ACCESSED'; DatabaseTarget=$target;
  ActiveRelease=(Get-FolderInventory $roots.ReleaseRoot); OldReleases=(Get-FolderInventory $roots.ReleaseRoot);
  Backups=(Get-FolderInventory $roots.BackupRoot); Logs=(Get-FolderInventory $roots.LogRoot); Config=(Get-FolderInventory $roots.ConfigRoot);
  ObsoleteCleanup='PLAN_ONLY_REQUIRES_OPERATOR_APPROVAL'; Disk=(Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | ForEach-Object { [pscustomobject]@{ Drive=$_.DeviceID; FreeGB=[math]::Round($_.FreeSpace/1GB,1); SizeGB=[math]::Round($_.Size/1GB,1) } })
}
$text = $result | ConvertTo-Json -Depth 8
if ($OutputPath) { Set-Content -LiteralPath $OutputPath -Value $text -Encoding UTF8 } else { $text }
exit $script:DeploymentExit.Peringatan
