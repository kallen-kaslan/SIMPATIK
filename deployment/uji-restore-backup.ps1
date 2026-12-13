[CmdletBinding()]
param(
  [string]$BackupPath = '',
  [string]$TargetDatabaseUrl = '',
  [string]$ConfigPath = '',
  [string]$PgRestorePath = '',
  [switch]$VerifyOnly,
  [switch]$Apply,
  [switch]$ConfirmApproval
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

function Get-QaTarget {
  param([string]$Value)
  try { $url = [Uri]$Value } catch { throw 'TargetDatabaseUrl tidak valid.' }
  if ($url.Scheme -notin @('postgresql','postgres') -or $url.Host -ne '127.0.0.1' -or $url.Port -ne 55432 -or [string]::IsNullOrWhiteSpace($url.AbsolutePath.Trim('/'))) {
    throw 'Restore hanya menerima database QA 127.0.0.1:55432; port 5432 dan database operasional ditolak.'
  }
  return $url
}

try { $approved = Require-ApplyApproval -Apply:$Apply -Confirm:$ConfirmApproval } catch { [Console]::Error.WriteLine($_.Exception.Message); exit $script:DeploymentExit.Ditolak }
if (-not $approved) { Write-Output 'DRY_RUN: restore rehearsal memerlukan target QA 127.0.0.1:55432; database tidak diubah.'; exit $script:DeploymentExit.Peringatan }
if ([string]::IsNullOrWhiteSpace($BackupPath) -or [string]::IsNullOrWhiteSpace($TargetDatabaseUrl)) { [Console]::Error.WriteLine('BackupPath dan TargetDatabaseUrl wajib saat apply.'); exit $script:DeploymentExit.Konfigurasi }

try {
  if (-not (Test-Path -LiteralPath $BackupPath -PathType Leaf)) { throw 'BackupPath tidak ditemukan.' }
  if (-not $TargetDatabaseUrl -and $ConfigPath) {
    if (-not (Test-Path -LiteralPath $ConfigPath -PathType Leaf)) { throw 'ConfigPath tidak ditemukan.' }
    $line = Get-Content -LiteralPath $ConfigPath | Where-Object { $_ -match '^DATABASE_URL=' } | Select-Object -First 1
    if ($line) { $TargetDatabaseUrl = $line.Substring('DATABASE_URL='.Length).Trim().Trim('"') }
  }
  $url = Get-QaTarget $TargetDatabaseUrl
  $pgRestore = if ($PgRestorePath) { Get-Item -LiteralPath $PgRestorePath -ErrorAction SilentlyContinue } else { Get-Command pg_restore -ErrorAction SilentlyContinue }
  if (-not $pgRestore) { throw 'pg_restore tidak ditemukan; restore belum dijalankan.' }
  $databaseName = $url.AbsolutePath.Trim('/')
  if (-not $VerifyOnly -and $databaseName -notmatch '^simpatik_qa_restore_[A-Za-z0-9_-]+$') { throw 'Restore target wajib database disposable bernama simpatik_qa_restore_<id>.' }
  $hash = (Get-FileHash -LiteralPath $BackupPath -Algorithm SHA256).Hash
  $restoreExecutable = if ($pgRestore.PSObject.Properties.Name -contains 'Source') { $pgRestore.Source } else { $pgRestore.FullName }
  if ($VerifyOnly) {
    & $restoreExecutable '--list' $BackupPath | Out-Host
    if ($LASTEXITCODE -ne 0) { throw 'pg_restore archive verification gagal.' }
    Write-Output "RESTORE_ARCHIVE_VERIFIED: $([IO.Path]::GetFileName($BackupPath))"
    Write-Output "RESTORE_ARCHIVE_SHA256: $hash"
    Write-Output 'RESTORE_DATABASE_WRITE: skipped; target database mutation requires separately approved rehearsal.'
    exit $script:DeploymentExit.Sukses
  }
  $oldPassword = $env:PGPASSWORD
  try {
    if ($url.UserInfo.Contains(':')) { $env:PGPASSWORD = [Uri]::UnescapeDataString($url.UserInfo.Split(':',2)[1]) }
    $restoreTarget = $url.GetLeftPart([UriPartial]::Path)
    & $restoreExecutable '--format=custom' '--no-owner' '--no-acl' '--exit-on-error' '--dbname' $restoreTarget $BackupPath
    if ($LASTEXITCODE -ne 0) { throw 'pg_restore gagal.' }
  } finally { $env:PGPASSWORD = $oldPassword }
  Write-Output "RESTORE_COMPLETE: $($url.Host):$($url.Port)/$databaseName"
  Write-Output "RESTORE_ARCHIVE_SHA256: $hash"
  Write-Output 'RESTORE_RETENTION: database restore dipertahankan; cleanup memerlukan persetujuan operator.'
  exit $script:DeploymentExit.Sukses
} catch { [Console]::Error.WriteLine(("RESTORE_FAILED: {0}" -f $_.Exception.Message)); exit $script:DeploymentExit.Gagal }
