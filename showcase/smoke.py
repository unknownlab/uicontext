"""Exercise the unpacked executable without Bun, project files or a login shell."""
import fcntl
import os
import pty
import re
import select
import signal
import struct
import sys
import tempfile
import termios
import time

binary = os.path.abspath(sys.argv[1])
with tempfile.TemporaryDirectory() as home:
    pid, fd = pty.fork()
    if not pid:
        os.chdir(home)
        os.execve(binary, [binary], dict(HOME=home, TERM='xterm-256color', PATH='/usr/bin:/bin', LANG='en_US.UTF-8'))

    def resize(width):
        fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', 20, width, 0, 0))

    def expect(text, key=b''):
        if key:
            os.write(fd, key)
        data = b''
        end = time.monotonic() + 6
        while time.monotonic() < end:
            if not select.select([fd], [], [], 0.1)[0]:
                continue
            try:
                chunk = os.read(fd, 65536)
            except OSError:
                break
            if not chunk:
                break
            data += chunk
            visible = re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]', b'', data)
            if text in (data if text.startswith(b'\x1b') else visible):
                return
        raise AssertionError((text, data[-1200:]))

    try:
        resize(80)
        expect(b'Showcase')
        expect(b'Weekly digest', b'\r')
        expect(b'Enabled', b' ')
        resize(32)
        expect(b'Disabled', b'r')
        expect(b'Search', b'\x1b')
        expect(b'No results', b'/zzz')
        expect(b'Controls', b'\x1b')
        expect(b'dark', b't')
        expect(b'Include archived', b'\x1b[B\r')
        expect(b'Enabled', b' ')
        expect(b'Search', b'\x1b')
        expect(b'Add one', b'\x1b[B\r')
        expect(b'1', b' ')
        expect(b'\x1b[?1049l', b'q')
        for _ in range(120):
            if select.select([fd], [], [], 0)[0]:
                try:
                    os.read(fd, 65536)
                except OSError:
                    pass
            child, status = os.waitpid(pid, os.WNOHANG)
            if child:
                pid = None
                assert status == 0, status
                print('PTY smoke passed')
                break
            time.sleep(0.05)
        else:
            raise TimeoutError('quit')
    finally:
        if pid:
            os.kill(pid, signal.SIGKILL)
            os.waitpid(pid, 0)
        os.close(fd)
