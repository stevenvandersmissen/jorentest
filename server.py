"""Lokale preview met optionele verzending via SMTP en STARTTLS."""
import json
import os
import re
import smtplib
import ssl
from email.message import EmailMessage
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


class Handler(SimpleHTTPRequestHandler):
    def list_directory(self, path):
        self.send_error(404)

    def reply(self, status):
        body = json.dumps({"ok": status == 200}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        if urlsplit(self.path).path != "/api/contact":
            return self.reply(404)
        if self.headers.get_content_type() != "application/json":
            return self.reply(415)
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 32000:
                return self.reply(413)
            data = json.loads(self.rfile.read(length))
            name, address, text = [data[k].strip() for k in ("name", "email", "message")]
            if not name or not text or len(name) > 140 or len(address) > 254:
                return self.reply(400)
            if not re.fullmatch(r"[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+", address):
                return self.reply(400)
        except (ValueError, KeyError, TypeError, AttributeError):
            return self.reply(400)
        if not all(os.getenv(k) for k in ("SMTP_HOST", "SMTP_FROM", "SMTP_USER", "SMTP_PASSWORD")):
            return self.reply(503)
        try:
            msg = EmailMessage()
            msg["Subject"] = "Nieuwe fotografieaanvraag"
            msg["From"] = os.environ["SMTP_FROM"]
            msg["To"] = os.getenv("CONTACT_TO", "info@jorenvanutterbeeck.be")
            msg["Reply-To"] = address
            msg.set_content(f"{name}\n{address}\n\n{text}")
            with smtplib.SMTP(os.environ["SMTP_HOST"], int(os.getenv("SMTP_PORT", "587")), timeout=8) as client:
                client.starttls(context=ssl.create_default_context())
                client.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
                client.send_message(msg)
        except (OSError, ValueError, smtplib.SMTPException):
            return self.reply(502)
        self.reply(200)


if __name__ == "__main__":
    os.chdir(Path(__file__).parent)
    ThreadingHTTPServer(("127.0.0.1", int(os.getenv("PORT", "4173"))), Handler).serve_forever()
