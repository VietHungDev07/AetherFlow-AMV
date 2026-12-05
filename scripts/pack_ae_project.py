"""
AetherFlow-AMV — Absolute-Path-Preserving After Effects Project Archiver & Verifier

Audits every binary `"fullpath"` reference inside an Adobe After Effects `.aep` file,
verifies zero missing or outside-root assets, bundles all referenced footage + optional
auxiliary folders (AE_Build, Analysis, Stone, Fonts synced with user-installed TTFs),
generates restore/verification PowerShell scripts inside the ZIP, and validates CRC
integrity via `zipfile.testzip()`.

Usage:
    python scripts/pack_ae_project.py ^
        --aep C:\\DevLock\\Sources\\REVideo\\HateYou-NV\\HateYou_NV_0-21s_AE2026.aep ^
        --out C:\\DevLock\\Sources\\REVideo\\HateYou_NV_AE2026_FullArchive.zip ^
        --extra-dirs AE_Build Analysis Stone Fonts ^
        --sync-windows-fonts
"""

import argparse
import os
import re
import sys
import zipfile
from datetime import datetime


def extract_aep_fullpaths(aep_path: str):
    """Parse all binary JSON/Alas `"fullpath"` strings referenced inside an `.aep` file."""
    with open(aep_path, "rb") as fh:
        data = fh.read()
    pat = re.compile(rb'"fullpath"\s*:\s*"([^"]+)"')
    paths = set()
    for match in pat.finditer(data):
        raw = match.group(1).decode("utf-8", errors="replace").replace("\\\\", "\\")
        paths.add(raw)
    return sorted(paths)


def find_jsx_fonts(project_root: str):
    """Scan AE_Build/*.jsx scripts for `font: "..."` declarations."""
    fonts = set()
    build_dir = os.path.join(project_root, "AE_Build")
    if not os.path.isdir(build_dir):
        return []
    for fname in os.listdir(build_dir):
        if fname.lower().endswith(".jsx"):
            fpath = os.path.join(build_dir, fname)
            with open(fpath, "r", encoding="utf-8", errors="ignore") as fh:
                txt = fh.read()
            for m in re.findall(r'font\s*:\s*"([^"]+)"', txt):
                fonts.add(m)
    return sorted(fonts)


def build_restore_readme(project_name: str, project_root: str, aep_name: str,
                         ref_files: list, font_names: list, jsx_fonts: list) -> str:
    parent_dir = os.path.dirname(project_root.rstrip("\\/"))
    lines = [
        f"======================================================================",
        f"  AetherFlow-AMV — Absolute-Path Project Archive ({project_name})",
        f"  Archived: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"======================================================================",
        f"",
        f"1. EXACT EXTRACT PATH (100% Absolute-Path Match):",
        f"   Extract this ZIP directly into:",
        f"     {parent_dir}\\",
        f"",
        f"   So that the project file lands at:",
        f"     {os.path.join(project_root, aep_name)}",
        f"",
        f"   (After Effects also resolves relative paths automatically if moved,",
        f"    but extracting to the exact path above guarantees 1:1 absolute",
        f"    path compatibility with all AE_Build/*.jsx rebuild scripts too.)",
        f"",
        f"2. VERIFY ALL {len(ref_files)} FOOTAGE PATHS AFTER EXTRACTING:",
        f"   Right-click -> Run with PowerShell (or run in terminal):",
        f"     powershell -ExecutionPolicy Bypass -File \"{os.path.join(project_root, 'verify_paths.ps1')}\"",
        f"",
        f"3. INSTALL BUNDLED FONTS ON A FRESH WINDOWS PC ({len(font_names)} TTF files):",
        f"     powershell -ExecutionPolicy Bypass -File \"{os.path.join(project_root, 'install_fonts.ps1')}\"",
        f"",
        f"4. FONTS USED IN PROJECT JSX:",
        f"   {', '.join(jsx_fonts) if jsx_fonts else '(see Fonts/ folder)'}",
        f"",
        f"5. OPEN IN ADOBE AFTER EFFECTS 2026:",
        f"   Double-click {aep_name} -> Main Comp: MAIN_HateYou_0-21s (1920x1080, 60fps, 16-bit).",
        f"   Expected status: 0 missing footage, 0 expression errors.",
        f"",
    ]
    return "\n".join(lines)


