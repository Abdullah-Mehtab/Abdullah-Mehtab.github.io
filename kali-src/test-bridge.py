# ABOUTME: Tests kali-web-bridge inside the built image against a stand-in for v86's fetch network (an HTTP proxy that
# ABOUTME: answers as v86 does), using curl as a program on the box would: HTTPS, headers, uploads, refusals and framing.
# Run: docker run --rm --platform linux/386 -v <repo>/kali-src:/src:ro kali-box python3 /src/test-bridge.py
import os
import socket
import subprocess
import sys
import threading
import time

BRIDGE = "/src/rootfs/usr/local/sbin/kali-web-bridge"
STATE = "/tmp/bridge"
BUNDLE = "/tmp/bundle/ca-certificates.crt"
BUNDLE_LINK = "/tmp/bundle/kali-web-bridge.pem"
# Stands in for the CAs already in the system's list, which make-ca and forget-ca must leave alone.
OTHER_CA = "-----BEGIN CERTIFICATE-----\nT1RIRVI=\n-----END CERTIFICATE-----\n"
ENV = {**os.environ, "KALI_BRIDGE_DIR": STATE, "KALI_BRIDGE_CA": f"{STATE}/ca.crt", "KALI_BRIDGE_CERTS": f"{STATE}/certs",
       "KALI_BRIDGE_BUNDLE": BUNDLE,
       "KALI_BRIDGE_PORT": "13128", "KALI_BRIDGE_GATEWAY_HOST": "127.0.0.1", "KALI_BRIDGE_GATEWAY_PORT": "18080"}
seen = []  # (request head, body) as the stand-in received them
failures = []


def expect(label, good, detail=""):
    print(f"{'ok  ' if good else 'FAIL'} {label}{'' if good or not detail else ': ' + str(detail)[:600]}")
    if not good:
        failures.append(label)


def stand_in(conn):
    # Answers as v86's fetch network does (src/browser/fetch_network.js): an empty reason for HTTP/2 answers, its own
    # two headers, connection: close, no length, then the body until close; "502 Fetch Error" and a stack trace for a
    # URL the browser could not fetch. It reads a body only for POST and PUT, by Content-Length, as v86 does.
    data = b""
    while b"\r\n\r\n" not in data:
        part = conn.recv(65536)
        if not part:
            return
        data += part
    head, body = data.split(b"\r\n\r\n", 1)
    lines = head.decode("latin-1").split("\r\n")
    length = next((int(l.split(":", 1)[1]) for l in lines if l.lower().startswith("content-length:")), 0)
    while len(body) < length:
        body += conn.recv(65536)
    seen.append((lines, body))
    method, url = lines[0].split(" ")[:2]
    if "refused.test" in url:
        trace = b"Fetch " + url.encode() + b" failed:\n\nTypeError: Failed to fetch\n    at Xb.fetch (libv86.js:217:115)"
        conn.sendall(b"HTTP/1.1 502 Fetch Error\r\ncontent-type: text/plain\r\ncontent-length: %d\r\nconnection: close\r\n\r\n%s" % (len(trace), trace))
    else:
        answer = f"{method} {url} body={len(body)}\n".encode() * (2000 if "big" in url else 1)
        conn.sendall(b"HTTP/1.1 200 \r\ncontent-type: text/plain\r\nx-was-fetch-redirected: false\r\nx-fetch-resp-url: "
                     + url.encode() + b"\r\nconnection: close\r\n\r\n" + (b"" if method == "HEAD" else answer))
    conn.close()


def serve():
    listener = socket.socket()
    listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    listener.bind(("127.0.0.1", 18080))
    listener.listen(32)
    while True:
        conn, _ = listener.accept()
        threading.Thread(target=stand_in, args=(conn,), daemon=True).start()


def curl(*args):
    result = subprocess.run(["curl", "-sS", "-m", "20", "--cacert", f"{STATE}/ca.crt", "-x", "http://127.0.0.1:13128", *args],
                            capture_output=True)
    return result.returncode, result.stdout.decode("latin-1"), result.stderr.decode("latin-1")


# -k: with no CA there is nothing to trust, so only the bridge's own reset can stop the request.
def curl_without_ca(*args):
    result = subprocess.run(["curl", "-sS", "-k", "-m", "20", "-x", "http://127.0.0.1:13128", *args], capture_output=True)
    return result.returncode, result.stdout.decode("latin-1"), result.stderr.decode("latin-1")


