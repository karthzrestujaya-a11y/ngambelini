#!/usr/bin/env python3
"""Add NBN's Play App Signing SHA-256 to .well-known/assetlinks.json (keeps the upload key).
Play Console > NBN > Test and release > App integrity > Play app signing > App signing key certificate.
Usage: python3 tools/add_play_cert.py AA:BB:...:FF
"""
import json, pathlib, re, sys

if len(sys.argv) != 2:
    sys.exit(__doc__)
fp = sys.argv[1].strip().upper()
if not re.fullmatch(r"(?:[0-9A-F]{2}:){31}[0-9A-F]{2}", fp):
    sys.exit("Not a SHA-256 fingerprint (32 pairs separated by colons).")
path = pathlib.Path(__file__).resolve().parent.parent / ".well-known" / "assetlinks.json"
data = json.loads(path.read_text())
nbn = next(s["target"] for s in data if s["target"].get("package_name") == "com.ngambelini.app")
if fp in nbn["sha256_cert_fingerprints"]:
    sys.exit("Already listed. If this is the only fingerprint, you copied the upload key, not the app signing key.")
nbn["sha256_cert_fingerprints"].append(fp)
path.write_text(json.dumps(data, indent=2) + "\n")
print("Added. Commit, push to main, wait 10 minutes, then re-check Deep links in Play Console.")
