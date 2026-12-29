"""Print the matching optional requirements for the isolated real HA server."""

import json
from pathlib import Path

import homeassistant
from homeassistant.const import __version__

COMPONENTS = Path(homeassistant.__file__).parent / "components"


def requirements() -> list[str]:
    """Use HA's own pins for its frontend, recorder and imported helpers."""
    domains = ["frontend", "recorder", "history", "logbook", "conversation"]
    if not __version__.startswith("2024.12."):
        domains.extend(
            [
                "analytics",
                "hassio",
                "camera",
                "ffmpeg",
                "tts",
                "assist_pipeline",
                "assist_satellite",
            ]
        )
        # These target helpers were added after HA 2025.12.
        for domain in ("infrared", "radio_frequency"):
            if (COMPONENTS / domain / "manifest.json").is_file():
                domains.append(domain)
    packages = set()
    for domain in domains:
        manifest = COMPONENTS / domain / "manifest.json"
        packages.update(json.loads(manifest.read_text(encoding="utf-8")).get("requirements", []))
    return sorted(packages)


if __name__ == "__main__":
    print("\n".join(requirements()))