def last_head():
    return seen[-1][0] if seen else []


os.makedirs(os.path.dirname(BUNDLE), exist_ok=True)
with open(BUNDLE, "w") as f:
    f.write(OTHER_CA)
threading.Thread(target=serve, daemon=True).start()
bridge = subprocess.Popen(["python3", BRIDGE], env=ENV)
try:
    for _ in range(100):
        try:
            socket.create_connection(("127.0.0.1", 13128), timeout=1).close()
            break
        except OSError:
            time.sleep(0.2)
    # The CA is made inside the visitor's machine when the network comes on, so the bridge starts without one.
    code, out, err = curl_without_ca("https://example.org/early")
    expect("with no CA yet, HTTPS is a reset", code in (35, 56) and not seen, (code, err))
    subprocess.run(["python3", BRIDGE, "make-ca"], env=ENV, check=True)
    expect("make-ca: the CA key is readable by its owner only", oct(os.stat(f"{STATE}/ca.key").st_mode & 0o777) == "0o600")
    pem = open(f"{STATE}/ca.crt").read()
    expect("make-ca: the CA joins the trusted list after what was there, and is linked beside it",
           open(BUNDLE).read() == OTHER_CA + pem and os.path.realpath(BUNDLE_LINK) == f"{STATE}/ca.crt")

    code, out, err = curl("https://example.org/path?q=1")
    expect("HTTPS through the bridge: the answer comes back", code == 0 and out == "GET https://example.org/path?q=1 body=0\n", (code, out, err))
    expect("HTTPS through the bridge: v86 is asked for the absolute https:// URL", last_head()[:2] == ["GET https://example.org/path?q=1 HTTP/1.1", "Host: example.org"], last_head())

    code, out, err = curl("-v", "-o", "/dev/null", "https://example.org/")
    expect("the host's certificate is signed by the box's CA", code == 0 and "kali-web-bridge CA" in err, err[-800:])
    code = subprocess.run(["curl", "-sS", "-m", "20", "-x", "http://127.0.0.1:13128", "https://example.org/"], capture_output=True).returncode
    expect("without the box's CA a program refuses the certificate (so TLS really ends at the bridge)", code == 60, code)

    code, out, err = curl("-i", "--suppress-connect-headers", "https://example.org/headers")
    expect("an answer with no reason phrase gets the standard one", out.startswith("HTTP/1.1 200 OK\r\n"), out[:200])
    expect("v86's own headers are not passed to the program", "x-fetch-resp-url" not in out.lower() and "x-was-fetch-redirected" not in out.lower(), out[:400])

    curl("-H", "X-Custom: 1", "-H", "Accept: text/plain", "-H", "Accept-Language: en", "-H", "Authorization: token abc",
         "-H", "Cache-Control: no-cache", "-H", "Content-Type: application/json", "https://example.org/h")
    names = [l.split(":", 1)[0].lower() for l in last_head()[1:]]
    expect("only CORS-safelisted headers, Authorization and Content-Type reach the browser; the program's own are dropped",
           {"accept", "accept-language", "authorization", "content-type"} <= set(names)
           and not {"x-custom", "user-agent", "cache-control"} & set(names), names)
    code, out, err = curl("-H", "Content-Type: application/json", "-d", '{"a":1}', "https://example.org/json")
    expect("a JSON post keeps its Content-Type, so the server reads the body as sent", code == 0
           and "Content-Type: application/json" in last_head() and seen[-1][1] == b'{"a":1}', (code, last_head()))
    before = len(seen)
    code, out, err = curl("-X", "PATCH", "-d", '{"a":1}', "https://example.org/patch")
    expect("a PATCH with a body is refused, not sent on without it (v86 passes bodies only for POST and PUT)",
           code in (35, 56) and len(seen) == before, (code, err, len(seen) - before))
    code, out, err = curl("-X", "DELETE", "https://example.org/thing")
    expect("a DELETE with no body goes through", code == 0 and out == "DELETE https://example.org/thing body=0\n", (code, out, err))

    body = b"x" * 70000
    with open("/tmp/upload", "wb") as f:
        f.write(body)
    code, out, err = curl("-H", "Transfer-Encoding: chunked", "--data-binary", "@/tmp/upload", "https://example.org/up")
    expect("a chunked upload reaches v86 whole, with a Content-Length (v86 cannot read chunked bodies)",
           code == 0 and seen[-1][1] == body and "Content-Length: 70000" in last_head(), (code, out[:100], err, last_head()))
    code, out, err = curl("-d", "a=1", "https://example.org/form")
    expect("a form post is passed with its safelisted Content-Type", code == 0 and out == "POST https://example.org/form body=3\n"
           and "Content-Type: application/x-www-form-urlencoded" in last_head(), (out, last_head()))

    code, out, err = curl("https://example.org/one", "https://example.org/big")
    expect("two requests on one kept-alive connection both arrive whole", code == 0 and out.startswith("GET https://example.org/one body=0\n")
           and out.count("GET https://example.org/big body=0\n") == 2000, (code, len(out), err))

    code, out, err = curl("https://example.org:8443/a")
    expect("a port other than 443 stays in the URL", out == "GET https://example.org:8443/a body=0\n", out)
    code, out, err = curl("http://example.org/plain")
    expect("plain http:// is passed as its absolute URL", out == "GET http://example.org/plain body=0\n", out)
    code, out, err = curl("-I", "--suppress-connect-headers", "https://example.org/head")
    expect("HEAD gets its status and headers and does not hang", code == 0 and out.startswith("HTTP/1.1 200 OK"), (code, out, err))

    t0 = time.time()
    code, out, err = curl("https://refused.test/")
    expect("a URL the browser could not fetch is a reset, not v86's stack trace", code in (35, 56) and "reset by peer" in err
           and "TypeError" not in out, (code, out[:200], err))
    code, out, err = curl("http://refused.test/")
    expect("the same for plain http://", code == 56 and "reset by peer" in err and "TypeError" not in out, (code, out[:200], err))
    expect("refusals are quick", time.time() - t0 < 5, time.time() - t0)

    # The network turned off: forget-ca removes the CA and leaves the rest of the trusted list as it was; HTTPS is a
    # reset again. Turned on again: a new CA, which the running bridge takes up without a restart.
    subprocess.run(["python3", BRIDGE, "forget-ca"], env=ENV, check=True)
    expect("forget-ca: key, CA, link and its place in the trusted list are gone, the other CAs stay",
           not os.path.exists(STATE) and not os.path.lexists(BUNDLE_LINK) and open(BUNDLE).read() == OTHER_CA)
    code, out, err = curl_without_ca("https://example.org/after-forget")
    expect("after forget-ca, HTTPS is a reset", code in (35, 56), (code, err))
    # The network turned on again: the CA's folder is there at once and the key some seconds later. A request made in
    # between waits for the key and is answered.
    os.makedirs(STATE, mode=0o700)
    early = {}
    waiting = threading.Thread(target=lambda: early.update(result=curl_without_ca("https://example.org/while-making")))
    waiting.start()
    time.sleep(2)
    expect("a request made while the CA is being made is still waiting, not reset", waiting.is_alive(), early)
    subprocess.run(["python3", BRIDGE, "make-ca"], env=ENV, check=True)
    waiting.join(30)
    expect("and is answered once the CA is there", early.get("result", (None, "", ""))[:2] == (0, "GET https://example.org/while-making body=0\n"), early)
    expect("make-ca again: a different CA", open(f"{STATE}/ca.crt").read() != pem)
    code, out, err = curl("https://example.org/again")
    expect("the running bridge signs with the new CA", code == 0 and out == "GET https://example.org/again body=0\n", (code, out, err))

    bridge.terminate()
    bridge.wait()
    bridge = subprocess.Popen(["python3", BRIDGE], env={**ENV, "KALI_BRIDGE_GATEWAY_PORT": "18099"})
    time.sleep(2)
    t0 = time.time()
    code, out, err = curl("https://example.org/")
    expect("with nothing at the gateway (the page's network off) a program fails within seconds",
           code in (35, 56) and time.time() - t0 < 8, (code, err, time.time() - t0))
except Exception:
    import traceback
    traceback.print_exc()
    failures.append("the test crashed")
finally:
    bridge.terminate()
    print("RESULT", "FAIL" if failures else "PASS")
    sys.exit(1 if failures else 0)
