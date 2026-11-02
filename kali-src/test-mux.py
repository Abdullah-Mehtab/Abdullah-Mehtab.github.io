# ABOUTME: Tests kali-term-mux inside the built image, with a pseudo-terminal standing in for the serial line: shells,
# ABOUTME: resize, exit, multi-frame saves, junk, password checks, file operations, polkit, who, the network switch, power and folders.
# Run: docker run --rm --platform linux/386 --hostname kali --cap-add SYS_ADMIN -v <repo>/kali-src:/src:ro kali-box python3 /src/test-mux.py
import hashlib
import os
import pty
import struct
import subprocess
import sys
import time
import zlib

MAGIC = 0xA5
OPEN, DATA, RESIZE, CLOSE, CLOSE_ALL, READY, SYNC, ZONE, EXITED, SYNCED = 1, 2, 3, 4, 5, 6, 7, 8, 9, 10
WRITE, WROTE, WRITE_END, AUTH, FILEOP, AUTHED, FILEDONE, POWER, REBOOT, WRITE_ACK, OPEN_APP = 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21
POLKIT_ASK, POLKIT_ANSWER, POLKIT_RETRY, POLKIT_DONE, REFRESH, NETWORK = 22, 23, 24, 25, 26, 27
CHUNK = 2048

master, slave = pty.openpty()
os.set_blocking(master, False)
os.makedirs("/run/kali-box", exist_ok=True)
mux = subprocess.Popen(
    ["python3", "/src/rootfs/usr/local/sbin/kali-term-mux"],
    env={**os.environ, "KALI_MUX_SERIAL": os.ttyname(slave), "KALI_MUX_LOG": "/tmp/mux.log",
         "KALI_MUX_BRIDGE": "/src/rootfs/usr/local/sbin/kali-web-bridge"},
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
    send(CLOSE, 2)
    send(OPEN, 4, "80 24 shell\n/home/kali/Desktop\n")
    wait_for("a terminal opened in Desktop starts there", lambda: "Desktop" in output.get(4, ""))
    send(CLOSE, 4)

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
    expect("network off: the CA, its key and its place in the trusted list are gone",
           not os.path.exists("/etc/kali-web-bridge") and not os.path.exists(ca_cert) and not os.path.lexists("/etc/ssl/certs/kali-web-bridge.pem")
           and pem not in open(bundle).read(), os.listdir("/etc/ssl/certs")[:5])
    send(NETWORK, 0, "fetch")
    wait_for("network on again: a new CA, not the one before", lambda: os.path.exists(ca_key) and open(ca_cert).read() != pem, 60)
    send(NETWORK, 0, "off")
    wait_for("and off again", lambda: not os.path.exists(ca_key))

    subprocess.run(["su", "kali", "-c", "poweroff"], check=False)
    wait_for("poweroff as kali reaches the page", lambda: (POWER, 0, b"poweroff") in events)
    subprocess.run(["su", "kali", "-c", "systemctl reboot"], check=False)
    wait_for("systemctl reboot reaches the page", lambda: (POWER, 0, b"reboot") in events)
    # A container may not load a kernel, so here the restart must fail and say so; v86 runs the real one (the page test).
    send(REBOOT, 0)
    wait_for("a restart that cannot load the kernel is reported", lambda: (POWER, 0, b"reboot-failed") in events)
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
    expect("systemctl start as kali asks with systemd's message", seen[:1] == [("ask", "Authentication is required to start 'ssh.service'.")], seen)
    expect("cancelled, it fails as systemd does", code == 1 and out.splitlines()[:2] == [
        "Failed to start ssh.service: Access denied", "See system logs and 'systemctl status ssh.service' for details."], (code, out))
    out, code, seen = as_kali_answering("systemctl start ssh; systemctl is-active ssh", ["wrong", "kali"])
    expect("a wrong password asks again, the right one goes ahead", seen[1:] == ["retry", "done"], seen)
    expect("and the service starts", code == 0 and out.strip().endswith("active"), (code, out))
    out, code, seen = as_kali_answering("systemctl stop ssh; systemctl is-active ssh", [])
    expect("a second action within five minutes asks nothing (auth_admin_keep)", code == 3 and out.strip() == "inactive", (code, out))
    out, code, seen = as_kali_answering("hostnamectl set-hostname other", [None])
    expect("hostnamectl asks with hostnamed's message and, cancelled, is refused",
           seen[:1] == [("ask", "Authentication is required to set the statically configured local hostname, as well as the pretty hostname.")]
           and "Could not set static hostname: Access denied" in out, (seen, out))
    out, code, seen = as_kali_answering("timedatectl set-timezone Asia/Tokyo", [None])
    expect("timedatectl asks with timedated's message and, cancelled, fails as it does",
           seen[:1] == [("ask", "Authentication is required to set the system timezone.")] and "Failed to set time zone: Access denied" in out,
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
