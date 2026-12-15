"""Optional wrong-nebula/sculta GLB compiler for custom story props.

Gracefully returns empty JSON when sculta-3d is not installed so the pipeline
never fails offline or in minimal environments.
"""
import json
import sys
from pathlib import Path


def main():
    if len(sys.argv) < 3:
        print("{}")
        return
    spec = json.loads(Path(sys.argv[1]).read_text())
    out_glb = Path(sys.argv[2])
    script = (spec.get("script") or "").strip()
    if not script:
        print("{}")
        return
    try:
        from sculta import ScultaSession  # type: ignore
    except Exception:
        print(json.dumps({"skipped": "sculta-3d not installed"}))
        return
    try:
        out_glb.parent.mkdir(parents=True, exist_ok=True)
        sess = ScultaSession()
        sess.run_pipe(script)
        sess.export_glb(str(out_glb))
        print(json.dumps({"glb": str(out_glb), "name": spec.get("name", "custom_prop")}))
    except Exception as exc:
        print(json.dumps({"skipped": str(exc)}))


if __name__ == "__main__":
    main()
