#!/usr/bin/env python3
"""Reject GitHub Actions workflow files above the documented 500 KB limit.

GitHub refuses to start a workflow run when an individual workflow file exceeds
this limit, so syntax-only validation is not sufficient. With no paths, this
checks every ``.yml`` and ``.yaml`` file under ``.github/workflows``.
"""

from __future__ import annotations

import argparse
import sys
from collections.abc import Iterable
from pathlib import Path

# https://docs.github.com/en/actions/reference/limits
MAX_WORKFLOW_BYTES = 500 * 1024


def oversized_workflows(
    paths: Iterable[Path], limit: int = MAX_WORKFLOW_BYTES
) -> list[tuple[Path, int]]:
    """Return each workflow whose byte size exceeds ``limit``."""
    return [
        (path, size)
        for path in paths
        if (size := path.stat().st_size) > limit
    ]


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "paths",
        nargs="*",
        type=Path,
        help="workflow files (default: .github/workflows/*.{yml,yaml})",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if args.paths:
        paths = args.paths
    else:
        workflow_dir = Path(".github/workflows")
        paths = sorted(
            [*workflow_dir.glob("*.yml"), *workflow_dir.glob("*.yaml")]
        )
        if not paths:
            print("No workflow files found", file=sys.stderr)
            return 1

    paths = list(paths)
    oversized = oversized_workflows(paths)
    for path, size in oversized:
        print(
            f"{path}: {size} bytes exceeds GitHub's "
            f"{MAX_WORKFLOW_BYTES}-byte workflow limit",
            file=sys.stderr,
        )
    if oversized:
        return 1

    print(
        f"workflow sizes OK: {len(paths)} file(s), "
        f"all <= {MAX_WORKFLOW_BYTES} bytes"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
