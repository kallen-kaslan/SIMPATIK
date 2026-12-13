[CmdletBinding()]
param(
  [ValidateSet('Text','Json')][string]$OutputFormat = 'Text',
  [string]$OutputPath
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

$os = Get-CimInstance Win32_OperatingSystem
$computer = Get-CimInstance Win32_ComputerSystem
$disk = Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | ForEach-Object {
  [pscustomobject]@{ Drive = $_.DeviceID; FreeGB = [math]::Round($_.FreeSpace / 1GB, 1); SizeGB = [math]::Round($_.Size / 1GB, 1) }
}
$admin = [Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()
$adminStatus = if ($admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { 'YES' } else { 'NO' }
$checks = @(
  Write-Hasil 'Windows' 'INFO' "$($os.Caption) build $($os.BuildNumber)"
  Write-Hasil 'Arsitektur' 'INFO' "$($computer.SystemType)"
  Write-Hasil 'CPU' 'INFO' "$($computer.NumberOfLogicalProcessors) logical CPU"
  Write-Hasil 'RAM' 'INFO' "$([math]::Round($computer.TotalPhysicalMemory / 1GB, 1)) GB"
  Write-Hasil 'PowerShell' 'INFO' $PSVersionTable.PSVersion.ToString()
  Write-Hasil 'Node.js' ($(if (Get-Command node -ErrorAction SilentlyContinue) { 'FOUND' } else { 'MISSING' })) ''
  Write-Hasil 'npm' ($(if (Get-Command npm -ErrorAction SilentlyContinue) { 'FOUND' } else { 'MISSING' })) ''
  Write-Hasil 'Git' ($(if (Get-Command git -ErrorAction SilentlyContinue) { 'FOUND' } else { 'MISSING' })) ''
  Write-Hasil 'psql' ($(if (Get-Command psql -ErrorAction SilentlyContinue) { 'FOUND' } else { 'UNVERIFIED' })) ''
  Write-Hasil 'WinSW' ($(if (Get-Command winsw -ErrorAction SilentlyContinue) { 'FOUND' } else { 'UNVERIFIED' })) ''
  Write-Hasil 'Administrator' $adminStatus 'Informasi saja; preflight tidak meminta elevasi.'
  Write-Hasil 'Firewall' 'UNVERIFIED' 'Tidak membaca atau mengubah rule tanpa scope deployment disetujui.'
  Write-Hasil 'IIS' 'UNVERIFIED' 'Tidak membaca atau mengubah site tanpa scope deployment disetujui.'
  Write-Hasil 'NetworkScan' 'SKIPPED' 'Toolkit tidak melakukan network scan.'
)
$result = [pscustomobject]@{
  Tool = 'SIMPATIK deployment preflight'
  Status = 'UNVERIFIED'
  ReadOnly = $true
  Computer = $env:COMPUTERNAME
  Checks = $checks
  Disks = @($disk)
  Catatan = 'Windows 10, service, IIS, firewall, TLS, dan PostgreSQL production tetap perlu assessment host representatif.'
}
if ($OutputFormat -eq 'Json') { $rendered = $result | ConvertTo-Json -Depth 8 } else { $rendered = (($checks | ForEach-Object { '{0}: {1} - {2}' -f $_.Nama, $_.Status, $_.Detail }) -join [Environment]::NewLine) }
if ($OutputPath) { Set-Content -LiteralPath $OutputPath -Value $rendered -Encoding UTF8 } else { $rendered }
exit $DeploymentExit.Peringatan
