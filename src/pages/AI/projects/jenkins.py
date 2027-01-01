#!/usr/bin/env python3
"""Runs a Jenkins job and waits for the result. Usage: jenkins.py JOB [NAME=value ...]

JOB can be inside folders: team/web-tests
Needs three environment variables: JENKINS_URL, JENKINS_USER and JENKINS_TOKEN (an API token).
"""
import base64
import json
import os
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlencode, urlparse
from urllib.request import Request, urlopen

WAIT = 5  # seconds between questions
LIMIT = 540  # stop waiting after nine minutes


def main():
    if len(sys.argv) < 2 or any("=" not in arg for arg in sys.argv[2:]):
        sys.exit(__doc__)
    try:
        base, user, token = (os.environ[k] for k in ("JENKINS_URL", "JENKINS_USER", "JENKINS_TOKEN"))
    except KeyError as missing:
        sys.exit(f"MISSING VARIABLE {missing}")
    base = base.rstrip("/")
    login = "Basic " + base64.b64encode(f"{user}:{token}".encode()).decode()

    def ask(path, data=None):
        request = Request(base + path, data=data, headers={"Authorization": login})
        return urlopen(request, timeout=30)

    def path_of(url):
        """Always asks the configured server, whatever address Jenkins gives for itself."""
        path, prefix = urlparse(url).path, urlparse(base).path
        return path[len(prefix):] if prefix and path.startswith(prefix) else path

    job = "".join(f"/job/{quote(part, safe='')}" for part in sys.argv[1].strip("/").split("/"))
    params = dict(arg.split("=", 1) for arg in sys.argv[2:])
    try:
        with ask(job + ("/buildWithParameters" if params else "/build"), urlencode(params).encode()) as reply:
            place = path_of(reply.headers["Location"]).rstrip("/")
        print(f"QUEUED {sys.argv[1]}", flush=True)
        end, build = time.time() + LIMIT, None
        while time.time() < end:
            if not build:
                item = json.load(ask(place + "/api/json"))
                if item.get("cancelled"):
                    sys.exit("CANCELLED in the queue")
                build = item.get("executable")
            if build:
                status = json.load(ask(path_of(build["url"]).rstrip("/") + "/api/json?tree=building,result,duration"))
                if not status["building"] and status["result"]:
                    print(f"{status['result']} in {status['duration'] // 1000} s\n{build['url']}")
                    if status["result"] != "SUCCESS":
                        log = ask(path_of(build["url"]).rstrip("/") + "/consoleText").read().decode("utf-8", "replace")
                        print("\nLAST LINES OF THE LOG", *log.splitlines()[-40:], sep="\n")
                        sys.exit(1)
                    return
            time.sleep(WAIT)
        print("STILL RUNNING", build["url"] if build else "(waiting in the queue)")
    except HTTPError as error:
        sys.exit(f"HTTP ERROR {error.code} {error.reason}")
    except URLError as error:
        sys.exit(f"NO ANSWER FROM JENKINS: {error.reason}")


if __name__ == "__main__":
    main()
