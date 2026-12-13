[CmdletBinding()]
param(
    [string]$OutputPath = "",
    [switch]$Apply,
    [switch]$ConfirmApproval,
    [switch]$Force
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

# Dry-run default: tidak ada prompt, tidak ada tulis file.
if (-not $Apply) {
    Write-Output "DRY_RUN: wizard environment tidak menulis konfigurasi. Gunakan -Apply -ConfirmApproval setelah review."
    exit 10
}
if (-not $ConfirmApproval) {
    [Console]::Error.WriteLine("Mutasi memerlukan -ConfirmApproval.")
    exit 40
}
if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    [Console]::Error.WriteLine("OutputPath wajib diisi dan harus di luar repository.")
    exit 20
}
if ($OutputPath.Contains("`0") -or $OutputPath.Contains("`r") -or $OutputPath.Contains("`n") -or $OutputPath.Contains('"')) {
    [Console]::Error.WriteLine("OutputPath tidak valid.")
    exit 20
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$fullOutput = [System.IO.Path]::GetFullPath($OutputPath)
if ($fullOutput.StartsWith($repoRoot.Path, [System.StringComparison]::OrdinalIgnoreCase)) {
    [Console]::Error.WriteLine("OutputPath harus berada di luar repository.")
    exit 20
}
# Tolak file yang sudah ada sebelum prompt, agar rahasia tidak diminta tanpa -Force.
if ((Test-Path -LiteralPath $fullOutput -PathType Leaf) -and -not $Force) {
    [Console]::Error.WriteLine("Konfigurasi sudah ada; gunakan -Force setelah review.")
    exit 40
}

function ConvertFrom-SecureInput {
    param([Security.SecureString]$SecureValue)
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecureValue)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
}

$email = Read-Host "Email admin"
$adminPlain = ConvertFrom-SecureInput (Read-Host "Sandi admin" -AsSecureString)
$dbPlain = ConvertFrom-SecureInput (Read-Host "Sandi database" -AsSecureString)
$dbHost = Read-Host "Host database"
$dbPort = Read-Host "Port database"
$dbName = Read-Host "Nama database"
$dbUser = Read-Host "User database"

$existingText = if (Test-Path -LiteralPath $fullOutput -PathType Leaf) {
    [System.IO.File]::ReadAllText($fullOutput)
} else { "" }

try {
    $payload = @{
        email = $email
        sandi = $adminPlain
        dbPassword = $dbPlain
        dbHost = $dbHost
        dbPort = $dbPort
        dbName = $dbName
        dbUser = $dbUser
        existingText = $existingText
    } | ConvertTo-Json -Compress

    $scriptPath = Join-Path $repoRoot "scripts\atur-environment-deploy.ts"
    $argList = @("--import", "tsx", $scriptPath, "--stdin", "--output", $fullOutput, "--apply", "--confirm-approval")
    if ($Force) { $argList += "--force" }

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = (Get-Command node -ErrorAction Stop).Source
    $psi.Arguments = ($argList | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join " "
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true

    $process = New-Object System.Diagnostics.Process
    $process.StartInfo = $psi
    [void]$process.Start()
    $process.StandardInput.Write($payload)
    $process.StandardInput.Close()
    $stdout = $process.StandardOutput.ReadToEnd()
    $stderr = $process.StandardError.ReadToEnd()
    $process.WaitForExit()

    if ($process.ExitCode -ne 0) {
        [Console]::Error.WriteLine(($stderr -replace "(?i)(password|secret|token|sandi)\s*[:=]\s*[^\s]+", '$1=[REDACTED]').Trim())
        exit $process.ExitCode
    }
    Write-Output $stdout.Trim()
    exit 0
}
finally {
    $adminPlain = $null
    $dbPlain = $null
    $payload = $null
}