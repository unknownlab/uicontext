"""Describe a single internal build. No URL or publication claim before owner review."""
import hashlib
import json
import re
import subprocess
import sys
from pathlib import Path

asset = Path(sys.argv[1])
version = '0.1.0-dev'
match = re.fullmatch(r'uicontext-showcase-' + re.escape(version) + r'-(tui|desktop|native)-(macos|windows|linux|android)-(x64|arm64|universal)\.(zip|dmg|apk|AppImage)', asset.name)
if not match:
    raise ValueError(asset.name)
host, system, arch, ext = match.groups()
sha = hashlib.sha256(asset.read_bytes()).hexdigest()
source = subprocess.check_output(['git', 'rev-parse', 'HEAD'], text=True).strip()
dirty = bool(subprocess.check_output(['git', 'status', '--porcelain', '--', 'src', 'showcase', 'bun.lock', 'package.json']))
record = dict(schema=1, source=source, dirty=dirty, version=version, host=host, target=system,
              architecture=arch, format=ext, bytes=asset.stat().st_size, sha256=sha, filename=asset.name,
              signing='ad hoc' if system == 'macos' else 'unsigned', published=False, url=None,
              requirements={'native': 'Android API 24+; needs a signature before installation',
                            'desktop': 'Metal on Apple Silicon; minimum OS not verified',
                            'tui': 'Interactive UTF-8 terminal; minimum OS not verified'}[host])
asset.with_name('manifest.json').write_text(json.dumps(record, indent=2) + '\n')
sums = asset.with_name('SHA256SUMS')
sums.write_text(f'{sha}  {asset.name}\n')
asset.with_name('NOTES.md').write_text(f'# Internal Showcase {version} · {host} / {system} / {arch}\n\nOffline gallery with component search, work records, forms and templates. Not a public release.\n')
if hashlib.sha256(asset.read_bytes()).hexdigest() != sums.read_text().split()[0]:
    raise ValueError('Checksum mismatch')
print(sums.read_text(), end='')
