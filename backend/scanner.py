"""Real (non-random) passive scanner.

Only sends ordinary GET requests, never exploits anything. Refuses
private/loopback addresses so the server cannot be used to probe an
internal network (SSRF protection).
"""
import ipaddress
import re
import socket
import ssl
import time
from datetime import datetime, timezone
from urllib.parse import urljoin, urlparse

import httpx

UA = "CyberRiskScanner/1.0 (passive; authorised assessment)"
SEV_WEIGHT = {"critical": 4, "high": 3, "medium": 2, "low": 1}


class ScanError(Exception):
    pass


def normalize(url: str) -> str:
    url = url.strip()
    if not re.match(r"^https?://", url, re.I):
        url = "https://" + url
    p = urlparse(url)
    if p.scheme not in ("http", "https") or not p.hostname:
        raise ScanError("Enter a valid website address, e.g. https://example.com")
    return url


def assert_public(host: str) -> None:
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        raise ScanError("That domain name could not be found.")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            raise ScanError("Scanning private or local addresses is not allowed.")


def _finding(name, attack, sev, evidence, fixes):
    return {
        "riskName": name,
        "attackType": attack,
        "severity": sev,
        "evidence": evidence,
        "suggestedFix": fixes[0],
        "fixes": fixes,
    }


def _fetch(client, url, hops=5):
    """GET with manual redirects; every hop must be public."""
    for _ in range(hops + 1):
        assert_public(urlparse(url).hostname)
        r = client.get(url)
        if r.is_redirect and r.headers.get("location"):
            url = urljoin(url, r.headers["location"])
            if urlparse(url).scheme not in ("http", "https"):
                raise ScanError("The website redirected to an unsupported address.")
            continue
        return r, url
    raise ScanError("The website redirects too many times (possible redirect loop).")


def _explain(e: Exception) -> str:
    """Turn a network error into a message a student can act on."""
    text = str(e).lower()
    if isinstance(e, httpx.TimeoutException):
        return "The website took too long to respond (timeout). Try again later."
    if "certificate" in text or "ssl" in text or "tls" in text:
        return "A secure (HTTPS) connection could not be made to that website."
    if "name or service not known" in text or "nodename" in text or "getaddrinfo" in text:
        return "That domain name could not be found. Check the spelling."
    if "refused" in text:
        return "The website refused the connection (the server may be down or the port closed)."
    if "unreachable" in text or "no route" in text:
        return "The website could not be reached from this server (network unreachable)."
    if isinstance(e, httpx.TooManyRedirects):
        return "The website redirects too many times."
    return "Could not reach that website. Check the address and try again."


def _tls_check(host):
    out = []
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((host, 443), timeout=6) as s:
            with ctx.wrap_socket(s, server_hostname=host) as t:
                cert = t.getpeercert()
        exp = datetime.strptime(cert["notAfter"], "%b %d %H:%M:%S %Y %Z").replace(tzinfo=timezone.utc)
        days = (exp - datetime.now(timezone.utc)).days
        if days < 0:
            out.append(_finding("TLS certificate has expired", "Cryptographic Weakness", "high",
                                f"Certificate expired {-days} days ago.", ["Renew the TLS certificate now", "Enable automatic renewal"]))
        elif days < 30:
            out.append(_finding("TLS certificate expires soon", "Service Disruption", "medium",
                                f"Certificate expires in {days} days.", ["Renew the TLS certificate", "Enable automatic renewal"]))
    except ssl.SSLCertVerificationError as e:
        out.append(_finding("Invalid TLS certificate", "Cryptographic Weakness", "high",
                            f"Certificate verification failed: {e.verify_message}", ["Install a valid certificate from a trusted CA"]))
    except Exception:
        pass
    return out


