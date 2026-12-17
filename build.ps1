param(
    [switch]$Dev,
    [switch]$Personal,
    [switch]$Check
)

$ErrorActionPreference = 'Stop'
$builder = Join-Path $PSScriptRoot 'scripts\build.cjs'
$buildArguments = @($builder)
if ($Dev) { $buildArguments += '--dev' }
if ($Personal) { $buildArguments += '--personal' }
if ($Check) { $buildArguments += '--check' }

# No downloads or temporary-directory cleanup. The Node builder verifies the
# exact pre-existing minifier version and SHA-256 before executing it.
& node @buildArguments
if ($LASTEXITCODE -ne 0) {
    throw "NAGT build failed (exit code $LASTEXITCODE)."
}
