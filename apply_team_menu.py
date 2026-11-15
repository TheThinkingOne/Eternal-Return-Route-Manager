#!/usr/bin/env python3
"""ER Root Manager: safely integrate team-route entry points into existing React source.
Run from the frontend project root (the folder containing src/ and package.json).
Does not replace user-edited source files; makes .teamroute.bak backups.
"""
from pathlib import Path
import re
import sys

ROOT = Path.cwd()


def save_modified(path: Path, updated: str, original: str) -> bool:
    if original == updated:
        print(f"[SKIP] {path}: already applied")
        return False
    backup = path.with_name(path.name + ".teamroute.bak")
    if not backup.exists():
        backup.write_text(original, encoding="utf-8")
    path.write_text(updated, encoding="utf-8")
    print(f"[OK] {path} (first-run backup: {backup})")
    return True


def patch_main(path: Path) -> None:
    original = path.read_text(encoding="utf-8")
    text = original
    card_re = re.compile(r"<MenuCard\b[\s\S]*?/>")
    cards = list(card_re.finditer(text))
    target = next((c for c in cards if 'title="캐릭터 루트 제작"' in c.group()), None)
    if target is None:
        raise ValueError("MainPage.tsx: '캐릭터 루트 제작' MenuCard not found")
    if 'title="3인 팀 루트 제작"' not in text:
        indent = text[text.rfind("\n", 0, target.start()) + 1 : target.start()]
        if indent.strip():
            indent = "        "
        block = (
            f"\n{indent}<MenuCard\n"
            f"{indent}  index=\"02\"\n"
            f"{indent}  title=\"3인 팀 루트 제작\"\n"
            f"{indent}  desc=\"세 실험체의 영웅 장비를 선택하고 공통 합류 지역, 재료 공유와 배달을 고려한 팀 루트를 추천합니다.\"\n"
            f"{indent}  status=\"TEAM ROUTE MAKER\"\n"
            f"{indent}  onClick={{() => nav(\"/team-root-maker\")}}\n"
            f"{indent}/>"
        )
        text = text[: target.end()] + block + text[target.end() :]

    # Consistent numbered cards: preserve existing cards and their order, only reindex.
    counter = [0]
    def number_card(match: re.Match[str]) -> str:
        counter[0] += 1
        code = match.group(0)
        if re.search(r'\bindex="[^"]*"', code):
            return re.sub(r'\bindex="[^"]*"', f'index="{counter[0]:02d}"', code, count=1)
        return code.replace("<MenuCard", f'<MenuCard\n          index="{counter[0]:02d}"', 1)
    text = card_re.sub(number_card, text)
    if text.index('title="3인 팀 루트 제작"') < text.index('title="캐릭터 루트 제작"'):
        raise AssertionError("Team card incorrectly ordered")
    save_modified(path, text, original)


def patch_app(path: Path) -> None:
    original = path.read_text(encoding="utf-8")
    text = original
    if 'import TeamRouteMakePage from "./pages/TeamRouteMakePage";' not in text:
        imports = list(re.finditer(r"^import .+;\s*$", text, re.M))
        if not imports:
            raise ValueError("App.tsx: cannot find imports")
        # Place after existing imports, with a single clean line break.
        pos = imports[-1].end()
        text = text[:pos] + '\nimport TeamRouteMakePage from "./pages/TeamRouteMakePage";' + text[pos:]
    if 'path="/team-root-maker"' not in text:
        route = '          <Route path="/team-root-maker" element={<TeamRouteMakePage />} />'
        # Insert directly after personal route's line. Fallback: beginning of Routes.
        lines = text.splitlines(keepends=True)
        idx = next((i for i,l in enumerate(lines) if 'path="/root-maker"' in l and '<Route' in l and '/>' in l), None)
        if idx is not None:
            lines.insert(idx + 1, route + '\n')
            text = ''.join(lines)
        else:
            routes = re.search(r'<Routes\b[^>]*>', text)
            if not routes:
                raise ValueError("App.tsx: <Routes> not found; add Route manually")
            text = text[:routes.end()] + '\n' + route + text[routes.end():]
    save_modified(path, text, original)


def patch_shell(path: Path) -> None:
    if not path.is_file():
        print(f"[SKIP] {path}: no AppShell in this project")
        return
    original = path.read_text(encoding="utf-8")
    text = original
    if 'to="/team-root-maker"' not in text:
        nav_item = re.search(r'<NavLink\b[^>]*\bto="/root-maker"[^>]*>[\s\S]*?</NavLink>', text)
        if nav_item is None:
            print(f"[WARN] {path}: cannot locate /root-maker nav link. Add manually.")
            return
        indent = text[text.rfind("\n", 0, nav_item.start()) + 1 : nav_item.start()]
        if indent.strip():
            indent = "            "
        block = (
            f'\n{indent}<NavLink to="/team-root-maker" className="er-nav-link">\n'
            f'{indent}  팀 루트 제작\n'
            f'{indent}</NavLink>'
        )
        text = text[:nav_item.end()] + block + text[nav_item.end():]
    save_modified(path, text, original)


def main() -> int:
    if not (ROOT / 'package.json').is_file() or not (ROOT / 'src').is_dir():
        print('[ERROR] Run in the React/Vite frontend root (package.json and src/).')
        return 1
    team_page = ROOT / 'src/pages/TeamRouteMakePage.tsx'
    if not team_page.is_file():
        print('[ERROR] src/pages/TeamRouteMakePage.tsx is missing. Apply the team frontend V1 patch first.')
        return 1
    targets = [ROOT/'src/pages/MainPage.tsx', ROOT/'src/App.tsx']
    missing = [str(p) for p in targets if not p.is_file()]
    if missing:
        print('[ERROR] Missing required files:', ', '.join(missing))
        return 1
    try:
        patch_main(targets[0])
        patch_app(targets[1])
        patch_shell(ROOT/'src/components/layout/AppShell.tsx')
    except (ValueError, AssertionError, OSError) as exc:
        print('[ERROR]', exc)
        print('Existing files saved before an error are backed up with .teamroute.bak.')
        return 1
    print('Done. Start/reload Vite and visit / then /team-root-maker.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
