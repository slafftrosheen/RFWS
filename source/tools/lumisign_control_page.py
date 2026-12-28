"""Validate the editable six-language LumiSign Control page without regenerating it."""
import json
from pathlib import Path

site = Path(__file__).resolve().parents[2] / "site"
page = json.loads((site / "data/pages/lumisign-control.json").read_text(encoding="utf-8"))
languages = {"en", "lv", "ru", "nl", "de", "sv"}


def validate(obj, path):
    if isinstance(obj, list):
        for i, item in enumerate(obj):
            validate(item, f"{path}[{i}]")
    elif isinstance(obj, dict):
        if languages.intersection(obj):
            if languages.difference(obj) or not all(obj[lang].strip() for lang in languages):
                raise ValueError(f"Incomplete translation in {path}")
        else:
            for key, value in obj.items():
                validate(value, f"{path}.{key}")


validate(page, "lumisign-control")
if len(page["lab"]["effects"]) != 24 or any(
    len(p.split(",")) != 14 for p in page["lab"]["palette_names"].values()
):
    raise ValueError("Check effects and palettes against Rev E firmware")
for asset in ("Compact", "R10", "Boards", "Exploded", "M1B", "R2"):
    if not (site / f"assets/lumisign-control/{asset}.webp").is_file():
        raise FileNotFoundError(asset)
for model in ("RevE", "R10", "M1B", "R2"):
    if not (site / f"assets/lumisign-control/{model}.glb").is_file():
        raise FileNotFoundError(model)
print("LumiSign Control content, product images and models checked")
