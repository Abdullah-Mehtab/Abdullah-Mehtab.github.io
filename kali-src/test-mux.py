# ABOUTME: Tests kali-term-mux inside the built image, with a pseudo-terminal standing in for the serial line: shells,
# ABOUTME: resize, exit, multi-frame saves, junk, password checks, file operations, polkit, who, the network switch, power and folders.
# Run: docker run --rm --platform linux/386 --hostname kali --cap-add SYS_ADMIN --cap-add SYS_NICE -v <repo>/kali-src:/src:ro kali-box python3 /src/test-mux.py
import hashlib
import json
import os
import pty
import re
import struct
import subprocess
import sys
import time
import zlib

MAGIC = 0xA5
OPEN, DATA, RESIZE, CLOSE, CLOSE_ALL, READY, SYNC, ZONE, EXITED, SYNCED = 1, 2, 3, 4, 5, 6, 7, 8, 9, 10
WRITE, WROTE, WRITE_END, AUTH, FILEOP, AUTHED, FILEDONE, POWER, REBOOT, WRITE_ACK, OPEN_APP = 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21
POLKIT_ASK, POLKIT_ANSWER, POLKIT_RETRY, POLKIT_DONE, REFRESH, NETWORK, LINK, LINKED = 22, 23, 24, 25, 26, 27, 28, 29
READ, FILE, LIST, LISTED = 30, 31, 32, 33
CHUNK = 2048

master, slave = pty.openpty()
os.set_blocking(master, False)
os.makedirs("/run/kali-box", exist_ok=True)
with open("/tmp/fake-ip", "w") as fake_ip:
    fake_ip.write('#!/bin/sh\necho "$@" >> /tmp/ip.log\n')
os.chmod("/tmp/fake-ip", 0o755)
mux = subprocess.Popen(
    ["python3", "/src/rootfs/usr/local/sbin/kali-term-mux"],
    env={**os.environ, "KALI_MUX_SERIAL": os.ttyname(slave), "KALI_MUX_LOG": "/tmp/mux.log",
         "KALI_MUX_BRIDGE": "/src/rootfs/usr/local/sbin/kali-web-bridge", "KALI_MUX_IP": "/tmp/fake-ip"},
)
buffer = bytearray()
output = {}
events = []
failures = []


def check(kind, ident, length):
    return (kind + ident + (length >> 8) + (length & 0xFF) + 0x5A) & 0xFF


def send(kind, ident, payload=b""):
    if isinstance(payload, str):
        payload = payload.encode()
    for start in range(0, max(len(payload), 1), CHUNK):
        part = payload[start:start + CHUNK]
        frame = memoryview(bytes([MAGIC, kind, ident]) + struct.pack(">H", len(part)) + bytes([check(kind, ident, len(part))]) + part)
        # The pseudo-terminal holds a few KB; when it is full, read the other way and try again.
        while frame:
            try:
                frame = frame[os.write(master, frame):]
            except BlockingIOError:
                pump(0.05)


def pump(seconds):
    end = time.time() + seconds
    while time.time() < end:
        try:
            buffer.extend(os.read(master, 65536))
        except BlockingIOError:
            time.sleep(0.05)
        while len(buffer) >= 6:
            if buffer[0] != MAGIC:
                del buffer[0]
                continue
            length = struct.unpack(">H", buffer[3:5])[0]
            if buffer[5] != check(buffer[1], buffer[2], length):
                del buffer[0]
                continue
            if len(buffer) < 6 + length:
                break
            kind, ident, payload = buffer[1], buffer[2], bytes(buffer[6:6 + length])
            del buffer[:6 + length]
            if kind == DATA:
                output[ident] = output.get(ident, "") + payload.decode("utf-8", "replace")
            else:
                events.append((kind, ident, payload))


def wait_for(label, test, seconds=20):
    end = time.time() + seconds
    while time.time() < end:
        pump(0.2)
        if test():
            print(f"ok   {label}")
            return True
    print(f"FAIL {label}")
    failures.append(label)
    return False


def strip_colours(text):
    # The prompt's own text, without the escape sequences that colour it.
    return re.sub(r"\x1b\[[0-9;?]*[a-zA-Z]", "", text)


def reply(kind, ident):
    return next((e[2] for e in events if e[0] == kind and e[1] == ident), None)


def save(ident, path, content, corrupt=False, as_root=False):
    # As kali/mux.js does: frames no more than 8 ahead of the box's acknowledgements, then the length and CRC-32.
    payload = path.encode() + b"\n" + content
    frames = [payload[i:i + CHUNK] for i in range(0, len(payload), CHUNK)]
    start = len([e for e in events if e[0] == WRITE_ACK and e[1] == ident])
    for n, part in enumerate(frames):
        if not wait_quiet(lambda: len([e for e in events if e[0] == WRITE_ACK and e[1] == ident]) - start >= n - 7, 20):
            failures.append(f"acknowledgements for save {ident}")
            return
        send(WRITE, ident, part)
    wait_quiet(lambda: len([e for e in events if e[0] == WRITE_ACK and e[1] == ident]) - start == len(frames), 20)
    crc = zlib.crc32(payload) ^ (1 if corrupt else 0)
    send(WRITE_END, ident, f"{len(payload)} {crc:x}" + (" root" if as_root else ""))


def wait_quiet(test, seconds):
    end = time.time() + seconds
    while time.time() < end:
        if test():
            return True
        pump(0.02)
    return False


