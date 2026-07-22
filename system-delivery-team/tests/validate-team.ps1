[CmdletBinding()]
param(
    [string]$WorkspaceRoot
)

$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($WorkspaceRoot)) {
    $WorkspaceRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
}

function Assert-True {
    param([bool]$Condition, [string]$Message)
    if (-not $Condition) { throw $Message }
}

$packageRoot = Split-Path -Parent $PSScriptRoot
$activeRoot = [IO.Path]::GetFullPath($WorkspaceRoot)
$checks = [System.Collections.Generic.List[object]]::new()

function Add-Check {
    param([string]$Name, [scriptblock]$Test)
    & $Test
    $checks.Add([pscustomobject]@{ Check = $Name; Status = 'PASS' })
}

Add-Check 'contract profiles' {
    $contract = Get-Content -LiteralPath (Join-Path $packageRoot 'docs\system-delivery-team.md') -Raw -Encoding UTF8
    foreach ($token in @('SDT-CONTRACT-0.3', 'S0_DIRECT', 'S1_INCREMENT', 'S2_FULL', 'Evidence Policy')) {
        Assert-True ($contract.Contains($token)) "Missing contract token: $token"
    }
}

Add-Check 'compressed S1 artifact set' {
    $contract = Get-Content -LiteralPath (Join-Path $packageRoot 'docs\system-delivery-team.md') -Raw -Encoding UTF8
    $s1 = [regex]::Match($contract, '(?s)### S1 Bounded Increment(?<body>.+?)### S2 Full Delivery').Groups['body'].Value
    Assert-True (-not $s1.Contains('`run-state.md`')) 'S1 must keep current state in bounded-change.md'
    foreach ($token in @('One `bounded-change.md`', 'One implementation/Quality Handoff', 'One independent quality report')) {
        Assert-True ($s1.Contains($token)) "Missing S1 artifact: $token"
    }
    $template = Get-Content -LiteralPath (Join-Path $packageRoot 'docs\templates\bounded-change.md') -Raw -Encoding UTF8
    foreach ($token in @('`STAGE`', '`OWNER`', '`BLOCKERS`')) {
        Assert-True ($template.Contains($token)) "Missing bounded-change state field: $token"
    }
}

Add-Check 'core source and active parity' {
    $pairs = @(
        @('AGENTS.md', 'AGENTS.md'),
        @('docs\system-delivery-team.md', '.codex\docs\system-delivery-team.md'),
        @('docs\templates\bounded-change.md', '.codex\docs\templates\bounded-change.md'),
        @('docs\templates\engineering-conflict-card.md', '.codex\docs\templates\engineering-conflict-card.md'),
        @('docs\templates\ai-assisted-pilot-evaluation.md', '.codex\docs\templates\ai-assisted-pilot-evaluation.md')
    )
    foreach ($name in Get-ChildItem -LiteralPath (Join-Path $packageRoot 'agents') -File -Filter '*.toml' | Select-Object -ExpandProperty Name) {
        $pairs += ,@("agents\$name", ".codex\agents\$name")
    }
    foreach ($pair in $pairs) {
        $source = Join-Path $packageRoot $pair[0]
        $active = Join-Path $activeRoot $pair[1]
        Assert-True (Test-Path -LiteralPath $active) "Missing active file: $active"
        Assert-True ((Get-FileHash -Algorithm SHA256 -LiteralPath $source).Hash -eq (Get-FileHash -Algorithm SHA256 -LiteralPath $active).Hash) "Parity mismatch: $($pair[0])"
    }
}

Add-Check 'agent prompt structure' {
    $agents = Get-ChildItem -LiteralPath (Join-Path $activeRoot '.codex\agents') -File -Filter '*.toml'
    Assert-True ($agents.Count -eq 20) "Expected 20 active agents, found $($agents.Count)"
    foreach ($agent in $agents) {
        $text = Get-Content -LiteralPath $agent.FullName -Raw -Encoding UTF8
        Assert-True ($text -match '(?m)^name = ".+"$') "Missing name: $($agent.Name)"
        Assert-True ($text -match '(?m)^description = ".+"$') "Missing description: $($agent.Name)"
        Assert-True (([regex]::Matches($text, "'''" )).Count -eq 2) "Unbalanced developer instructions: $($agent.Name)"
    }
}

Add-Check 'project skill bundle' {
    $manifest = Get-Content -LiteralPath (Join-Path $packageRoot 'manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $skillRoot = Join-Path $activeRoot '.agents\skills'
    Assert-True ($manifest.agents.Count -eq 20) "Expected 20 manifest agents, found $($manifest.agents.Count)"
    Assert-True ($manifest.skills.Count -eq 21) "Expected 21 manifest skills, found $($manifest.skills.Count)"
    foreach ($skillName in $manifest.skills) {
        Assert-True (Test-Path -LiteralPath (Join-Path $skillRoot "$skillName\SKILL.md")) "Missing project Skill: $skillName"
    }
}

Add-Check 'single specialist roster' {
    $contract = Get-Content -LiteralPath (Join-Path $activeRoot '.codex\docs\system-delivery-team.md') -Raw -Encoding UTF8
    $roster = Get-Content -LiteralPath (Join-Path $activeRoot 'docs\system-delivery\multimedia-system-team.md') -Raw -Encoding UTF8
    Assert-True (-not $contract.Contains('| `interactive-experience-lead`')) 'Specialist roster duplicated in workflow contract'
    foreach ($role in @('interactive-experience-lead', 'accessibility-inclusion-lead', 'localization-culturalization-lead')) {
        $needle = '| `' + $role + '`'
        Assert-True (([regex]::Matches($roster, [regex]::Escape($needle))).Count -eq 1) "Roster entry mismatch: $role"
    }
}

Add-Check 'evidence retention guardrails' {
    $contract = Get-Content -LiteralPath (Join-Path $activeRoot '.codex\docs\system-delivery-team.md') -Raw -Encoding UTF8
    foreach ($token in @('Never retain `node_modules`', 'Deduplicate exact files by SHA256', 'delta rerun')) {
        Assert-True ($contract.Contains($token)) "Missing evidence rule: $token"
    }
}

$checks | Format-Table -AutoSize
[pscustomobject]@{ Result = 'PASS'; Checks = $checks.Count; Contract = 'SDT-CONTRACT-0.3' }