def build_verify_ps1(ref_files: list, aep_abs_path: str) -> str:
    escaped = [p.replace("'", "''") for p in ref_files]
    items_block = ",\n".join(f"  '{p}'" for p in escaped)
    aep_esc = aep_abs_path.replace("'", "''")
    return f"""$ErrorActionPreference = 'Stop'
$aep = '{aep_esc}'
$required = @(
{items_block}
)
$missing = @()
if (-not (Test-Path -LiteralPath $aep)) {{ $missing += $aep }}
foreach ($p in $required) {{
  if (-not (Test-Path -LiteralPath $p)) {{ $missing += $p }}
}}
if ($missing.Count -eq 0) {{
  Write-Host ("OK: AEP + all " + $required.Count + "/" + $required.Count + " absolute paths verified!") -ForegroundColor Green
}} else {{
  Write-Host ("MISSING " + $missing.Count + " files:") -ForegroundColor Red
  $missing | ForEach-Object {{ Write-Host ("  - " + $_) -ForegroundColor Yellow }}
  exit 1
}}
"""


def build_install_fonts_ps1() -> str:
    return """$ErrorActionPreference = 'Stop'
$srcDir = Join-Path $PSScriptRoot 'Fonts'
$dstDir = Join-Path $env:LOCALAPPDATA 'Microsoft\\Windows\\Fonts'
if (-not (Test-Path $dstDir)) { New-Item -ItemType Directory -Path $dstDir -Force | Out-Null }
$regPath = 'HKCU:\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts'
$installed = 0
Get-ChildItem $srcDir -Filter *.ttf | ForEach-Object {
  $target = Join-Path $dstDir $_.Name
  if (-not (Test-Path $target)) {
    Copy-Item $_.FullName $target -Force
  }
  $regName = ($_.BaseName + ' (TrueType)')
  New-ItemProperty -Path $regPath -Name $regName -Value $target -PropertyType String -Force | Out-Null
  $installed++
}
Write-Host ("Installed/registered " + $installed + " TTF fonts into user Fonts. Restart After Effects to load them.") -ForegroundColor Green
"""


