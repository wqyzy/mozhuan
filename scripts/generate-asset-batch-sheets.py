from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUNNER = Path(r"C:\Users\yzywq\.agents\skills\sn-image-base\scripts\sn_agent_runner.py")
PROMPT_DIR = ROOT / "assets-source/furnace-fire/prompts/asset-batches"
OUT_DIR = ROOT / "assets-source/furnace-fire/assets/asset-batch-20261209"


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--batches", default="", help="Comma-separated batch ids, e.g. B02,B03. Empty means all.")
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--mode", choices=["generate", "edit"], default="edit")
    parser.add_argument("--reference", default="assets-source/furnace-fire/prompts/asset-style-reference.png")
    args = parser.parse_args()

    selected = {item.strip().upper() for item in args.batches.split(",") if item.strip()}
    prompts = sorted(PROMPT_DIR.glob("B*.txt"))
    if selected:
        prompts = [path for path in prompts if path.name[:3] in selected]
    if not prompts:
        raise SystemExit("No batch prompts selected")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    manifest_path = OUT_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"schemaVersion": 1, "styleId": "furnace-city-bright-pastoral-pixel", "createdAt": "2026-12-09", "files": []}

    for prompt_path in prompts:
        batch_id = prompt_path.name[:3]
        output = OUT_DIR / f"{batch_id}-batch-sheet.png"
        if output.exists() and not args.force:
            print(f"skip existing {output.name}")
            continue
        prompt = prompt_path.read_text(encoding="utf-8").strip()
        if args.mode == "edit":
            reference = ROOT / args.reference
            if not reference.exists():
                raise SystemExit(f"Reference image missing: {reference}")
            prompt = (
                "严格参考输入图的炉城·明亮田园像素风格、色板、硬边像素、描边和材质语言。"
                "不要 glossy 3D，不要平滑渐变，不要抗锯齿，不要写实，不要油画。"
                + prompt
            )
            cmd = [
                sys.executable,
                str(RUNNER),
                "sn-image-edit",
                "--prompt", prompt,
                "--images", str(reference),
                "--save-path", str(output),
                "--output-format", "json",
                "--timeout", "420",
            ]
            seed = None
        else:
            cmd = [
                sys.executable,
                str(RUNNER),
                "sn-image-generate",
                "--prompt", prompt,
                "--aspect-ratio", "1:1",
                "--image-size", "2k",
                "--seed", str(20261209 + int(batch_id[1:])),
                "--save-path", str(output),
                "--output-format", "json",
                "--timeout", "420",
            ]
            seed = 20261209 + int(batch_id[1:])
        result = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", timeout=450)
        if result.returncode != 0:
            print(result.stdout)
            print(result.stderr, file=sys.stderr)
            return result.returncode
        if not output.exists():
            print(result.stdout)
            print(result.stderr, file=sys.stderr)
            raise SystemExit(f"Generation finished but output missing: {output}")
        manifest["files"] = [item for item in manifest["files"] if item.get("batchId") != batch_id]
        manifest["files"].append({
            "batchId": batch_id,
            "prompt": str(prompt_path.relative_to(ROOT)),
            "output": str(output.relative_to(ROOT)),
            "bytes": output.stat().st_size,
            "sha256": sha256(output),
            "seed": seed,
            "mode": args.mode,
            "reference": args.reference if args.mode == "edit" else None,
        })
        manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"generated {batch_id}: {output.name}")

    print(json.dumps({"ok": True, "generated": len([item for item in manifest["files"] if item.get("batchId") in {path.name[:3] for path in prompts}]), "output": str(OUT_DIR)}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
