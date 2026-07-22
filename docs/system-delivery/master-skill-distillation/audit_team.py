from __future__ import annotations

import json
import os
import re
import tomllib
from pathlib import Path


PROJECT_ROOT = Path(__file__).parents[3]
SKILL_ROOT = Path(os.environ.get("TEAM_SKILL_ROOT", PROJECT_ROOT / ".agents" / "skills"))
AGENT_ROOT = PROJECT_ROOT / ".codex" / "agents"

SPECIALISTS = {
    "interactive-experience-lead": "miyamoto-crawford-interactive-experience",
    "animation-art-lead": "keane-williams-animation-art",
    "vfx-motion-lead": "muren-knoll-vfx-motion",
    "technical-art-pipeline-lead": "libreri-lagarde-technical-art",
    "cinematography-lighting-lead": "deakins-storaro-cinematography-lighting",
    "interactive-music-lead": "kondo-zimmer-interactive-music",
    "sound-design-lead": "burtt-gershin-sound-design",
    "technical-audio-lead": "schmidt-collins-technical-audio",
    "narrative-content-lead": "laurel-crawford-narrative-content",
    "security-privacy-lead": "schneier-anderson-security-privacy",
    "reliability-operations-lead": "beyer-majors-reliability-operations",
    "accessibility-inclusion-lead": "vanderheiden-holmes-accessibility-inclusion",
    "data-experimentation-lead": "kohavi-kleppmann-data-experimentation",
    "localization-culturalization-lead": "edwards-chandler-localization-culturalization",
}
ORCHESTRATOR = {
    "system-delivery-orchestrator": "catmull-goldratt-delivery-orchestration",
}


def skill_audit(slug: str) -> dict:
    root = SKILL_ROOT / slug
    skill = root / "SKILL.md"
    research = root / "references" / "research"
    result = {
        "exists": root.is_dir(),
        "utf8": False,
        "todo_count": None,
        "research_files": sorted(p.name for p in research.glob("*")) if research.is_dir() else [],
        "source_count": 0,
        "unique_source_urls": 0,
        "quote_count": 0,
        "untraced_quote_count": 0,
        "valid": False,
    }
    if not skill.is_file():
        return result
    text = skill.read_text(encoding="utf-8")
    result["utf8"] = True
    result["todo_count"] = len(re.findall(r"TODO", text, re.IGNORECASE))
    sources = research / "01-sources.md"
    quotes = research / "03-key-quotes.md"
    if sources.is_file():
        source_text = sources.read_text(encoding="utf-8")
        urls = re.findall(r"\[[^]]+\]\((https?://[^)]+)\)", source_text)
        result["source_count"] = len(urls)
        result["unique_source_urls"] = len(set(urls))
    if quotes.is_file():
        quote_text = quotes.read_text(encoding="utf-8")
        result["quote_count"] = len(re.findall(r"^\d+\. \*\*\[译意/摘要\]\*\*", quote_text, re.MULTILINE))
        result["untraced_quote_count"] = len(re.findall(r"— \[综合边界\]", quote_text))
    result["valid"] = (
        result["research_files"] == ["01-sources.md", "02-extraction-notes.md", "03-key-quotes.md"]
        and result["todo_count"] == 0
        and result["source_count"] >= 8
        and result["source_count"] == result["unique_source_urls"]
        and result["quote_count"] == 20
        and result["untraced_quote_count"] == 0
    )
    return result


def agent_audit(agent: str, slug: str) -> dict:
    path = AGENT_ROOT / f"{agent}.toml"
    result = {"exists": path.is_file(), "toml": False, "skill_bound": False}
    if not path.is_file():
        return result
    text = path.read_text(encoding="utf-8")
    tomllib.loads(text)
    result["toml"] = True
    result["skill_bound"] = f"${slug}" in text
    return result


def main() -> None:
    skill_results = {slug: skill_audit(slug) for slug in {**SPECIALISTS, **ORCHESTRATOR}.values()}
    agent_results = {
        agent: agent_audit(agent, slug)
        for agent, slug in {**SPECIALISTS, **ORCHESTRATOR}.items()
    }
    report = {
        "audit": "master-skill-distillation",
        "skills": skill_results,
        "agents": agent_results,
        "skill_pass": sum(item["valid"] for item in skill_results.values()),
        "skill_total": len(skill_results),
        "agent_pass": sum(item["exists"] and item["toml"] and item["skill_bound"] for item in agent_results.values()),
        "agent_total": len(agent_results),
    }
    payload = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    (Path(__file__).with_name("audit-team-20260722.json")).write_text(payload, encoding="utf-8")
    print(payload, end="")
    if report["skill_pass"] != report["skill_total"] or report["agent_pass"] != report["agent_total"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
