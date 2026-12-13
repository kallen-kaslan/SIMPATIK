Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$script:DeploymentExit = @{
  Sukses = 0
  Peringatan = 10
  Konfigurasi = 20
  TidakSiap = 30
  Ditolak = 40
  Gagal = 50
}

function Write-Hasil {
  param(
    [Parameter(Mandatory)][string]$Nama,
    [Parameter(Mandatory)][string]$Status,
    [string]$Detail = ''
  )
  $safe = $Detail -replace '(?i)(password|secret|token|DATABASE_URL|PGPASSWORD|ADMIN_PASSWORD_HASH)\s*[=:]\s*[^\s,;]+', '$1=[REDACTED]'
  [pscustomobject]@{ Nama = $Nama; Status = $Status; Detail = $safe }
}

function Resolve-RepoRoot {
  param([string]$Start = $PSScriptRoot)
  $current = [IO.DirectoryInfo]$Start
  while ($current) {
    if (Test-Path (Join-Path $current.FullName 'package.json')) { return $current.FullName }
    $current = $current.Parent
  }
  throw 'Root repository tidak ditemukan.'
}

function Get-DeploymentRoots {
  param(
    [Parameter(Mandatory)][string]$ReleaseRoot,
    [Parameter(Mandatory)][string]$DataRoot
  )
  [pscustomobject]@{
    ReleaseRoot = Join-Path $ReleaseRoot 'releases'
    ConfigRoot = Join-Path $DataRoot 'config'
    LogRoot = Join-Path $DataRoot 'logs'
    BackupRoot = Join-Path $DataRoot 'backups'
  }
}

function Require-ApplyApproval {
  param([switch]$Apply, [switch]$Confirm)
  if (-not $Apply) { return $false }
  if (-not $Confirm) { throw 'Operasi mutasi memerlukan -ConfirmApproval.' }
  return $true
}

function Invoke-DeploymentRuntime {
  param(
    [Parameter(Mandatory)][ValidateSet('check','migrate','build','start')][string]$Action,
    [Parameter(Mandatory)][string]$ConfigPath,
    [Parameter(Mandatory)][string]$ExpectedTarget,
    [switch]$Confirmed
  )
  $root = Resolve-RepoRoot
  Push-Location $root
  try {
    $arguments = @('--import', 'tsx', (Join-Path $root 'scripts\deployment-runtime.ts'), $Action, $ConfigPath, $ExpectedTarget)
    if ($Confirmed) { $arguments += '--confirm-approval' }
    & node @arguments | Out-Host
    return [int]$LASTEXITCODE
  } finally { Pop-Location }
}

function Write-JsonResult {
  param([Parameter(Mandatory)][object]$Value, [string]$Path)
  $json = $Value | ConvertTo-Json -Depth 6
  if ($Path) { Set-Content -LiteralPath $Path -Value $json -Encoding UTF8 }
  else { $json }
}
