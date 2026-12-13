[CmdletBinding()]
param(
  [ValidateSet('menu','health','update','rollback','lifecycle','backup','restore','diagnose','inventory','docs','exit')][string]$Action = 'menu',
  [ValidateSet('dry-run','prepare','apply')][string]$Mode = 'dry-run',
  [string]$Version = 'v1.0.2',
  [string]$PreviousVersion = 'previous',
  [string]$ReleaseRoot = 'D:\Apps\SIMPATIK',
  [string]$DataRoot = 'D:\Data\SIMPATIK',
  [string]$ConfigPath = '',
  [string]$DatabaseUrl = '',
  [string]$BackupPath = '',
  [string]$TargetDatabaseUrl = '',
  [ValidateSet('status','start','stop','restart')][string]$Lifecycle = 'status',
  [ValidateRange(1,65535)][int]$Port = 3000,
  [switch]$ConfirmApproval
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

function Test-ApprovedMutation {
  if ($Mode -ne 'apply') { return $false }
  if (-not $ConfirmApproval) { throw 'Mutasi memerlukan konfirmasi: gunakan -Mode apply -ConfirmApproval.' }
  return $true
}

function Invoke-ToolkitScript {
  param([Parameter(Mandatory)][string]$Name, [string[]]$Arguments = @())
  $path = Join-Path $PSScriptRoot $Name
  & powershell.exe -NoProfile -File $path @Arguments | Out-Host
  return [int]$LASTEXITCODE
}

function Show-Menu {
  Write-Output '' | Out-Host
  Write-Output 'SIMPATIK Maintenance Center' | Out-Host
  Write-Output '1. Periksa kesehatan sistem' | Out-Host
  Write-Output '2. Update aplikasi' | Out-Host
  Write-Output '3. Rollback aplikasi' | Out-Host
  Write-Output '4. Start, Stop, Restart' | Out-Host
  Write-Output '5. Backup database' | Out-Host
  Write-Output '6. Uji restore backup' | Out-Host
  Write-Output '7. Log dan diagnosis' | Out-Host
  Write-Output '8. Inventaris sistem' | Out-Host
  Write-Output '9. Dokumentasi' | Out-Host
  Write-Output '0. Keluar' | Out-Host
  $choice = Read-Host 'Pilih [0-9]'
  $map = @{ '1'='health'; '2'='update'; '3'='rollback'; '4'='lifecycle'; '5'='backup'; '6'='restore'; '7'='diagnose'; '8'='inventory'; '9'='docs'; '0'='exit' }
  if (-not $map.ContainsKey($choice)) { Write-Output 'Pilihan tidak dikenal.'; return 'menu' }
  return $map[$choice]
}

function Invoke-Health {
  $server = Invoke-ToolkitScript -Name 'periksa-server.ps1'
  if ($server -notin @(0,10)) { return $server }
  if ($ConfigPath) { return (Invoke-ToolkitScript -Name 'periksa-database.ps1' -Arguments @('-DatabaseUrl', $DatabaseUrl, '-QaOnly')) }
  Write-Output 'STATUS: preflight host selesai; URL aplikasi belum diberikan.' | Out-Host
  return 10
}

function Invoke-Update {
  if ($Mode -eq 'dry-run') { return (Invoke-ToolkitScript -Name 'update-aplikasi.ps1' -Arguments @('-Version', $Version)) }
  if ($Mode -eq 'prepare') {
    Write-Output "PREPARE: release $Version; validasi config eksternal dan checksum diperlukan sebelum apply." | Out-Host
    return 10
  }
  Write-Output 'APPLY: update aplikasi produksi belum diaktifkan oleh toolkit lokal.'
  return 40
}

function Invoke-Rollback {
  if ($Mode -eq 'dry-run') { return (Invoke-ToolkitScript -Name 'rollback-aplikasi.ps1' -Arguments @('-Version', $PreviousVersion)) }
  if ($Mode -eq 'prepare') {
    Write-Output "PREPARE: rollback aplikasi ke $PreviousVersion; database tidak disentuh." | Out-Host
    return 10
  }
  Write-Output 'APPLY: rollback aplikasi produksi belum diaktifkan oleh toolkit lokal; database rollback selalu ditolak.'
  return 40
}

function Invoke-Lifecycle {
  if ($Mode -ne 'apply') {
    Write-Output "DRY_RUN: lifecycle lokal port $Port; proses eksternal tidak disentuh." | Out-Host
    return 10
  }
  if (-not $ConfirmApproval) { throw 'Lifecycle apply memerlukan -ConfirmApproval.' }
  $node = (Get-Command node -ErrorAction Stop).Source
  $scriptPath = Join-Path (Resolve-RepoRoot) 'scripts\maintenance-lifecycle.mjs'
  & $node $scriptPath $Port $Lifecycle
  return [int]$LASTEXITCODE
}

function Invoke-Backup {
  $scriptArguments = @('-BackupRoot', (Join-Path $DataRoot 'backups'))
  if ($DatabaseUrl) { $scriptArguments += @('-DatabaseUrl', $DatabaseUrl) }
  if ($ConfigPath) { $scriptArguments += @('-ConfigPath', $ConfigPath) }
  if ($Mode -eq 'apply') { $scriptArguments += @('-Apply', '-ConfirmApproval') }
  return (Invoke-ToolkitScript -Name 'backup-database.ps1' -Arguments $scriptArguments)
}

function Invoke-Restore {
  $scriptArguments = @()
  if ($BackupPath) { $scriptArguments += @('-BackupPath', $BackupPath) }
  if ($TargetDatabaseUrl) { $scriptArguments += @('-TargetDatabaseUrl', $TargetDatabaseUrl) }
  if ($ConfigPath) { $scriptArguments += @('-ConfigPath', $ConfigPath) }
  if ($Mode -eq 'apply') { $scriptArguments += @('-Apply', '-ConfirmApproval') }
  return (Invoke-ToolkitScript -Name 'uji-restore-backup.ps1' -Arguments $scriptArguments)
}

function Invoke-Action([string]$Selected) {
  switch ($Selected) {
    'health' { return (Invoke-Health) }
    'update' { return (Invoke-Update) }
    'rollback' { return (Invoke-Rollback) }
    'lifecycle' { return (Invoke-Lifecycle) }
    'backup' { return (Invoke-Backup) }
    'restore' { return (Invoke-Restore) }
    'diagnose' { $scriptArguments = @('-QaOnly'); if ($ConfigPath) { $scriptArguments += @('-ConfigPath', $ConfigPath) }; return (Invoke-ToolkitScript -Name 'diagnose.ps1' -Arguments $scriptArguments) }
    'inventory' { return (Invoke-ToolkitScript -Name 'inventaris.ps1' -Arguments @('-ReleaseRoot', $ReleaseRoot, '-DataRoot', $DataRoot)) }
    'docs' { Write-Output 'Dokumentasi: BACA-DULU.md, deployment/README.md, DEPLOYMENT.md, docs/deployment/.' | Out-Host; return 0 }
    'exit' { return 0 }
    default { return 20 }
  }
}

try {
  if ($Action -eq 'menu') { $Action = Show-Menu }
  if ($Action -eq 'menu') { exit 20 }
  if ($Action -eq 'exit') { exit 0 }
  if ($Mode -eq 'apply' -and $Action -in @('update','rollback','backup','restore','lifecycle')) { [void](Test-ApprovedMutation) }
  exit (Invoke-Action $Action)
} catch {
  [Console]::Error.WriteLine(("GAGAL: {0}" -f $_.Exception.Message))
  exit $script:DeploymentExit.Gagal
}
