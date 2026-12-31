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
        raise AssertionError((text, b' '.join(re.sub(rb'\x1b\[[0-?]*[ -/]*[@-~]', b'', data).split())[-1000:]))

    try:
        resize(80)
        expect(b'Showcase')
        expect(b'Weekly digest', b'\r')
        expect(b'Enabled', b' ')
        resize(32)
        expect(b'Disabled', b'r')
        expect(b'Search', b'\x1b')
        expect(b'No results', b'/zzz')
        expect(b'Primitives', b'\x1b')
        expect(b'dark', b't')
        expect(b'Include archived', b'\x1b[B\r')
        expect(b'Enabled', b' ')
        expect(b'Search', b'\x1b')
        expect(b'Add one', b'\x1b[B\r')
        expect(b'1', b' ')
        expect(b'Search', b'\x1b')
        down = b'\x1b[B'
        expect(b'Check contrast', down + b'\r')
        expect(b'No records', b'/zzz')
        expect(b'Test keyboard', b'\x1b')
        expect(b'active', b'/active')
        expect(b'Draft', b'\r\r')
        expect(b'Title', b'\r')
        resize(80)
        expect(b'qa', b'qa')
        expect(b'Draft', b'\r')
        expect(b'Cancel', down + b'\r')
        expect(b'qa', b'\x1b')
        expect(b'Cancel', b'\r')
        expect(b'Draft', b'3')
        expect(b'Done', down + b'\r')
        expect(b'Draft', b'\x1b')
        resize(32)
        expect(b'Local save failed', down + b'\r')
        expect(b'Done', b'\r')
        expect(b'Test keyboardqa', b'\r')
        expect(b'Find', b'\x1b')
        expect(b'Check contrast', b'r')
        expect(b'N1', down * 3 + b'\r')
        expect(b'N1.txt', down * 2 + b'\r')
        expect(b'Status: Open', b'\r')
        expect(b'Save record', b'\x1b')
        expect(b'save failed', down + b'\r')
        expect(b'Undo change', b'\r')
        expect(b'Draft', b'\r')
        expect(b'Delete record?', down * 4 + b'\r')
        expect(b'Undo change', down + b'\r')
        expect(b'New task', down * 4 + b'\r')
        right = b'\x1b[C'
        for label, arrow, result in [(b'score', right, b'\xe2\x98\x85'), (b'livery', down, b'Express'), (b'riod', right, b'Week')]:
            expect(b'Primitives', b'\x1b')
            expect(label, down + b'\r')
            expect(result, arrow + b'\r')
        expect(b'i install', b'\x1b')
        resize(80)
        expect(b'Primitives', right)
        expect(b'All', b'\x1b[D')
        expect(b'shadcn', b'i')
        expect(b'Search', b'\x1b')
        for _ in range(7):
            expect(b'>', down)
        expect(b'Check contrast', b'\r')
        expect(b'C3', right * 2 + b'\r')
        expect(b'Search', b'\x1b')
        expect(b'Order:', down + b'\r')
        expect(b'Title', b'\r')
        expect(b'i install', b'\x1b')
        expect(b'Nobody', down + b'\r')
        expect(b'Design', down + b'\r')
        expect(b'i install', b'\x1b')
        expect(b'30 minutes', down + b'\r')
        expect(b'25', b'\r')
        expect(b'i install', b'\x1b')
        expect(b'Enter name', down + b'\r')
        expect(b'Reviewer', b'\r')
        expect(b'sam', b'sam')
        expect(b'priority', b'\r')
        expect(b'Priority', b'2')
        expect(b'Review minutes', b'3')
        expect(b'i install', b'\x1b')
        expect(b'Review date', down + b'\r')
        expect(b'window', b'2')
        expect(b'Start', b'3')
        expect(b'i install', b'\x1b')
        expect(b'Delete task', down + b'\r')
        expect(b'Cancel', b'\r')
        expect(b'Delete task', b'\x1b')
        expect(b'Cancel', b'\r')
        expect(b'Undo', down + b'\r')
        expect(b'Check contrast', b'\r')
        expect(b'i install', b'\x1b')
        expect(b'Select all', down + b'\r')
        expect(b'A1, B2, C3', down + b'\r')
        expect(b'i install', b'\x1b')
        expect(b'Brightwater', down + b'\r')
        expect(b'selected', b'x')
        expect(b'New record', b'n')
        expect(b'company', b'company')
        expect(b'find', b'\x1b')
        expect(b'Avery', b'\t')
        expect(b'Search', b'\x02')
        resize(120)
        expect(b'Issues', down + b'\r')
        expect(b'ENG-12', b'\r')
        expect(b'\x1b[?25h', b'\t')
        expect(b'hello', b'hello')
        expect(b'Nothing blocks', b'\r')
        expect(b'Commands', b'\x0b')
        expect(b'Todo', b'\r')
        expect(b'ENG-12', b'\r')
        expect(b'Recent', b'\x0b')
        expect(b'Clear the conversation', b'clear')
        expect(b'No messages yet', b'\r')
        expect(b'Search', b'\x02')
        expect(b'Overview', down + b'\r')
        expect(b'At risk', down + b'\r')
        resize(32)
        expect(b'Search', b'\x02')
        expect(b'Check contrast', down + b'\r')
        expect(b'Related: Test keyboard', b'\r')
        expect(b'Review labels', b'\r')
        resize(80)
        expect(b'contrast')
        expect(b'Test keyboard', b'\x1b')
        expect(b'i install', b'\x1b')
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
