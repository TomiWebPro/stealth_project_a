"""Regression tests for the GitHub Actions workflow-size preflight check."""

from __future__ import annotations

from pathlib import Path

from scripts.check_workflow_sizes import (
    MAX_WORKFLOW_BYTES,
    main,
    oversized_workflows,
)


def test_workflow_at_limit_is_allowed(tmp_path: Path):
    workflow = tmp_path / "ci.yml"
    workflow.write_bytes(b"x" * MAX_WORKFLOW_BYTES)

    assert oversized_workflows([workflow]) == []


def test_workflow_one_byte_over_limit_is_rejected(tmp_path: Path):
    workflow = tmp_path / "ci.yml"
    workflow.write_bytes(b"x" * (MAX_WORKFLOW_BYTES + 1))

    assert oversized_workflows([workflow]) == [
        (workflow, MAX_WORKFLOW_BYTES + 1)
    ]


def test_main_reports_every_oversized_workflow(tmp_path: Path, capsys):
    first = tmp_path / "first.yml"
    second = tmp_path / "second.yaml"
    first.write_bytes(b"x" * (MAX_WORKFLOW_BYTES + 1))
    second.write_bytes(b"x" * (MAX_WORKFLOW_BYTES + 2))

    assert main([str(first), str(second)]) == 1

    output = capsys.readouterr().err
    assert str(first) in output
    assert str(second) in output
    assert str(MAX_WORKFLOW_BYTES) in output


def test_committed_workflows_fit_github_limit(monkeypatch):
    repo_root = Path(__file__).resolve().parents[2]
    monkeypatch.chdir(repo_root)

    assert main([]) == 0


def test_ci_delegates_live_smoke_to_tracked_script():
    repo_root = Path(__file__).resolve().parents[2]
    workflow = (repo_root / ".github/workflows/ci.yml").read_text()

    assert "run: python backend/scripts/live_smoke.py" in workflow
    assert "python - <<'PY'" not in workflow
    assert (repo_root / "backend/scripts/live_smoke.py").is_file()


def test_ci_executes_each_test_suite_once():
    repo_root = Path(__file__).resolve().parents[2]
    workflow = (repo_root / ".github/workflows/ci.yml").read_text()

    assert workflow.count("run: npm run test:coverage") == 1
    assert "\n        run: npm test\n" not in workflow
    assert workflow.count(
        "run: python -m pytest -q --cov=app --cov-report=term-missing "
        "--cov-fail-under=90"
    ) == 1
    assert "\n        run: python -m pytest -q\n" not in workflow