def as_kali_answering(command, answers):
    # Runs a command as kali in a login shell, as a terminal would. When it brings up the Authenticate dialog, the
    # dialog is answered with each of answers in turn (a password, or None to cancel), as a visitor would retry after a
    # wrong one. Returns the output, the exit status, and what happened: ("ask", message), then "retry" or "done" after
    # each password.
    events.clear()
    proc = subprocess.Popen(["su", "-", "kali", "-c", f"zsh -c \"{command}\" 2>&1"], stdout=subprocess.PIPE, text=True)
    seen = []
    if answers and wait_quiet(lambda: any(e[0] == POLKIT_ASK for e in events), 20):
        ask = next(e for e in events if e[0] == POLKIT_ASK)
        seen.append(("ask", ask[2].decode()))
        for answer in answers:
            before = len(events)
            send(POLKIT_ANSWER, ask[1], "cancel" if answer is None else f"password\n{answer}")
            if answer is None:
                break
            wait_quiet(lambda: any(e[0] in (POLKIT_RETRY, POLKIT_DONE) and e[1] == ask[1] for e in events[before:]), 30)
            result = next((e for e in events[before:] if e[0] in (POLKIT_RETRY, POLKIT_DONE) and e[1] == ask[1]), None)
            seen.append("retry" if result and result[0] == POLKIT_RETRY else "done" if result else "no answer")
    try:
        out, _ = proc.communicate(timeout=60)
    except subprocess.TimeoutExpired:
        proc.kill()
        out = "(timed out)"
    return out, proc.returncode, seen


def expect(label, good, detail=""):
    print(("ok  " if good else "FAIL") + f" {label}" + ("" if good else f": {detail}"))
    if not good:
        failures.append(label)


