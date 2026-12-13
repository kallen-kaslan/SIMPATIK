[CmdletBinding()]
param(
  [string]$DatabaseUrl = '',
  [string]$ConfigPath = '',
  [string]$BackupRoot = 'D:\Data\SIMPATIK\backups',
  [string]$PgDumpPath = '',
  [switch]$Apply,
  [switch]$ConfirmApproval
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

function Get-QaTarget {
  param([string]$Value)
  if ([string]::IsNullOrWhiteSpace($Value)) { throw 'DatabaseUrl wajib untuk backup apply.' }
  try { $url = [Uri]$Value } catch { throw 'DATABASE_URL tidak valid.' }
  if ($url.Scheme -notin @('postgresql','postgres') -or $url.Host -ne '127.0.0.1' -or $url.Port -ne 55432 -or [string]::IsNullOrWhiteSpace($url.AbsolutePath.Trim('/'))) {
    throw 'Backup hanya menerima PostgreSQL QA 127.0.0.1:55432; port 5432 dan database operasional ditolak.'
  }
  return $url
}

try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output "DRY_RUN: backup hanya untuk target QA 127.0.0.1:55432; pg_dump tidak dijalankan."; exit $script:DeploymentExit.Peringatan }

try {
  if (-not $DatabaseUrl -and $ConfigPath) {
    if (-not (Test-Path -LiteralPath $ConfigPath -PathType Leaf)) { throw 'ConfigPath tidak ditemukan.' }
    $line = Get-Content -LiteralPath $ConfigPath | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
    if ($line) { $DatabaseUrl = $line.Substring('DATABASE_URL='.Length).Trim().Trim('"') }
  }
  $url = Get-QaTarget $DatabaseUrl
  $root = [IO.Path]::GetFullPath($BackupRoot)
  $repo = [IO.Path]::GetFullPath((Resolve-RepoRoot))
  if ($root.StartsWith($repo, [StringComparison]::OrdinalIgnoreCase)) { throw 'BackupRoot harus berada di luar repository.' }
  New-Item -ItemType Directory -Force -Path $root | Out-Null
  $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $dump = Join-Path $root ("simpatik-qa-$stamp.dump")
  $metadata = Join-Path $root ("simpatik-qa-$stamp.json")
  $pgDump = if ($PgDumpPath) { Get-Item -LiteralPath $PgDumpPath -ErrorAction SilentlyContinue } else { Get-Command pg_dump -ErrorAction SilentlyContinue }
  if (-not $pgDump) { throw 'pg_dump tidak ditemukan; backup belum dijalankan.' }
  $oldPassword = $env:PGPASSWORD
  try {
    if ($url.UserInfo.Contains(':')) { $env:PGPASSWORD = [Uri]::UnescapeDataString($url.UserInfo.Split(':',2)[1]) }
    $pgDumpExecutable = if ($pgDump.PSObject.Properties.Name -contains 'Source') { $pgDump.Source } else { $pgDump.FullName }
    & $pgDumpExecutable '--format=custom' '--no-owner' '--file' $dump '--host' $url.Host '--port' $url.Port '--username' ([Uri]::UnescapeDataString($url.UserInfo.Split(':',2)[0])) $url.AbsolutePath.Trim('/')
    if ($LASTEXITCODE -ne 0) { throw 'pg_dump gagal.' }
  } finally { $env:PGPASSWORD = $oldPassword }
  $hash = (Get-FileHash -LiteralPath $dump -Algorithm SHA256).Hash
  [pscustomobject]@{ Kind='simpatik-qa-backup-v1'; Database=$url.AbsolutePath.Trim('/'); Host=$url.Host; Port=[int]$url.Port; CreatedAt=(Get-Date).ToUniversalTime().ToString('o'); File=[IO.Path]::GetFileName($dump); Sha256=$hash; ReadOnlyVerification=$true } | ConvertTo-Json | Set-Content -LiteralPath $metadata -Encoding UTF8
  Write-Output "BACKUP_READY: $([IO.Path]::GetFileName($dump)); metadata dan SHA-256 tersedia."
  exit $script:DeploymentExit.Sukses
} catch { [Console]::Error.WriteLine(("BACKUP_FAILED: {0}" -f $_.Exception.Message)); exit $script:DeploymentExit.Gagal }
