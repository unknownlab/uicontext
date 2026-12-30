"""Build and exercise an internal OpenTUI archive on its target runner."""
import hashlib
import platform
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'showcase/dist'
out.mkdir(exist_ok=True)
cross = '--windows-probe' in sys.argv
if cross:
    sys.argv.remove('--windows-probe')
version = sys.argv[1] if len(sys.argv) > 1 else '0.1.0-dev'
if not re.fullmatch(r'\d+\.\d+\.\d+(-dev)?', version):
    raise ValueError(version)
os_name, arch, package = {
    ('Darwin', 'arm64'): ('macos', 'arm64', 'darwin-arm64'),
    ('Linux', 'x86_64'): ('linux', 'x64', 'linux-x64'),
    ('Windows', 'AMD64'): ('windows', 'x64', 'win32-x64'),
}[('Windows', 'AMD64') if cross else (platform.system(), platform.machine())]
name = 'uicontext-showcase' + ('.exe' if os_name == 'windows' else '')
archive = out / f'uicontext-showcase-{version}-tui-{os_name}-{arch}.zip'
with tempfile.TemporaryDirectory() as work:
    stage = Path(work) / 'stage'
    stage.mkdir()
    flags = ['--target=bun-windows-x64'] if cross else []
    subprocess.run(['bun', 'build', '--compile', '--no-compile-autoload-dotenv', '--no-compile-autoload-bunfig',
                    *flags, 'showcase/tui.ts', '--outfile', str(stage / name)], cwd=root, check=True)
    if os_name == 'windows':
        dll = root / 'node_modules/@opentui/core-win32-x64/opentui.dll'
        if dll.read_bytes() not in (stage / name).read_bytes():
            raise ValueError('Missing embedded OpenTUI DLL')
    shutil.copy(root / 'LICENSE', stage)
    for module in ('effect', '@effect/ui-opentui', '@opentui/core', '@opentui/core-' + package):
        source = root / 'node_modules' / module
        dest = stage / 'notices' / module
        dest.mkdir(parents=True)
        for pattern in ('LICENSE*', 'PATENTS*', 'AUTHORS*', '*SOURCE*'):
            for path in source.glob(pattern):
                shutil.copy(path, dest)
        if not any(dest.iterdir()):
            raise FileNotFoundError(module)
    with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        for path in sorted(stage.rglob('*')):
            if path.is_file():
                z.write(path, path.relative_to(stage))
    shutil.rmtree(stage)
    with zipfile.ZipFile(archive) as z:
        if z.testzip() is not None:
            raise ValueError('Bad ZIP')
        z.extractall(work)
    binary = Path(work) / name
    binary.chmod(0o755)
    if os_name != 'windows':
        subprocess.run([sys.executable, str(root / 'showcase/smoke.py'), str(binary)], check=True)
    else:
        print('Manual Windows Terminal interaction required')
print(hashlib.sha256(archive.read_bytes()).hexdigest(), archive.name)