try:
    wait_for("READY on start", lambda: any(e[0] == READY for e in events))
    # Junk with a stray marker byte must not swallow the next real frame.
    os.write(master, bytes([MAGIC, 2, 1, 0xFF, 0xFF, 0x00]) + b"noise")
    send(OPEN, 1, "120 40 shell\n\n")
    wait_for("after junk, shell 1 still opens and shows a Kali prompt", lambda: "34m$" in output.get(1, ""))
    send(DATA, 1, "stty size\r")
    wait_for("shell 1 is 40 rows by 120 columns", lambda: "40 120" in output.get(1, ""))
    send(RESIZE, 1, "100 30")
    send(DATA, 1, "stty size\r")
    wait_for("after resize it is 30 by 100", lambda: "30 100" in output.get(1, ""))
    send(DATA, 1, "echo user=$USER shell=$SHELL lang=$LANG\r")
    wait_for("shell 1 is kali in zsh with en_US.UTF-8", lambda: "user=kali shell=/usr/bin/zsh lang=en_US.UTF-8" in output.get(1, ""))
    send(DATA, 1, "echo session=$DISPLAY,$XDG_SESSION_TYPE,$XDG_CURRENT_DESKTOP,$DESKTOP_SESSION,$COLORTERM,$XDG_RUNTIME_DIR\r")
    wait_for("the shell has the desktop session's variables, as QTerminal's does",
             lambda: "session=:0,x11,XFCE,lightdm-xsession,truecolor,/run/user/1000" in output.get(1, ""))
    send(DATA, 1, "man -w ls; ls /usr/share/wordlists\r")
    wait_for("man finds ls, wordlists exist", lambda: "/usr/share/man/man1/ls.1" in output.get(1, "") and "dirb" in output.get(1, ""))
    send(DATA, 1, "exit\r")
    wait_for("exit ends shell 1", lambda: (EXITED, 1, b"") in events)

    send(OPEN, 2, "80 24 run\n\nwhoami")
    wait_for("menu launch shows the command and runs it", lambda: "$ whoami" in output.get(2, "") and "\nkali" in output.get(2, "").replace("\r", ""))
    wait_for("then leaves a shell", lambda: "34m$" in output.get(2, ""))
    # The shell a menu launch leaves must own its terminal, as any terminal's shell does: sudo asks for its password
    # there, and Ctrl+C stops the program that is running, not the terminal.
    def owns_terminal(ident, what):
        output[ident] = ""
        send(DATA, ident, "ps -o tty= -p $$\r")
        wait_for(f"{what}: the shell has a controlling terminal", lambda: "pts/" in output.get(ident, ""))
        send(DATA, ident, "sudo -k; sudo id -u\r")
        wait_for(f"{what}: sudo asks for the password in the terminal", lambda: "[sudo] password for kali:" in output.get(ident, ""))
        send(DATA, ident, "kali\r")
        wait_for(f"{what}: and runs as root once it is given", lambda: "\n0\r" in output.get(ident, ""))
        output[ident] = ""
        send(DATA, ident, "sleep 30; echo slept-''through\r")
        pump(1.5)
        send(DATA, ident, "\x03")
        send(DATA, ident, "echo still-''here\r")
        wait_for(f"{what}: Ctrl+C stops the program and leaves the shell", lambda: "\nstill-here" in output.get(ident, "").replace("\r", "")
                 and "slept-through" not in output.get(ident, "") and (EXITED, ident, b"") not in events)

    owns_terminal(2, "a menu launch")
    send(CLOSE, 2)
    send(OPEN, 4, "80 24 shell\n/home/kali/Desktop\n")
    wait_for("a terminal opened in Desktop starts there", lambda: "Desktop" in output.get(4, "") and "34m$" in output.get(4, ""))
    owns_terminal(4, "a terminal opened in a folder")
    send(CLOSE, 4)

    # Root Terminal (pkexec x-terminal-emulator): the page asks for the password in polkit's dialog first, so the
    # terminal is root's shell from its first line, with pkexec's variable naming who asked.
    send(OPEN, 7, "80 24 root\n\n")
    wait_for("a root terminal opens at root's prompt, asking nothing", lambda: "root㉿kali" in output.get(7, "") and "assword" not in output.get(7, ""))
    expect("and with no minimal-install message before the prompt, as on a desktop Kali", "Message from Kali developers" not in output.get(7, ""),
           output.get(7, "")[:300])
    send(DATA, 7, "echo uid=$(id -u) home=$HOME asked-by=$PKEXEC_UID display=$DISPLAY\r")
    wait_for("it is root, at home in /root, started for kali, in the desktop session",
             lambda: "\nuid=0 home=/root asked-by=1000 display=:0" in output.get(7, "").replace("\r", ""))
    send(DATA, 7, "exit\r")
    wait_for("exit ends the root terminal", lambda: (EXITED, 7, b"") in events)
    send(OPEN, 8, "80 24 root\n/etc\n")
    wait_for("a root terminal one of root's programs opens in a folder starts there", lambda: "(root㉿kali)-[/etc]" in strip_colours(output.get(8, "")))
    send(CLOSE, 8)

    for size in (5_000, 300_000):
        content = bytes((i * 7 + (MAGIC if i % 997 == 0 else 0)) % 256 for i in range(size))
        content = bytearray(content)
        for at in range(CHUNK - 1, size, CHUNK):
            content[at] = 10
        content = bytes(content)
        path = f"/home/kali/Documents/big-{size}.bin"
        ident = 21 if size < 100_000 else 22
        save(ident, path, content)
        wait_for(f"a {size} byte save is answered", lambda: reply(WROTE, ident) is not None, 60)
        with open(path, "rb") as saved:
            same = hashlib.sha256(saved.read()).digest() == hashlib.sha256(content).digest()
        print(("ok  " if same and reply(WROTE, ident) == b"" else "FAIL") + f" the {size} byte file is saved whole")
        if not same:
            failures.append(f"{size} byte save")
    save(8, "/etc/shadow", b"nope")
    wait_for("writing /etc/shadow is refused with the system's reason", lambda: reply(WROTE, 8) == b"Permission denied")
    save(23, "/home/kali/Documents/damaged.txt", b"x" * 9000, corrupt=True)
    wait_for("a save whose CRC does not match is refused and writes nothing",
             lambda: (reply(WROTE, 23) or b"").startswith(b"The file did not arrive whole")
             and not os.path.exists("/home/kali/Documents/damaged.txt"))

    # A big paste into a program that is not reading its input must not stop the other terminals.
    send(OPEN, 5, "80 24 shell\n\n")
    wait_for("shell 5 opens", lambda: "34m$" in output.get(5, ""))
    send(DATA, 5, "sleep 60\r")
    pump(1)
    send(DATA, 5, "a" * 200_000)
    send(OPEN, 6, "80 24 shell\n\n")
    wait_for("with 200 KB pasted into a busy terminal, a new terminal still opens", lambda: "34m$" in output.get(6, ""), 20)
    send(DATA, 6, "echo still-answering\r")
    wait_for("and answers", lambda: "\nstill-answering" in output.get(6, "").replace("\r", ""), 10)
    send(DATA, 5, "\x03")
    send(CLOSE, 5)
    send(CLOSE, 6)

    # Answers come as soon as the helper ends, not on the next pass of a one-second loop.
    slowest = 0
    for n in range(5):
        began = time.time()
        send(FILEOP, 50 + n, f"mkdir\n/home/kali/Documents/quick{n}")
        wait_quiet(lambda: reply(FILEDONE, 50 + n) is not None, 10)
        slowest = max(slowest, time.time() - began)
    print(("ok  " if slowest < 0.5 else "FAIL") + f" five file operations each answered in under 0.5 s (slowest {slowest:.2f} s)")
    if slowest >= 0.5:
        failures.append("answer speed")

    send(AUTH, 30, "kali\nwrong")
    wait_for("a wrong password is refused", lambda: reply(AUTHED, 30) not in (None, b""), 30)
    send(AUTH, 31, "kali\nkali")
    wait_for("the right password is accepted", lambda: reply(AUTHED, 31) == b"", 30)
    who = subprocess.run(["who"], capture_output=True, text=True).stdout
    expect("after the login, who lists the desktop session on seat0 and display :0",
           len(who.splitlines()) == 1 and who.split()[:2] == ["kali", "seat0"] and who.rstrip().endswith("(:0)"), who)
    send(AUTH, 33, "kali\nkali")
    wait_quiet(lambda: reply(AUTHED, 33) is not None, 30)
    who = subprocess.run(["who"], capture_output=True, text=True).stdout
    expect("unlocking the screen adds no second session", len(who.splitlines()) == 1, who)
    send(AUTH, 32, "nosuchuser\nx")
    wait_for("an unknown user gets the wrong-password answer, as PAM gives it", lambda: reply(AUTHED, 32) == b"Your password is incorrect. Please try again.", 30)

    docs = "/home/kali/Documents"
    send(FILEOP, 40, f"mkdir\n{docs}/folder")
    send(FILEOP, 41, f"touch\n{docs}/empty.txt")
    wait_for("new folder and new document", lambda: reply(FILEDONE, 40) == b"" and reply(FILEDONE, 41) == b"")
    send(FILEOP, 42, f"rename\n{docs}/empty.txt\n{docs}/renamed.txt")
    wait_for("rename", lambda: reply(FILEDONE, 42) == b"" and os.path.exists(f"{docs}/renamed.txt"))
    send(FILEOP, 43, f"trash\n{docs}/renamed.txt")
    wait_for("move to trash", lambda: reply(FILEDONE, 43) == b"" and os.path.exists("/home/kali/.local/share/Trash/files/renamed.txt")
             and os.path.exists("/home/kali/.local/share/Trash/info/renamed.txt.trashinfo"))
    trash = "/home/kali/.local/share/Trash"
    send(FILEOP, 46, f"restore\n{trash}/files/renamed.txt")
    wait_for("restore from the trash puts it back", lambda: reply(FILEDONE, 46) == b"" and os.path.exists(f"{docs}/renamed.txt")
             and not os.path.exists(f"{trash}/info/renamed.txt.trashinfo"))
    with open(f"{docs}/folder/inner.txt", "w") as inner:
        inner.write("inside")
    subprocess.run(["chown", "-R", "kali:kali", f"{docs}/folder"], check=True)
    send(FILEOP, 47, f"copy\n{docs}/folder\n{docs}/folder (copy 1)")
    wait_for("copy a folder with its contents", lambda: reply(FILEDONE, 47) == b""
             and open(f"{docs}/folder (copy 1)/inner.txt").read() == "inside")
    send(FILEOP, 48, f"copy\n{docs}/renamed.txt\n{docs}/folder/renamed.txt")
    wait_for("copy a file into a folder", lambda: reply(FILEDONE, 48) == b"" and os.path.exists(f"{docs}/folder/renamed.txt"))
    send(FILEOP, 49, f"move\n{docs}/renamed.txt\n{docs}/folder/renamed.txt")
    wait_for("a move onto an existing name is refused", lambda: reply(FILEDONE, 49) == b"File exists" and os.path.exists(f"{docs}/renamed.txt"))
    send(FILEOP, 60, f"move\n{docs}/renamed.txt\n{docs}/folder/renamed.txt\nreplace")
    wait_for("and done when replacing was chosen", lambda: reply(FILEDONE, 60) == b"" and not os.path.exists(f"{docs}/renamed.txt"))
    send(FILEOP, 61, f"copy\n{docs}/folder\n{docs}/folder/inside")
    wait_for("a folder is not copied into itself", lambda: reply(FILEDONE, 61) == b"Cannot copy a folder into itself")
    os.makedirs(f"{docs}/outer/outer", exist_ok=True)
    subprocess.run(["chown", "-R", "kali:kali", f"{docs}/outer"], check=True)
    send(FILEOP, 64, f"move\n{docs}/outer/outer\n{docs}/outer\nreplace")
    wait_for("replacing a folder with something inside it is refused and deletes nothing",
             lambda: reply(FILEDONE, 64) == b"Cannot replace a folder with something inside it" and os.path.isdir(f"{docs}/outer/outer"))
    subprocess.run(["rm", "-rf", f"{docs}/outer"], check=True)
    send(FILEOP, 62, f"trash\n{docs}/folder (copy 1)")
    # Each request runs in its own helper, so, as the page does, the next waits for the answer to the one before.
    wait_quiet(lambda: reply(FILEDONE, 62) is not None, 20)
    send(FILEOP, 63, "emptytrash\n")
    wait_for("empty the trash", lambda: reply(FILEDONE, 63) == b"" and not os.listdir(f"{trash}/files") and not os.listdir(f"{trash}/info"))
    send(FILEOP, 44, f"delete\n{docs}/folder")
    wait_for("delete", lambda: reply(FILEDONE, 44) == b"" and not os.path.exists(f"{docs}/folder"))
    send(FILEOP, 45, "mkdir\n/root/nope")
    wait_for("a folder kali may not write is refused", lambda: reply(FILEDONE, 45) == b"Permission denied")
    send(FILEOP, 65, f"link\n{docs}/quick0\n{docs}/link to quick0")
    wait_for("Make Link makes a symbolic link to the item", lambda: reply(FILEDONE, 65) == b""
             and os.readlink(f"{docs}/link to quick0") == f"{docs}/quick0" and os.lstat(f"{docs}/link to quick0").st_uid == 1000)
    send(FILEOP, 66, f"link\n{docs}/quick0\n{docs}/link to quick0")
    wait_for("a link onto a name already taken is refused", lambda: reply(FILEDONE, 66) == b"File exists")

    # Root's file manager: the same operations done as root, with root's own Trash.
    send(FILEOP, 67, "mkdir\n/root/made-by-root\n\nroot")
    wait_for("an operation marked root is done as root, where kali may not write",
             lambda: reply(FILEDONE, 67) == b"" and os.stat("/root/made-by-root").st_uid == 0)
    send(FILEOP, 68, "trash\n/root/made-by-root\n\nroot")
    wait_for("and its Trash is root's own, not kali's", lambda: reply(FILEDONE, 68) == b""
             and os.path.isdir("/root/.local/share/Trash/files/made-by-root") and not os.path.exists(f"{trash}/files/made-by-root"))
    send(FILEOP, 69, "emptytrash\n\n\nroot")
    wait_for("emptying it empties root's", lambda: reply(FILEDONE, 69) == b"" and not os.listdir("/root/.local/share/Trash/files"))

    # Files the page cannot read out of v86's filesystem (the folders kept in memory, /proc): read and listed here,
    # as the user who asks. An answer may span frames: "ok <length>" and a newline, then the bytes, or "error <reason>".
    def answer_of(kind, ident):
        parts = b"".join(e[2] for e in events if e[0] == kind and e[1] == ident)
        if not parts.startswith(b"ok "):
            return parts or None
        head, _, data = parts.partition(b"\n")
        return data if len(data) == int(head[3:]) else None

    def listing(ident):
        data = answer_of(LISTED, ident)
        return json.loads(data) if data and not data.startswith(b"error") else None

    big = bytes((i * 11 + (MAGIC if i % 613 == 0 else 0)) % 256 for i in range(70_000))
    with open("/tmp/in-memory.bin", "wb") as out:
        out.write(big)
    os.chown("/tmp/in-memory.bin", 1000, 1000)
    send(READ, 70, "/tmp/in-memory.bin\n")
    wait_for("a 70 KB file in /tmp is read back whole, over many frames", lambda: answer_of(FILE, 70) == big, 30)
    send(READ, 71, "/proc/version\n")
    wait_for("a file in /proc, whose size reads as nothing, is read to its end", lambda: (answer_of(FILE, 71) or b"").startswith(b"Linux version"))
    send(READ, 72, "/etc/shadow\n")
    wait_for("kali is refused a file only root may read, with the system's reason", lambda: answer_of(FILE, 72) == b"error Permission denied")
    send(READ, 73, "/etc/shadow\nroot")
    wait_for("root reads it", lambda: (answer_of(FILE, 73) or b"").startswith(b"root:"))
    send(READ, 74, "/tmp/no-such-file\n")
    wait_for("a file that is not there is an error, not an empty file", lambda: answer_of(FILE, 74) == b"error No such file or directory")
    os.mkfifo("/tmp/a-pipe")
    os.chmod("/tmp/a-pipe", 0o666)
    send(READ, 69, "/tmp/a-pipe\n")
    wait_for("a named pipe is refused at once, where opening it would wait for a writer for ever",
             lambda: answer_of(FILE, 69) == b"error Not a regular file")
    os.makedirs("/tmp/listed/inside", exist_ok=True)
    os.symlink("in-memory.bin", "/tmp/listed/a-link")
    os.makedirs("/tmp/closed", mode=0o700, exist_ok=True)
    send(LIST, 75, "/tmp/listed\n")
    wait_for("a folder in /tmp is listed with each item's kind, and a link's target",
             lambda: listing(75) and [e[0] for e in listing(75)["entries"]] == ["a-link", "inside"]
             and listing(75)["entries"][0][1] & 0o170000 == 0o120000 and listing(75)["entries"][0][6] == "in-memory.bin"
             and listing(75)["entries"][1][1] & 0o170000 == 0o040000 and listing(75)["self"][1] & 0o170000 == 0o040000)
    send(LIST, 76, "/tmp/closed\n")
    wait_for("a folder kali may not list comes back as there but closed, with the reason",
             lambda: listing(76) and listing(76)["entries"] == [] and listing(76).get("denied") == "Permission denied")
    send(LIST, 77, "/tmp/closed\nroot")
    wait_for("root lists it", lambda: listing(77) is not None and "denied" not in listing(77))
    send(LIST, 78, "/tmp/gone\n")
    wait_for("a folder that is not there is an error", lambda: answer_of(LISTED, 78) == b"error No such file or directory")
    # The Trash is in the home folder, on another filesystem than a file in memory: a plain rename cannot cross.
    os.makedirs("/dev/shm/other-filesystem", exist_ok=True)
    with open("/dev/shm/other-filesystem/note.txt", "w") as out:
        out.write("kept in memory\n")
    os.chown("/dev/shm/other-filesystem", 1000, 1000)
    os.chown("/dev/shm/other-filesystem/note.txt", 1000, 1000)
    send(FILEOP, 79, "trash\n/dev/shm/other-filesystem/note.txt")
    wait_for("a file on another filesystem than the Trash is moved to the Trash all the same", lambda: reply(FILEDONE, 79) == b""
             and not os.path.exists("/dev/shm/other-filesystem/note.txt") and open(f"{trash}/files/note.txt").read() == "kept in memory\n")
    send(FILEOP, 80, f"restore\n{trash}/files/note.txt")
    wait_for("and restored to where it came from", lambda: reply(FILEDONE, 80) == b"" and open("/dev/shm/other-filesystem/note.txt").read() == "kept in memory\n")

    send(SYNC, 9)
    wait_for("sync is answered", lambda: (SYNCED, 9, b"") in events)
    send(REFRESH, 10)
    # A container's /proc/sys is read-only, so here the answer may carry the reason; in v86 it is empty (the page test).
    wait_for("refresh (sync and drop the kernel's cached files) is answered", lambda: reply(SYNCED, 10) is not None)
    send(ZONE, 0, "Asia/Karachi")
    wait_for("time zone set", lambda: os.path.realpath("/etc/localtime").endswith("Asia/Karachi"))

    # The page's network switch: on points the nameserver at the gateway and every login at kali-web-bridge (through
    # pam_env, for su and sudo alike); off puts both back and leaves the file's other lines alone.
    with open("/etc/environment", "a") as out:
        out.write("KEPT_BY_TEST=yes\n")
    send(NETWORK, 0, "fetch")
    wait_for("network on: the nameserver is the gateway", lambda: open("/etc/resolv.conf").read() == "nameserver 10.0.2.2\n")
    login_proxy = subprocess.run(["su", "-", "kali", "-c", "echo $https_proxy $NODE_EXTRA_CA_CERTS"], capture_output=True, text=True).stdout.strip()
    expect("network on: a login has the bridge as its proxy and Node.js its CA", login_proxy
           == "http://127.0.0.1:3128 /usr/local/share/ca-certificates/kali-web-bridge.crt", login_proxy)
    sudo_proxy = subprocess.run(["su", "-", "kali", "-c", "echo kali | sudo -S -p '' sh -c 'echo $HTTPS_PROXY'"], capture_output=True, text=True).stdout.strip()
    expect("network on: sudo keeps the proxy too", sudo_proxy == "http://127.0.0.1:3128", sudo_proxy)
    # The bridge's CA is this machine's own, made when the network first comes on, and trusted system-wide.
    ca_key, ca_cert, bundle = "/etc/kali-web-bridge/ca.key", "/usr/local/share/ca-certificates/kali-web-bridge.crt", "/etc/ssl/certs/ca-certificates.crt"
    wait_for("network on: the machine makes its own CA, with a key only root can read",
             lambda: os.path.exists(ca_key) and oct(os.stat(ca_key).st_mode & 0o777) == "0o600", 60)
    pem = open(ca_cert).read()
    expect("network on: the CA is in the system's trusted list and linked as update-ca-certificates would",
           pem in open(bundle).read() and os.path.realpath("/etc/ssl/certs/kali-web-bridge.pem") == ca_cert)
    import ssl
    subjects = [dict(x[0] for x in c["subject"]).get("commonName") for c in ssl.create_default_context(cafile=bundle).get_ca_certs()]
    expect("network on: OpenSSL reads it from the system's list as a CA", "kali-web-bridge CA" in subjects, len(subjects))
    send(NETWORK, 0, "off")
    wait_for("network off: the nameserver refuses at once again", lambda: open("/etc/resolv.conf").read() == "nameserver 127.0.0.1\n")
    environment = open("/etc/environment").read()
    expect("network off: the proxy lines are gone and the others kept", "proxy" not in environment.lower()
           and "NODE_EXTRA_CA_CERTS" not in environment and "KEPT_BY_TEST=yes" in environment, environment)
    login_proxy = subprocess.run(["su", "-", "kali", "-c", "echo x$https_proxy"], capture_output=True, text=True).stdout.strip()
    expect("network off: a login has no proxy", login_proxy == "x", login_proxy)
    # forget-ca is a program the multiplexer runs after it has written the two files above, so this is waited for.
    wait_for("network off: the CA, its key and its place in the trusted list are gone",
             lambda: not os.path.exists("/etc/kali-web-bridge") and not os.path.exists(ca_cert)
             and not os.path.lexists("/etc/ssl/certs/kali-web-bridge.pem") and pem not in open(bundle).read())
    send(NETWORK, 0, "fetch")
    wait_for("network on again: the CA's folder is there at once, so the bridge has HTTPS wait for the key",
             lambda: os.path.isdir("/etc/kali-web-bridge"), 3)
    wait_for("network on again: a new CA, not the one before", lambda: os.path.exists(ca_key) and open(ca_cert).read() != pem, 60)
    send(NETWORK, 0, "off")
    wait_for("and off again", lambda: not os.path.exists(ca_key))

    # The network applet's Disconnect and reconnect. A container may not change its own card, so a stand-in records
    # what ip was asked to do; the real ip runs in the machine (the page test disconnects and reconnects there).
    send(LINK, 31, "down")
    wait_for("disconnect: eth0 loses its address and goes down", lambda: reply(LINKED, 31) == b""
             and open("/tmp/ip.log").read() == "addr flush dev eth0\nlink set eth0 down\n")
    os.remove("/tmp/ip.log")
    send(LINK, 32, "up")
    wait_for("connect: eth0 comes up with the address and route it boots with", lambda: reply(LINKED, 32) == b""
             and open("/tmp/ip.log").read() == "link set eth0 up\naddr replace 10.0.2.15/24 dev eth0\nroute replace default via 10.0.2.2\n")
    with open("/tmp/fake-ip", "w") as out:
        out.write("#!/bin/sh\necho 'RTNETLINK answers: Operation not permitted' >&2\nexit 2\n")
    send(LINK, 33, "down")
    wait_for("an ip that fails is answered with its own error, not with success",
             lambda: reply(LINKED, 33) == b"RTNETLINK answers: Operation not permitted")

    subprocess.run(["su", "kali", "-c", "poweroff"], check=False)
    wait_for("poweroff as kali reaches the page", lambda: (POWER, 0, b"poweroff") in events)
    subprocess.run(["su", "kali", "-c", "systemctl reboot"], check=False)
    wait_for("systemctl reboot reaches the page", lambda: (POWER, 0, b"reboot") in events)
    # A container may not load a kernel, so here the restart must fail and say so; v86 runs the real one (the page test).
    send(REBOOT, 0)
    wait_for("a restart that cannot load the kernel is reported", lambda: (POWER, 0, b"reboot-failed") in events)

    # The power commands take systemd's options: --help prints its help, a bad option or time is an error, and none
    # of them powers anything off: a command that acts on any call at all would, for each of these.
    def power_requests():
        return [e[2] for e in events if e[0] == POWER and e[2] in (b"poweroff", b"reboot")]

    before = len(power_requests())
    asked = subprocess.run(["su", "kali", "-c", "poweroff --help; reboot --nope; shutdown bogus; halt -w"], capture_output=True, text=True)
    pump(1.5)
    expect("poweroff --help, a bad option, a bad time and halt -w power nothing off, and say what systemd's would",
           "poweroff [OPTION" in asked.stdout and "reboot: unrecognized option '--nope'" in asked.stderr
           and "Failed to parse time specification: bogus" in asked.stderr and len(power_requests()) == before, (asked.stdout[:60], asked.stderr))
    # systemctl's own power verbs go by the same rule, and so does a stray word after poweroff.
    asked = subprocess.run(["su", "kali", "-c", "systemctl poweroff --help; systemctl reboot --nope; systemctl halt -Z; "
                            "systemctl poweroff extra; poweroff now; systemctl --version"], capture_output=True, text=True)
    pump(1.5)
    expect("systemctl poweroff --help, bad options and stray words power nothing off, and say what systemd's would",
           "systemctl [OPTION" in asked.stdout and "systemctl: unrecognized option '--nope'" in asked.stderr
           and "systemctl: unrecognized option '-Z'" in asked.stderr and asked.stderr.count("Too many arguments.") == 2
           and any(line.startswith("systemd ") for line in asked.stdout.splitlines()) and len(power_requests()) == before,
           (asked.stdout[:80], asked.stdout[-200:], asked.stderr))
    asked = subprocess.run(["su", "kali", "-c", "systemctl --failed; systemctl list-unit-files -t service; systemctl -t socket; "
                            "systemctl get-default; systemctl nosuchverb"], capture_output=True, text=True)
    expect("systemctl's listings answer their filters, and a verb it lacks is named by the real program",
           asked.stdout.count("0 loaded units listed.") == 2 and "UNIT FILE" in asked.stdout
           and "ssh.service" in asked.stdout and "unit files listed." in asked.stdout
           and "graphical.target" in asked.stdout and "Unknown command verb 'nosuchverb'" in asked.stderr,
           (asked.stdout, asked.stderr))
    asked = subprocess.run(["su", "kali", "-c", "systemctl is-active; systemctl list-units --all | grep -c 'ssh.service *loaded inactive *dead'; "
                            "systemctl -q is-active ssh; echo quiet=$?; systemctl list-unit-files --state=enabled | grep -c ssh.service; poweroff -fZ; shutdown -hk now; shutdown -t 5 -a -k now; echo opts=$?; shutdown -t10 -k now; echo joined=$?"],
                           capture_output=True, text=True)
    pump(1.5)
    expect("systemctl wants a unit for is-active, lists stopped services with --all, is quiet with -q, filters unit files by state; "
           "joined short options are read letter by letter and power nothing off",
           "Too few arguments." in asked.stderr and asked.stdout.split() == ["1", "quiet=3", "0", "opts=0", "joined=0"]
           and "poweroff: invalid option -- 'Z'" in asked.stderr and len(power_requests()) == before, (asked.stdout, asked.stderr))
    # shutdown with a time is kept, shown and cancelled; when its time comes, it happens.
    asked = subprocess.run(["su", "kali", "-c", "shutdown -r +1; sleep 1.5; shutdown --show; shutdown -c; sleep 1.5; shutdown --show"],
                           capture_output=True, text=True)
    said = asked.stderr.strip().splitlines()
    pump(1.5)
    expect("shutdown -r +1 is scheduled, shown by --show, and cancelled by -c with nothing restarted",
           len(said) == 3 and said[0].startswith("Reboot scheduled for ") and said[0].endswith(", use 'shutdown -c' to cancel.")
           and said[1] == said[0] and said[2] == "No scheduled shutdown." and len(power_requests()) == before, said)
    with open("/run/kali-box/power", "w") as fifo:
        fifo.write(f"at:{int(time.time()) + 2}:poweroff\n")
    wait_for("a scheduled shutdown powers off when its time comes", lambda: len(power_requests()) == before + 1, 10)
    with open("/run/kali-box/power", "w") as fifo:
        fifo.write(f"at:{int(time.time()) - 600}:poweroff\n")
    pump(3)
    expect("one whose time passed long ago (a saved machine started again later) is dropped, not acted on",
           len(power_requests()) == before + 1 and not os.path.exists("/run/kali-box/scheduled"), power_requests())
    # Each command as kali in a login shell, and the exact lines its output must contain.
    for command, expected in (("systemctl status ssh", "     Active: inactive (dead)"),
                              ("sudo -S -p '' systemctl start ssh <<< kali; systemctl is-active ssh", "active"),
                              ("systemctl status ssh", "     Active: active (running)"),
                              ("systemctl status ssh", " Invocation: "),
                              ("systemctl status ssh", "      Tasks: "),
                              ("systemctl status ssh", "     Memory: "),
                              ("systemctl status ssh", "        CPU: "),
                              ("systemctl status ssh", "     CGroup: /system.slice/ssh.service"),
                              ("systemctl status ssh", "             └─"),
                              ("sudo -S -p '' systemctl stop ssh <<< kali; systemctl is-active ssh", "inactive"),
                              ("sudo -S -p '' systemctl enable --now sshd <<< kali; systemctl is-active ssh", "active"),
                              ("systemctl is-enabled sshd; ls /etc/systemd/system/multi-user.target.wants", "ssh.service"),
                              ("systemctl status ssh", "   Main PID: "),
                              ("sudo -S -p '' systemctl disable --now ssh <<< kali; systemctl is-active ssh", "inactive"),
                              ("systemctl status nosuch", "Unit nosuch.service could not be found."),
                              ("hostnamectl", " Static hostname: kali"),
                              ("sudo -S -p '' hostnamectl set-hostname kali-test <<< kali; hostname; grep kali-test /etc/hosts", "127.0.1.1\tkali-test"),
                              ("sudo -S -p '' hostnamectl set-hostname kali <<< kali; hostname", "kali"),
                              ("zsh -i -c searchsploit", "Command 'searchsploit' not found, but can be installed with:"),
                              ("journalctl", "No journal files were found.")):
        result = subprocess.run(["su", "-", "kali", "-c", f"zsh -c \"{command}\" 2>&1"], capture_output=True, text=True)
        # A line that starts with the expected text: "Active: active (running)" is followed by "since ...".
        good = any(line.startswith(expected) for line in result.stdout.splitlines())
        print(("ok  " if good else "FAIL") + f" {command}: {result.stdout.strip().splitlines()[:3]}")
        if not good:
            failures.append(command)

    # Without sudo, systemctl, hostnamectl and timedatectl ask polkit, and the page's Authenticate dialog asks for kali's
    # password, with systemd's own messages. Cancelled, they fail with "Access denied" as systemd's do.
    out, code, seen = as_kali_answering("systemctl start ssh", [None])
    expect("systemctl start as kali asks with systemd's message", seen[:1] == [("ask", "Authentication is required to start 'ssh.service'.\norg.freedesktop.systemd1.manage-units")], seen)
    expect("cancelled, it fails as systemd does", code == 1 and out.splitlines()[:2] == [
        "Failed to start ssh.service: Access denied", "See system logs and 'systemctl status ssh.service' for details."], (code, out))
    out, code, seen = as_kali_answering("systemctl start ssh; systemctl is-active ssh", ["wrong", "kali"])
    expect("a wrong password asks again, the right one goes ahead", seen[1:] == ["retry", "done"], seen)
    expect("and the service starts", code == 0 and out.strip().endswith("active"), (code, out))
    out, code, seen = as_kali_answering("systemctl stop ssh; systemctl is-active ssh", [])
    expect("a second action within five minutes asks nothing (auth_admin_keep)", code == 3 and out.strip() == "inactive", (code, out))
    out, code, seen = as_kali_answering("hostnamectl set-hostname other", [None])
    expect("hostnamectl asks with hostnamed's message and, cancelled, is refused",
           seen[:1] == [("ask", "Authentication is required to set the statically configured local hostname, as well as the pretty hostname.\norg.freedesktop.hostname1.set-static-hostname")]
           and "Could not set static hostname: Access denied" in out, (seen, out))
    out, code, seen = as_kali_answering("timedatectl set-timezone Asia/Tokyo", [None])
    expect("timedatectl asks with timedated's message and, cancelled, fails as it does",
           seen[:1] == [("ask", "Authentication is required to set the system timezone.\norg.freedesktop.timedate1.set-timezone")] and "Failed to set time zone: Access denied" in out,
           (seen, out))
    # Only the three programs that ask polkit may run as root this way, whatever a caller sends.
    with open("/tmp/polkit-probe.py", "w") as probe:
        probe.write("import json, socket\ns = socket.socket(socket.AF_UNIX)\ns.connect('/run/kali-box/polkit')\n"
                    "s.sendall(json.dumps({'action': 'x', 'message': 'm', 'argv': ['/usr/bin/id']}).encode() + b'\\n')\n"
                    "print(s.recv(4096).decode())\n")
    probe = subprocess.run(["su", "kali", "-c", "python3 /tmp/polkit-probe.py"], capture_output=True, text=True, timeout=30)
    expect("any other program sent to the polkit socket is refused without asking", '"denied": true' in probe.stdout, probe)
    # A malformed request (no action, a list where text belongs) closes that caller only; the multiplexer and its
    # terminals carry on, with no restart (which would send READY again).
    events.clear()
    with open("/tmp/polkit-bad.py", "w") as bad:
        bad.write("import socket\nfor body in (b'{\"argv\": [\"/usr/bin/systemctl\"], \"message\": \"x\"}', b'{\"argv\": [\"/usr/bin/systemctl\"], \"action\": [1], \"message\": \"x\"}', b'not json'):\n"
                  "    s = socket.socket(socket.AF_UNIX)\n    s.connect('/run/kali-box/polkit')\n    s.sendall(body + b'\\n')\n"
                  "    print(repr(s.recv(4096)))\n")
    bad = subprocess.run(["su", "kali", "-c", "python3 /tmp/polkit-bad.py"], capture_output=True, text=True, timeout=30)
    pump(2)
    expect("malformed polkit requests are closed without an answer", bad.stdout.split() == ["b''", "b''", "b''"], bad)
    expect("and the multiplexer did not restart", mux.poll() is None and not any(e[0] == READY for e in events), events[:3])
    # A command that ends while its dialog is open (Ctrl+C): the dialog closes and nothing runs.
    events.clear()
    # timedatectl's action was cancelled above, never authorized, so it asks; systemctl's would not within five minutes.
    waiting = subprocess.Popen(["su", "-", "kali", "-c", "timedatectl set-timezone Asia/Tokyo"], stdout=subprocess.DEVNULL,
                               stderr=subprocess.DEVNULL, start_new_session=True)
    asked = wait_quiet(lambda: any(e[0] == POLKIT_ASK for e in events), 20)
    os.killpg(waiting.pid, 15)
    waiting.wait(10)
    ask_id = next((e[1] for e in events if e[0] == POLKIT_ASK), None)
    expect("a command that ends while asking closes its dialog", asked and wait_quiet(lambda: (POLKIT_DONE, ask_id, b"") in events, 10), events[:4])

    events.clear()
    subprocess.run(["su", "-", "kali", "-c", "zsh -c \"sudo -S -p '' reboot <<< kali\""], check=False)
    wait_for("sudo reboot, as on Kali, reaches the page", lambda: (POWER, 0, b"reboot") in events)

    # thunar, mousepad, xdg-open and qterminal typed in a terminal ask the page to open its windows, with paths made
    # absolute against the shell's folder.
    events.clear()
    subprocess.run(["su", "-", "kali", "-c", "cd ~/Documents && thunar . && mousepad notes.txt && xdg-open /etc/hostname && qterminal "
                    "&& qterminal -e nmap -h && sudo -S -p '' mousepad /etc/hosts <<< kali"], check=False)
    wanted = [b"files\n/home/kali/Documents\nkali", b"editor\n/home/kali/Documents/notes.txt\nkali", b"editor\n/etc/hostname\nkali",
              b"terminal\n/home/kali/Documents\nkali", b"run\n/home/kali/Documents\nnmap -h", b"editor\n/etc/hosts\nroot"]
    wait_for("thunar, mousepad, xdg-open, qterminal (and -e) open the page's windows; sudo mousepad edits as root",
             lambda: [e[2] for e in events if e[0] == OPEN_APP] == wanted)
    # A shell started ahead of need (kind "spare") runs at the lowest priority until a window takes it, which the
    # page says with a resize: then su, zsh and everything under them are at a normal priority.
    def niceness_under(marker):
        found = []
        for entry in os.listdir("/proc"):
            if not entry.isdigit():
                continue
            try:
                fields = open(f"/proc/{entry}/stat").read().rsplit(")", 1)[1].split()
                if fields[3] == marker:
                    found.append(int(fields[16]))
            except (OSError, IndexError):
                continue
        return found

    before_spare = set(e for e in os.listdir("/proc") if e.isdigit())
    send(OPEN, 9, "80 24 spare\n\n")
    wait_for("a spare shell reaches its prompt", lambda: "34m$" in output.get(9, ""), 90)
    leader = None
    for entry in set(e for e in os.listdir("/proc") if e.isdigit()) - before_spare:
        try:
            fields = open(f"/proc/{entry}/stat").read().rsplit(")", 1)[1].split()
            if fields[3] == entry:
                leader = entry
        except (OSError, IndexError):
            continue
    waiting = niceness_under(leader) if leader else []
    send(RESIZE, 9, "100 30")
    pump(1.5)
    expect("a spare shell runs at the lowest priority until a window takes it, then at a normal one",
           bool(waiting) and all(n == 19 for n in waiting) and niceness_under(leader) and all(n == 0 for n in niceness_under(leader)),
           (leader, waiting, niceness_under(leader) if leader else None))
    send(CLOSE, 9)
    pump(1)
    # Whose window it is comes from who wrote the request, not from what the request says: a line that claims root,
    # written by kali where anyone may write, opens kali's window, and kali cannot write where root's requests go.
    events.clear()
    claimed = subprocess.run(["su", "-", "kali", "-c", "printf 'terminal\\t/\\troot\\n' > /run/kali-box/open; "
                              "printf 'terminal\\t/\\troot\\n' > /run/kali-box/open-root"], capture_output=True, text=True)
    wait_for("a request that says it is root's, written by kali, opens kali's terminal",
             lambda: [e[2] for e in events if e[0] == OPEN_APP] == [b"terminal\n/\nkali"])
    pump(1)
    expect("kali may not write to the FIFO for root's requests, and nothing opened as root",
           "ermission denied" in claimed.stderr and [e[2] for e in events if e[0] == OPEN_APP] == [b"terminal\n/\nkali"], (claimed.stderr, events[:4]))
    for command, code, text in (("xdg-open /no/such/file", 2, "does not exist"),
                                ("xdg-open https://www.kali.org/", 3, "xdg-open: no method available for opening 'https://www.kali.org/'")):
        result = subprocess.run(["su", "-", "kali", "-c", command], capture_output=True, text=True)
        good = result.returncode == code and text in result.stderr
        print(("ok  " if good else "FAIL") + f" {command}: exit {result.returncode}, {result.stderr.strip()}")
        if not good:
            failures.append(command)

    # The page saves as root only for an editor opened by root (the third word of WRITE_END); otherwise as kali.
    save(24, "/etc/kali-root-save", b"saved by root\n", as_root=True)
    wait_for("a save marked root writes where only root may", lambda: reply(WROTE, 24) == b""
             and open("/etc/kali-root-save").read() == "saved by root\n" and os.stat("/etc/kali-root-save").st_uid == 0)

    send(OPEN, 3, "80 24 shell\n\n")
    wait_for("shell 3 opens", lambda: "34m$" in output.get(3, ""))
    send(CLOSE_ALL, 0)
    pump(2)
    who = subprocess.run(["who"], capture_output=True, text=True).stdout
    expect("ending the session (log out) takes it off who's list", who.strip() == "", who)
except Exception:
    # A crash is a failure; exiting from finally would otherwise hide it.
    import traceback
    traceback.print_exc()
    failures.append("the test crashed")
finally:
    mux.terminate()
    if os.path.exists("/tmp/mux.log"):
        print("mux log:\n" + open("/tmp/mux.log").read())
    if failures:
        print("output:", {k: v[-300:] for k, v in output.items()})
    print("RESULT", "FAIL" if failures else "PASS")
    sys.exit(1 if failures else 0)
