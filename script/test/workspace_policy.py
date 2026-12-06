"""Validate dependency declarations in the package managers' actual workspace members."""
import json
import subprocess
import sys
import tomllib
from pathlib import Path


def read_json(command):
    return json.loads(subprocess.check_output(command))


def check_javascript():
    blocks = ("dependencies", "devDependencies", "optionalDependencies", "peerDependencies")
    for package in read_json(["vp", "list", "-r", "--depth=0", "--json"]):
        path = Path(package["path"]) / "package.json"
        manifest = json.loads(path.read_text())
        for block in blocks:
            for name, spec in manifest.get(block, {}).items():
                if not spec.startswith(("catalog:", "workspace:")):
                    yield f"{path}: {block}.{name} must reference a catalog or workspace"


def check_rust():
    metadata = read_json(["cargo", "metadata", "--locked", "--no-deps", "--format-version=1"])
    for package in metadata["packages"]:
        path = Path(package["manifest_path"])
        manifest = tomllib.loads(path.read_text())
        for group in [manifest, *manifest.get("target", {}).values()]:
            for block in ("dependencies", "dev-dependencies", "build-dependencies"):
                for name, spec in group.get(block, {}).items():
                    if not isinstance(spec, dict) or spec.get("workspace") is not True:
                        yield f"{path}: {block}.{name} must inherit workspace.dependencies"


if __name__ == "__main__":
    failures = list({"javascript": check_javascript, "rust": check_rust}[sys.argv[1]]())
    if failures:
        sys.exit("\n".join(failures))