def pack_project(aep_path: str, out_zip: str, extra_dirs: list, sync_windows_fonts: bool,
                 include_extra_files: list = None):
    aep_path = os.path.abspath(aep_path)
    if not os.path.isfile(aep_path):
        raise FileNotFoundError(f"AEP file not found: {aep_path}")

    project_root = os.path.dirname(aep_path)
    project_name = os.path.basename(project_root)
    aep_name = os.path.basename(aep_path)
    norm_root = os.path.normcase(os.path.abspath(project_root)) + os.sep

    raw_paths = extract_aep_fullpaths(aep_path)
    ref_files = []
    ref_dirs = []
    outside_root = []
    missing = []

    for p in raw_paths:
        p_norm = os.path.normcase(os.path.abspath(p))
        if not os.path.exists(p):
            missing.append(p)
            continue
        if not p_norm.startswith(norm_root) and p_norm != norm_root.rstrip(os.sep):
            outside_root.append(p)
            continue
        if os.path.isfile(p):
            ref_files.append(p)
        elif os.path.isdir(p):
            ref_dirs.append(p)

    if missing:
        raise RuntimeError(f"Aborting archive: {len(missing)} referenced files are missing:\n" + "\n".join(missing))
    if outside_root:
        raise RuntimeError(
            f"Aborting archive: {len(outside_root)} referenced files live outside {project_root}:\n"
            + "\n".join(outside_root)
        )

    # Collect unique (abs_src_path -> zip_arcname) mappings preserving exact HateYou-NV/... structure
    entries = {}

    def add_file(src_path: str, rel_inside_project: str):
        arc = f"{project_name}/{rel_inside_project}".replace("\\", "/")
        entries[arc] = src_path

    # 1. Core AEP + all referenced footage files
    add_file(aep_path, aep_name)
    for fpath in ref_files:
        rel = os.path.relpath(fpath, project_root)
        add_file(fpath, rel)

    # 2. Extra directories (AE_Build, Analysis, Stone, Fonts, etc.)
    for dname in (extra_dirs or []):
        dpath = os.path.join(project_root, dname)
        if not os.path.isdir(dpath):
            continue
        for r, _, files in os.walk(dpath):
            for fn in files:
                fp = os.path.join(r, fn)
                rel = os.path.relpath(fp, project_root)
                add_file(fp, rel)

    # 3. Optional extra top-level files (e.g. README_handoff.md)
    for ef in (include_extra_files or []):
        ep = os.path.join(project_root, ef)
        if os.path.isfile(ep):
            add_file(ep, ef)

    # 4. Optionally sync any user-installed TTF fonts from %LOCALAPPDATA%\Microsoft\Windows\Fonts into Fonts/
    bundled_fonts = set()
    for arc in list(entries.keys()):
        if arc.lower().startswith(f"{project_name.lower()}/fonts/") and arc.lower().endswith(".ttf"):
            bundled_fonts.add(os.path.basename(arc).lower())

    synced_font_count = 0
    if sync_windows_fonts:
        win_fonts_dir = os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "Windows", "Fonts")
        if os.path.isdir(win_fonts_dir):
            for fn in sorted(os.listdir(win_fonts_dir)):
                if fn.lower().endswith(".ttf") and fn.lower() not in bundled_fonts:
                    add_file(os.path.join(win_fonts_dir, fn), os.path.join("Fonts", fn))
                    bundled_fonts.add(fn.lower())
                    synced_font_count += 1

    jsx_fonts = find_jsx_fonts(project_root)
    all_font_names = sorted(
        os.path.basename(a) for a in entries.keys()
        if a.lower().startswith(f"{project_name.lower()}/fonts/") and a.lower().endswith(".ttf")
    )

    out_zip = os.path.abspath(out_zip)
    os.makedirs(os.path.dirname(out_zip), exist_ok=True)
    if os.path.exists(out_zip):
        os.remove(out_zip)

    raw_bytes = 0
    with zipfile.ZipFile(out_zip, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for arc in sorted(entries.keys()):
            src = entries[arc]
            raw_bytes += os.path.getsize(src)
            zf.write(src, arcname=arc)

        # Ensure referenced empty output directories (e.g. Renders/) exist upon extraction
        for dpath in ref_dirs:
            rel_d = os.path.relpath(dpath, project_root).replace("\\", "/").strip("/")
            if rel_d and rel_d != ".":
                zf.writestr(f"{project_name}/{rel_d}/", "")

        # Write helper docs & verification scripts inside project root of ZIP
        zf.writestr(
            f"{project_name}/RESTORE_AND_RUN.txt",
            build_restore_readme(project_name, project_root, aep_name, ref_files, all_font_names, jsx_fonts),
        )
        zf.writestr(f"{project_name}/verify_paths.ps1", build_verify_ps1(ref_files, aep_path))
        zf.writestr(f"{project_name}/install_fonts.ps1", build_install_fonts_ps1())

    # Mandatory CRC + manifest integrity verification!
    with zipfile.ZipFile(out_zip, "r") as zf:
        bad = zf.testzip()
        if bad is not None:
            raise RuntimeError(f"ZIP CRC verification FAILED at entry: {bad}")
        names_lower = {n.lower() for n in zf.namelist()}
        missing_in_zip = []
        for fpath in [aep_path] + ref_files:
            rel = os.path.relpath(fpath, project_root).replace("\\", "/")
            expected = f"{project_name}/{rel}".lower()
            if expected not in names_lower:
                missing_in_zip.append(expected)
        if missing_in_zip:
            raise RuntimeError(f"ZIP manifest verification FAILED, missing {len(missing_in_zip)} refs!")
        total_entries = len(zf.namelist())

    zip_bytes = os.path.getsize(out_zip)
    print(f"ARCHIVE OK: {out_zip}")
    print(f"  Referenced AEP files verified : {len(ref_files)}/{len(ref_files)} (0 missing, 0 outside root)")
    print(f"  Total ZIP entries             : {total_entries} (incl. {len(all_font_names)} TTF fonts, +{synced_font_count} synced)")
    print(f"  Uncompressed -> Compressed    : {raw_bytes/1048576:.2f} MB -> {zip_bytes/1048576:.2f} MB")
    print(f"  CRC testzip()                 : PASS (None)")


def main():
    ap = argparse.ArgumentParser(description="Pack an After Effects .aep project preserving 100% absolute paths.")
    ap.add_argument("--aep", required=True, help="Absolute path to the .aep file")
    ap.add_argument("--out", required=True, help="Output .zip archive path")
    ap.add_argument("--extra-dirs", nargs="*", default=["AE_Build", "Analysis", "Stone", "Fonts"],
                    help="Extra project subfolders to include alongside AEP-referenced footage")
    ap.add_argument("--extra-files", nargs="*", default=["Asset_Generation_Brief.md", "README_handoff.md"],
                    help="Optional extra top-level files to include if present")
    ap.add_argument("--sync-windows-fonts", action="store_true",
                    help="Also bundle user-installed TTF fonts from %%LOCALAPPDATA%%\\Microsoft\\Windows\\Fonts into Fonts/")
    args = ap.parse_args()
    pack_project(args.aep, args.out, args.extra_dirs, args.sync_windows_fonts, args.extra_files)


if __name__ == "__main__":
    main()
