[CmdletBinding()]
param(
  [Parameter(Mandatory)][string]$Url,
  [string]$OutputPath
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib\common.ps1')

try {
  $uri = [Uri]$Url
  if ($uri.Scheme -notin @('http','https') -or $uri.Host -notin @('127.0.0.1','localhost')) { throw 'Status checker hanya menerima URL localhost.' }
  $response = Invoke-WebRequest -Uri $uri -UseBasicParsing -TimeoutSec 10
  $body = $response.Content | ConvertFrom-Json
  $result = [pscustomobject]@{ Status = if ($response.StatusCode -eq 200) { 'READY' } else { 'NOT_READY' }; HttpStatus = $response.StatusCode; Application = $body.aplikasi; Storage = $body.penyimpanan; Version = $body.versi }
} catch {
  $result = [pscustomobject]@{ Status = 'STATUS_CHECK_FAILED'; Detail = 'Aplikasi tidak dapat diverifikasi. Periksa service dan log tersanitasi.' }
}
$text = $result | ConvertTo-Json -Depth 5
if ($OutputPath) { Set-Content -LiteralPath $OutputPath -Value $text -Encoding UTF8 } else { $text }
if ($result.Status -eq 'READY') { exit $DeploymentExit.Sukses }
exit $DeploymentExit.TidakSiap
