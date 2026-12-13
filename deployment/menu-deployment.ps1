[CmdletBinding()]
param([switch]$DryRun)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')
$modules = @(
  'periksa-server.ps1',
  'periksa-database.ps1',
  'periksa-status.ps1',
  'siapkan-aplikasi.ps1',
  'siapkan-database.ps1',
  'backup-database.ps1',
  'update-aplikasi.ps1',
  'rollback-aplikasi.ps1',
  'pasang-service.ps1'
)
Write-Output 'SIMPATIK deployment coordinator: read-only/dry-run only.'
foreach ($module in $modules) { Write-Output "MODULE: $module" }
Write-Output 'Tidak ada module mutasi yang dipanggil otomatis.'
exit $script:DeploymentExit.Peringatan
