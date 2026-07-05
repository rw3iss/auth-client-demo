#!/usr/bin/env python3
"""
Migrate catalog pages from the manual `<Breadcrumb /><DemoPanel />` scaffold
to the `createDemoPage(...)` factory.

Run once after the factory lands:

    python3 scripts/migrate-pages-to-factory.py

Idempotent — pages already using `createDemoPage` are skipped. Reports
any file that doesn't match the expected shape so it can be migrated
by hand.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES_DIRS = [
    ROOT / "src" / "pages" / "atoms",
    ROOT / "src" / "pages" / "forms",
    ROOT / "src" / "pages" / "flows",
]


# Captures:
#   1. block above the function/component (imports + const entry + const code + ...)
#   2. function name (we discard it; createDemoPage gives the component its name)
#   3. inner body between `function ... {` and `}` (last)
PAGE_RE = re.compile(
    r"^(?P<head>.*?)"
    r"export default function (?P<fnname>\w+)\s*\(\s*\)\s*\{\s*\n"
    r"(?P<body>.*)\n\}\s*$",
    re.DOTALL,
)

ENTRY_RE = re.compile(
    r"const\s+entry\s*=\s*findEntry\(\s*'(?P<tier>atoms|forms|flows)'\s*,\s*'(?P<id>[a-z0-9-]+)'\s*\)!\s*;\s*\n?"
)

# <DemoPanel entry={entry} code={code} stageLayout="…"> ... children ... </DemoPanel>
DEMOPANEL_RE = re.compile(
    r"<DemoPanel\s+entry=\{entry\}\s+code=\{code\}(?:\s+stageLayout=\"(?P<layout>default|center|flow)\")?\s*>"
    r"(?P<children>.*?)</DemoPanel>",
    re.DOTALL,
)

BREADCRUMB_LINE_RE = re.compile(r"\s*<Breadcrumb\s+entry=\{entry\}\s*/>\s*\n")

# Imports we strip (they're consolidated into the factory).
STRIP_IMPORT_PATTERNS = [
    re.compile(r"^import\s+\{\s*findEntry\s*\}\s+from\s+'.*?catalog\.js';\s*\n", re.MULTILINE),
    re.compile(r"^import\s+\{\s*Breadcrumb\s*\}\s+from\s+'.*?Breadcrumb\.js';\s*\n", re.MULTILINE),
    re.compile(r"^import\s+\{\s*DemoPanel\s*\}\s+from\s+'.*?DemoPanel\.js';\s*\n", re.MULTILINE),
]


def relative_factory_path(page_path: Path) -> str:
    """Compute the relative import path from the page file to createDemoPage."""
    target = ROOT / "src" / "infra" / "createDemoPage.js"
    return _relpath(page_path, target)


def _relpath(from_path: Path, to_path: Path) -> str:
    from_dir = from_path.parent
    rel = Path(to_path).relative_to(ROOT)
    # Walk from from_dir up to ROOT, then descend.
    up = ".." * len(from_dir.relative_to(ROOT).parts)
    parts = [p for p in up.split(".") if p] or []
    # Simpler: build manually using os.path.relpath.
    import os
    rp = os.path.relpath(to_path, from_dir).replace(os.sep, "/")
    if not rp.startswith("."):
        rp = "./" + rp
    return rp


def migrate(page_path: Path) -> str | None:
    src = page_path.read_text()

    if "createDemoPage" in src:
        return None  # already migrated

    page_match = PAGE_RE.match(src)
    if not page_match:
        return f"SKIP: no `export default function … () {{`"

    head = page_match.group("head")
    body = page_match.group("body")

    entry_match = ENTRY_RE.search(head)
    if not entry_match:
        return f"SKIP: no `findEntry(...)!;`"
    tier = entry_match.group("tier")
    cat_id = entry_match.group("id")

    panel_match = DEMOPANEL_RE.search(body)
    if not panel_match:
        return f"SKIP: no <DemoPanel> block"
    layout = panel_match.group("layout")
    children = panel_match.group("children").strip("\n")

    # Pre-render logic = body lines BEFORE the `return (` statement.
    # The return statement contains `<>`, `<Breadcrumb />`, `<DemoPanel>…</DemoPanel>`,
    # `</>`. We want to keep everything before `return (`.
    return_idx = body.find("return (")
    pre_logic = body[:return_idx].rstrip() if return_idx > 0 else ""
    # strip a leading 4-space block indent off each line
    pre_logic_lines = [re.sub(r"^\s{0,8}", "", ln) for ln in pre_logic.splitlines() if ln.strip()]

    # Strip Breadcrumb / DemoPanel / findEntry imports + the `const entry =` line.
    new_head = head
    for pat in STRIP_IMPORT_PATTERNS:
        new_head = pat.sub("", new_head)
    new_head = ENTRY_RE.sub("", new_head)

    # Inject the createDemoPage import — append after the LAST existing import.
    factory_path = relative_factory_path(page_path)
    factory_import = f"import {{ createDemoPage }} from '{factory_path}';\n"
    last_import_match = list(re.finditer(r"^import .*$\n", new_head, re.MULTILINE))
    if last_import_match:
        last = last_import_match[-1]
        new_head = new_head[: last.end()] + factory_import + new_head[last.end():]
    else:
        new_head = factory_import + new_head

    # Trim trailing whitespace before the function def.
    new_head = new_head.rstrip() + "\n\n"

    # Build the new function body.
    layout_field = f"    stageLayout: '{layout}',\n" if layout else ""

    # Indent the children by 8 spaces (inside `render: () => (\n    …\n)`)
    children_lines = children.splitlines()
    # Strip the existing leading indent (4 or 16 spaces depending on JSX nesting).
    if children_lines:
        # find smallest leading-space prefix among non-empty lines
        nonempty = [ln for ln in children_lines if ln.strip()]
        if nonempty:
            min_indent = min(len(ln) - len(ln.lstrip(" ")) for ln in nonempty)
            children_lines = [ln[min_indent:] if ln.strip() else ln for ln in children_lines]
    indented_children = "\n".join(("        " + ln) if ln.strip() else "" for ln in children_lines)

    # If there's pre-render logic, emit `render: () => { const x = …; return (…); }`.
    if pre_logic_lines:
        pre = "\n".join(("        " + ln) for ln in pre_logic_lines)
        render = (
            "    render: () => {\n"
            f"{pre}\n"
            "        return (\n"
            f"{indented_children}\n"
            "        );\n"
            "    },\n"
        )
    else:
        # Simple case — `render: () => ( … )`.
        # If the body is a single element on a single line, inline it.
        cleaned = "\n".join(ln for ln in children_lines if ln.strip())
        single_line = "\n" not in cleaned.strip()
        if single_line:
            render = f"    render: () => {cleaned.strip()},\n"
        else:
            render = (
                "    render: () => (\n"
                f"{indented_children}\n"
                "    ),\n"
            )

    factory_call = (
        f"export default createDemoPage({{\n"
        f"    tier: '{tier}',\n"
        f"    id: '{cat_id}',\n"
        f"    code,\n"
        f"{layout_field}"
        f"{render}"
        f"}});\n"
    )

    new_src = new_head + factory_call
    page_path.write_text(new_src)
    return None  # success


def main() -> int:
    files: list[Path] = []
    for d in PAGES_DIRS:
        files.extend(sorted(d.glob("*Page.tsx")))

    migrated = 0
    skipped: list[tuple[Path, str]] = []
    already: list[Path] = []
    for f in files:
        result = migrate(f)
        if result is None:
            if f.read_text().count("createDemoPage") > 0:
                migrated += 1
        else:
            if "createDemoPage" in f.read_text():
                already.append(f)
            else:
                skipped.append((f, result))

    print(f"Migrated: {migrated}")
    print(f"Already migrated: {len(already)}")
    for f in already:
        print(f"  - {f.relative_to(ROOT)}")
    if skipped:
        print(f"Skipped ({len(skipped)}) — migrate by hand:")
        for f, reason in skipped:
            print(f"  - {f.relative_to(ROOT)} :: {reason}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