def run_scan(raw_url: str, importance: int):
    url = normalize(raw_url)
    host = urlparse(url).hostname
    assert_public(host)
    findings, passed, notes = [], [], []
    started = time.monotonic()

    def make_client(verify):
        return httpx.Client(timeout=httpx.Timeout(12.0, connect=8.0), follow_redirects=False, verify=verify, headers={"User-Agent": UA})

    verify = True
    try:
        client = make_client(True)
        resp, final = _fetch(client, url)
    except ScanError:
        raise
    except httpx.TimeoutException as e:
        raise ScanError(_explain(e))
    except httpx.ConnectError as e:
        if "CERTIFICATE" in str(e).upper():
            findings.append(_finding("Invalid TLS certificate", "Cryptographic Weakness", "high",
                                     "The certificate check failed (expired, self-signed, wrong name or untrusted issuer).",
                                     ["Install a valid certificate from a trusted CA"]))
            verify = False
            try:
                client = make_client(False)
                resp, final = _fetch(client, url)
            except ScanError:
                raise
            except Exception as e2:
                raise ScanError(_explain(e2))
        else:
            raise ScanError(_explain(e))
    except httpx.HTTPError as e:
        raise ScanError(_explain(e))

    status = resp.status_code
    if status >= 500:
        notes.append(f"The site answered with an error (HTTP {status}). Results may be incomplete.")
    elif status in (401, 403, 429):
        notes.append(f"The site answered HTTP {status} (access blocked or rate limited, maybe a firewall). Results may be incomplete.")
    elif status == 404:
        notes.append("The address returned 404 (page not found). Try the home page of the site.")

    fp = urlparse(final)
    h = {k.lower(): v for k, v in resp.headers.items()}

    # HTTPS
    if fp.scheme != "https":
        findings.append(_finding("Site served over unencrypted HTTP", "Cryptographic Weakness", "high",
                                 f"Final address is {final} (no HTTPS).",
                                 ["Install a TLS certificate", "Redirect all HTTP traffic to HTTPS"]))
    else:
        passed.append("Site is served over HTTPS")
        if verify:
            findings += _tls_check(fp.hostname)

    # Headers
    if fp.scheme == "https":
        if "strict-transport-security" not in h:
            findings.append(_finding("HSTS header missing", "Misconfiguration", "medium",
                                     "Strict-Transport-Security header not present.",
                                     ["Add Strict-Transport-Security: max-age=31536000; includeSubDomains"]))
        else:
            passed.append("HSTS enabled")
    csp = h.get("content-security-policy", "")
    if not csp:
        findings.append(_finding("Content-Security-Policy missing", "Misconfiguration", "medium",
                                 "No Content-Security-Policy header.", ["Add a restrictive Content-Security-Policy header"]))
    else:
        passed.append("Content-Security-Policy present")
    if "x-frame-options" not in h and "frame-ancestors" not in csp:
        findings.append(_finding("Clickjacking protection missing", "Misconfiguration", "low",
                                 "No X-Frame-Options or frame-ancestors directive.", ["Add X-Frame-Options: DENY or CSP frame-ancestors 'none'"]))
    else:
        passed.append("Clickjacking protection present")
    if h.get("x-content-type-options", "").lower() != "nosniff":
        findings.append(_finding("X-Content-Type-Options missing", "Misconfiguration", "low",
                                 "Header X-Content-Type-Options: nosniff not set.", ["Add X-Content-Type-Options: nosniff"]))
    else:
        passed.append("X-Content-Type-Options: nosniff set")

    # Version disclosure
    for hdr in ("server", "x-powered-by"):
        v = h.get(hdr, "")
        if re.search(r"\d+\.\d+", v):
            findings.append(_finding("Software version disclosed", "Unpatched Systems", "low",
                                     f"{hdr}: {v}", ["Hide version banners in the web server config", "Keep the software patched"]))
            break

    # Cookies (all of them, one finding listing the cookies with problems)
    bad = []
    for c in resp.headers.get_list("set-cookie"):
        low = c.lower()
        missing = [f for f, t in (("Secure", "secure"), ("HttpOnly", "httponly"), ("SameSite", "samesite")) if t not in low]
        if fp.scheme != "https" and "Secure" in missing:
            missing.remove("Secure")
        if missing:
            bad.append(f"'{c.split('=')[0]}' lacks {', '.join(missing)}")
    if bad:
        findings.append(_finding("Cookie missing security flags", "Access Control", "medium",
                                 "; ".join(bad[:4]) + ".",
                                 ["Set Secure, HttpOnly and SameSite on all session cookies"]))
    elif resp.headers.get_list("set-cookie"):
        passed.append("Cookies have security flags")

    # Exposed files (content verified, so no false positives)
    base = f"{fp.scheme}://{fp.netloc}"
    probes = [
        ("/.env", lambda b: re.search(rb"^[A-Z_][A-Z0-9_]*=", b, re.M) is not None, ".env file is publicly readable", "critical",
         ["Block access to .env and rotate every secret", "Keep secrets in a vault"]),
        ("/.git/HEAD", lambda b: b.startswith(b"ref:"), "Git repository is exposed", "high",
         ["Block access to the .git folder", "Remove .git from the web root"]),
        ("/phpinfo.php", lambda b: b"phpinfo()" in b or b"PHP Version" in b, "phpinfo page is exposed", "high",
         ["Delete phpinfo.php from the server"]),
        ("/backup.zip", lambda b: b.startswith(b"PK"), "Backup archive is downloadable", "high",
         ["Remove backup files from the web root", "Store backups off the web server"]),
    ]
    try:
        for path, check, name, sev, fixes in probes:
            if time.monotonic() - started > 45:
                notes.append("Scan time limit reached; some file checks were skipped.")
                break
            try:
                with client.stream("GET", base + path) as r:
                    body = b""
                    if r.status_code == 200:
                        for chunk in r.iter_bytes():
                            body += chunk
                            if len(body) >= 4096:
                                break
                        if check(body):
                            findings.append(_finding(name, "Access Control", sev, f"{base}{path} returned readable content (HTTP 200).", fixes))
            except httpx.HTTPError:
                continue
        if not any(f["attackType"] == "Access Control" and "returned readable content" in f["evidence"] for f in findings) \
                and time.monotonic() - started <= 45:
            passed.append("No exposed .env, .git, phpinfo or backup files found")
    finally:
        client.close()

    findings.sort(key=lambda f: -SEV_WEIGHT[f["severity"]])
    for i, f in enumerate(findings, 1):
        f["priority"] = i
        f["id"] = f"F-{i:02d}"
        f["url"] = final
    return {"url": final, "findings": findings, "passed": passed, "notes": notes, "status": status}