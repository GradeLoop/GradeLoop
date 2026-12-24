"""Check that GradeLoop's local server answers only requests addressed to this computer (the Host check, ruling E114).

    python tests/check_host.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: every step; the check covers the three starters' servers. Invariants: 1 and 2 (names and answers stay on the computer).

Why: the server listens on 127.0.0.1 only, but a website open in the same browser can point a name of its own at 127.0.0.1
(DNS rebinding) and so reach it. Such a request carries the website's name in its Host header, so a request with any other
Host than 127.0.0.1:8765 or localhost:8765 gets 403 with an empty body.

How: each starter runs in a temporary folder with an empty list of libraries, one page of its own and no browser; the test
sends it plain requests on port 8765 and reads what comes back. start_GradeLoop.sh and start_GradeLoop.command run where
there is a sh, start_GradeLoop.ps1 where there is a PowerShell; the test names each starter that ran and each that did not.
The planted fault: each starter runs again with its Host check taken out, and the same requests must then fail the test.
No GradeLoop may be running (the port is the one it uses). It ends with PASS (exit 0) or FAIL (exit 1).
"""
import os
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8765
PAGE = b"<!doctype html><title>check_host</title>GradeLoop check_host\n"
WINDOWS = os.name == "nt"
GOOD, OTHER = "127.0.0.1:8765", "example.com"

# (what is sent, method, path, the Host lines, the status expected; None: any refusal but 200, as before the check)
CASES = [
    ("Host 127.0.0.1:8765", "GET", "/index.html", [GOOD], 200),
    ("Host localhost:8765", "GET", "/index.html", ["localhost:8765"], 200),
    ("Host LocalHost:8765", "GET", "/index.html", ["LocalHost:8765"], 200),
    ("the right Host, HEAD", "HEAD", "/index.html", [GOOD], 200),
    ("the right Host, POST: refused as before", "POST", "/index.html", [GOOD], None),
    ("Host example.com", "GET", "/index.html", [OTHER], 403),
    ("Host example.com:8765", "GET", "/index.html", ["example.com:8765"], 403),
    ("Host 127.0.0.1:8765.example.com", "GET", "/index.html", ["127.0.0.1:8765.example.com"], 403),
    ("Host 127.0.0.1, no port", "GET", "/index.html", ["127.0.0.1"], 403),
    ("Host localhost, no port", "GET", "/index.html", ["localhost"], 403),
    ("Host 127.0.0.1:80", "GET", "/index.html", ["127.0.0.1:80"], 403),
    ("no Host", "GET", "/index.html", [], 403),
    ("an empty Host", "GET", "/index.html", [""], 403),
    ("two Hosts, the right one first", "GET", "/index.html", [GOOD, OTHER], 403),
    ("two Hosts, the right one last", "GET", "/index.html", [OTHER, GOOD], 403),
    ("Host example.com, HEAD", "HEAD", "/index.html", [OTHER], 403),
    ("Host example.com, POST", "POST", "/index.html", [OTHER], 403),
    ("Host example.com, a file that does not exist", "GET", "/no_such_file", [OTHER], 403),
    ("Host example.com, /__gradeloop", "GET", "/__gradeloop", [OTHER], 403),
]


def ask(method, path, hosts):
    """One request, as written; back: the status and the body."""
    with socket.create_connection(("127.0.0.1", PORT), timeout=15) as s:
        s.sendall(("%s %s HTTP/1.1\r\n" % (method, path) + "".join("Host: %s\r\n" % h for h in hosts) + "Connection: close\r\n\r\n").encode("ascii"))
        data = b""
        try:
            while True:
                b = s.recv(65536)
                if not b:
                    break
                data += b
        except ConnectionResetError:
            pass
    head, _, body = data.partition(b"\r\n\r\n")
    lines = head.decode("latin-1").split("\r\n")
    length = [x.split(":", 1)[1].strip() for x in lines[1:] if x.lower().startswith("content-length:")]
    return int(lines[0].split(" ")[1]) if len(lines[0].split(" ")) > 1 else 0, body, length


def busy():
    try:
        socket.create_connection(("127.0.0.1", PORT), timeout=2).close()
        return True
    except OSError:
        return False


