param(
    [ValidateSet('deploy', 'pull')]
    [string]$Action = 'deploy'
)

$ErrorActionPreference = 'Stop'

$ProfilesDir = 'C:\Users\Win11\AppData\Roaming\io.github.clash-verge-rev.clash-verge-rev\profiles'
$Files = @('Script.js', 'Merge.yaml')

if (-not (Test-Path -LiteralPath $ProfilesDir)) {
    throw "Clash Verge profiles directory not found: $ProfilesDir"
}

foreach ($File in $Files) {
    $RepoPath = Join-Path $PSScriptRoot $File
    $LivePath = Join-Path $ProfilesDir $File

    if ($Action -eq 'deploy') {
        if (-not (Test-Path -LiteralPath $RepoPath)) {
            Write-Warning "Skipping missing repo file: $RepoPath"
            continue
        }
        Copy-Item -LiteralPath $RepoPath -Destination $LivePath -Force
        Write-Host "[deploy] $RepoPath -> $LivePath"
    } else {
        if (-not (Test-Path -LiteralPath $LivePath)) {
            Write-Warning "Skipping missing Clash Verge file: $LivePath"
            continue
        }
        Copy-Item -LiteralPath $LivePath -Destination $RepoPath -Force
        Write-Host "[pull]   $LivePath -> $RepoPath"
    }
}

if ($Action -eq 'deploy') {
    Write-Host 'Done. Refresh/re-apply the profile in Clash Verge to take effect.'
} else {
    Write-Host 'Done. Run "git diff" to review pulled changes.'
}
