[CmdletBinding()]
param(
    [string]$ProjectRoot,
    [switch]$PlanOnly
)

$ErrorActionPreference = 'Stop'

$packageRoot = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($ProjectRoot)) {
    $ProjectRoot = Split-Path -Parent $packageRoot
}
$sourceRoot = Split-Path -Parent $packageRoot
$skillSourceRoot = Join-Path $sourceRoot '.agents\skills'
$skillNames = @(
    'cagan-torres-product-discovery',
    'cooper-kare-product-ui-design',
    'lampson-lamport-systems-architect',
    'ousterhout-beck-software-implementation',
    'kaner-bach-quality-verification',
    'catmull-goldratt-delivery-orchestration',
    'multimedia-master-team',
    'miyamoto-crawford-interactive-experience',
    'keane-williams-animation-art',
    'muren-knoll-vfx-motion',
    'libreri-lagarde-technical-art',
    'deakins-storaro-cinematography-lighting',
    'kondo-zimmer-interactive-music',
    'burtt-gershin-sound-design',
    'schmidt-collins-technical-audio',
    'laurel-crawford-narrative-content',
    'schneier-anderson-security-privacy',
    'beyer-majors-reliability-operations',
    'vanderheiden-holmes-accessibility-inclusion',
    'kohavi-kleppmann-data-experimentation',
    'edwards-chandler-localization-culturalization'
)

$projectRootPath = [IO.Path]::GetFullPath($ProjectRoot)
$projectCodex = Join-Path $projectRootPath '.codex'
$skillTargetRoot = Join-Path $projectRootPath '.agents\skills'

$fileCopies = @(
    [pscustomobject]@{ Source = Join-Path $packageRoot 'AGENTS.md'; Target = Join-Path $projectRootPath 'AGENTS.md' },
    [pscustomobject]@{ Source = Join-Path $packageRoot 'config.toml'; Target = Join-Path $projectCodex 'config.toml' },
    [pscustomobject]@{
        Source = Join-Path $sourceRoot 'docs\system-delivery\multimedia-system-team.md'
        Target = Join-Path $projectRootPath 'docs\system-delivery\multimedia-system-team.md'
    }
)

$docsRoot = Join-Path $packageRoot 'docs'
Get-ChildItem -LiteralPath $docsRoot -Recurse -File | ForEach-Object {
    $relative = $_.FullName.Substring($docsRoot.Length).TrimStart('\')
    $fileCopies += [pscustomobject]@{
        Source = $_.FullName
        Target = Join-Path (Join-Path $projectCodex 'docs') $relative
    }
}

Get-ChildItem -LiteralPath (Join-Path $packageRoot 'agents') -File -Filter '*.toml' | ForEach-Object {
    $fileCopies += [pscustomobject]@{
        Source = $_.FullName
        Target = Join-Path (Join-Path $projectCodex 'agents') $_.Name
    }
}

$directoryCopies = foreach ($skillName in $skillNames) {
    [pscustomobject]@{
        Source = Join-Path $skillSourceRoot $skillName
        Target = Join-Path $skillTargetRoot $skillName
    }
}

foreach ($copy in @($fileCopies) + @($directoryCopies)) {
    if (-not (Test-Path -LiteralPath $copy.Source)) {
        throw "Missing source: $($copy.Source)"
    }
    if (Test-Path -LiteralPath $copy.Target) {
        throw "Target already exists; refusing to overwrite: $($copy.Target)"
    }
}

$plan = @($fileCopies) + @($directoryCopies)
if ($PlanOnly) {
    $plan | Select-Object Source, Target
    return
}

foreach ($copy in $fileCopies) {
    $parent = Split-Path -Parent $copy.Target
    $null = New-Item -ItemType Directory -Path $parent -Force
    Copy-Item -LiteralPath $copy.Source -Destination $copy.Target
}

foreach ($copy in $directoryCopies) {
    $parent = Split-Path -Parent $copy.Target
    $null = New-Item -ItemType Directory -Path $parent -Force
    Copy-Item -LiteralPath $copy.Source -Destination $copy.Target -Recurse
}

function Get-TreeHashMap {
    param([string]$Root)

    $resolvedRoot = [IO.Path]::GetFullPath($Root).TrimEnd('\')
    $map = @{}
    Get-ChildItem -LiteralPath $resolvedRoot -Recurse -File | ForEach-Object {
        $relative = $_.FullName.Substring($resolvedRoot.Length).TrimStart('\')
        $map[$relative] = (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash
    }
    return $map
}

foreach ($copy in $directoryCopies) {
    $sourceMap = Get-TreeHashMap -Root $copy.Source
    $targetMap = Get-TreeHashMap -Root $copy.Target
    if ($sourceMap.Count -ne $targetMap.Count) {
        throw "File count mismatch: $($copy.Target)"
    }
    foreach ($relative in $sourceMap.Keys) {
        if (-not $targetMap.ContainsKey($relative) -or $targetMap[$relative] -ne $sourceMap[$relative]) {
            throw "Hash mismatch: $($copy.Target)\$relative"
        }
    }
}

foreach ($copy in $fileCopies) {
    $sourceHash = (Get-FileHash -LiteralPath $copy.Source -Algorithm SHA256).Hash
    $targetHash = (Get-FileHash -LiteralPath $copy.Target -Algorithm SHA256).Hash
    if ($sourceHash -ne $targetHash) {
        throw "Hash mismatch: $($copy.Target)"
    }
}

[pscustomobject]@{
    ProjectRoot = $projectRootPath
    AgentsInstalled = ($fileCopies | Where-Object { $_.Target -like '*\.codex\agents\*.toml' }).Count
    SkillsInstalled = $directoryCopies.Count
    Verification = 'SHA256_MATCH'
}
