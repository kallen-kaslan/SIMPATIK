[CmdletBinding()]
param()
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$checks = @(
  @{ Name = 'server-preflight'; Path = Join-Path $root 'deployment\periksa-server.ps1'; Args = @() },
  @{ Name = 'application-dry-run'; Path = Join-Path $root 'deployment\siapkan-aplikasi.ps1'; Args = @() },
  @{ Name = 'database-dry-run'; Path = Join-Path $root 'deployment\siapkan-database.ps1'; Args = @() },
  @{ Name = 'service-dry-run'; Path = Join-Path $root 'deployment\pasang-service.ps1'; Args = @() },
  @{ Name = 'backup-dry-run'; Path = Join-Path $root 'deployment\backup-database.ps1'; Args = @() },
  @{ Name = 'update-dry-run'; Path = Join-Path $root 'deployment\update-aplikasi.ps1'; Args = @() },
  @{ Name = 'rollback-dry-run'; Path = Join-Path $root 'deployment\rollback-aplikasi.ps1'; Args = @() }
)
foreach ($check in $checks) {
  $output = & powershell.exe -NoProfile -File $check.Path @($check.Args) 2>&1
  $code = $LASTEXITCODE
  Write-Output ("{0}: exit={1}" -f $check.Name, $code)
  if ($code -notin @(0, 10)) { throw "Simulasi gagal: $($check.Name)" }
}
Write-Output 'SIMULATION: PASS WITH LIMITATIONS; no DB, service, OS, firewall, IIS, or network mutation.'