def wrong():
    """Every case the running server gets wrong."""
    out = []
    for what, method, path, hosts, want in CASES:
        try:
            status, body, length = ask(method, path, hosts)
        except Exception as e:  # noqa: BLE001 (report every failure plainly)
            out.append("%s: %s" % (what, e))
            continue
        if want == 200:
            good = status == 200 and body == (b"" if method == "HEAD" else PAGE)
        elif want == 403:
            good = status == 403 and body == b"" and length == ["0"]
        else:
            good = status >= 400 and status != 403 and PAGE not in body
        if not good:
            out.append("%s: %s, %d bytes" % (what, status, len(body)))
    return out


def run(starter, command, change=None):
    """The starter, in a folder of its own; back: what it gets wrong, or why it did not run."""
    tmp = tempfile.mkdtemp(prefix="gradeloop_host_")
    p = None
    try:
        with open(os.path.join(ROOT, starter), "rb") as f:
            text = f.read()
        if change:
            assert text.count(change[0]) == 1, "the planted fault finds no Host check in " + starter
            text = text.replace(change[0], change[1])
        for name, data in ((starter, text), ("lib_sources.json", b"[]\n"), ("index.html", PAGE)):
            with open(os.path.join(tmp, name), "wb") as f:
                f.write(data)
        shutil.copy(os.path.join(ROOT, "get_libraries.py"), tmp)
        # the Mac and Linux starters open the browser with one of these: here they open nothing
        os.mkdir(os.path.join(tmp, "bin"))
        for n in ("open", "xdg-open"):
            with open(os.path.join(tmp, "bin", n), "w", newline="\n") as f:
                f.write("#!/bin/sh\nexit 0\n")
            os.chmod(os.path.join(tmp, "bin", n), 0o755)
        env = dict(os.environ, GRADELOOP_NO_BROWSER="1", PATH=os.path.join(tmp, "bin") + os.pathsep + os.environ.get("PATH", ""))
        p = subprocess.Popen(command + [os.path.join(tmp, starter)], cwd=tmp, env=env, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
                             stderr=subprocess.DEVNULL, **({} if WINDOWS else {"start_new_session": True}))
        end = time.time() + 60
        while not busy():
            if p.poll() is not None or time.time() > end:
                return ["the server did not start"]
            time.sleep(0.2)
        return wrong()
    finally:
        if p is not None:
            if WINDOWS:
                subprocess.run(["taskkill", "/F", "/T", "/PID", str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                try:
                    os.killpg(p.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
            p.wait()
            end = time.time() + 15
            while busy() and time.time() < end:
                time.sleep(0.2)
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    if busy():
        print("Port %d is in use: close GradeLoop, then run this again. Nothing was checked." % PORT)
        return 2
    sh = None if WINDOWS else shutil.which("sh")
    ps = shutil.which("powershell") or shutil.which("pwsh")
    py = (b"def parse_request(self):", b"def parse_request_taken_out(self):")
    starters = [("start_GradeLoop.sh", [sh] if sh else None, "sh", py), ("start_GradeLoop.command", [sh] if sh else None, "sh", py),
                ("start_GradeLoop.ps1", [ps, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File"] if ps else None, "PowerShell", (b"if (-not $hostOk)", b"if ($false)"))]
    ok, ran, not_ran = True, [], []
    for name, command, needs, fault in starters:
        if not command:
            not_ran.append("%s (no %s on this machine)" % (name, needs))
            continue
        ran.append(name)
        bad = run(name, command)
        print(("PASS  " if not bad else "FAIL  ") + "%s: %d requests; served only when addressed to 127.0.0.1:8765 or localhost:8765, else 403 with an empty body" % (name, len(CASES))
              + ("" if not bad else "  (" + "; ".join(bad) + ")"))
        planted = run(name, command, fault)
        caught = sum(1 for b in planted if b.startswith(("Host ", "no Host", "an empty Host", "two Hosts"))) >= 10
        print(("PASS  " if caught else "FAIL  ") + "%s: with its Host check taken out, the same requests fail" % name + ("" if caught else "  (%s)" % planted))
        ok = ok and not bad and caught
    print("\nStarters that ran: " + (", ".join(ran) or "none"))
    print("Starters that did not run here: " + ("; ".join(not_ran) or "none"))
    ok = ok and bool(ran)
    print("\nPASS" if ok else "\nFAIL")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
