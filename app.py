import sqlite3
import os
from datetime import datetime
from functools import wraps

from flask import (
    Flask, render_template, request, jsonify,
    session, redirect, url_for, flash
)
from werkzeug.security import generate_password_hash, check_password_hash

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.environ.get("DB_PATH", os.path.join(APP_DIR, "database.db"))

# 👉 CHANGE THIS PASSWORD BEFORE DEPLOYING
ADMIN_PASSWORD = "bebe"
ADMIN_PASSWORD_HASH = generate_password_hash(ADMIN_PASSWORD)

app = Flask(__name__)
app.secret_key = "replace-with-a-long-random-secret-8f3a9c2b1d5e7f9"
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SECURE"] = True       # ✅ cookie only sent over HTTPS
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"    # ✅ works on same-site + top-level nav


# ---------------- DATABASE ----------------
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS journey (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                love_answer         TEXT,
                legit_answer        TEXT,
                why_answer          TEXT,
                final_answer        TEXT,
                selected_button     TEXT,
                created_at          TEXT NOT NULL,
                completed_at        TEXT
            )
        """)
        conn.commit()


# ✅ Run init_db() at import time so tables exist when started via Gunicorn.
# This is critical — `if __name__ == "__main__"` never runs under gunicorn.
init_db()


# ---------------- ADMIN AUTH ----------------
def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return redirect(url_for("admin_login"))
        return f(*args, **kwargs)
    return wrapper


# ---------------- PUBLIC ROUTES ----------------
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/session/start", methods=["POST"])
def start_session():
    """Create a journey row on first interaction, return its id."""
    if session.get("journey_id"):
        return jsonify({"ok": True, "id": session["journey_id"], "resumed": True})

    now = datetime.utcnow().isoformat(timespec="seconds")
    try:
        with get_db() as conn:
            cur = conn.execute(
                "INSERT INTO journey (created_at) VALUES (?)", (now,)
            )
            conn.commit()
            new_id = cur.lastrowid
        session["journey_id"] = new_id
        print(f"[start_session] created journey #{new_id}", flush=True)
        return jsonify({"ok": True, "id": new_id, "resumed": False})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@app.route("/api/save/love", methods=["POST"])
def save_love():
    data = request.get_json(silent=True) or {}
    answer = (data.get("answer") or "").strip()
    if answer not in ("YES", "NO"):
        return jsonify({"ok": False, "error": "Invalid"}), 400
    jid = session.get("journey_id")
    if not jid:
        return jsonify({"ok": False, "error": "No session"}), 400
    with get_db() as conn:
        conn.execute("UPDATE journey SET love_answer=? WHERE id=?", (answer, jid))
        conn.commit()
    print(f"[save_love] jid={jid} answer={answer}", flush=True)
    return jsonify({"ok": True})


@app.route("/api/save/legit", methods=["POST"])
def save_legit():
    data = request.get_json(silent=True) or {}
    answer = (data.get("answer") or "").strip()
    if answer not in ("YES", "ATIK"):
        return jsonify({"ok": False, "error": "Invalid"}), 400
    jid = session.get("journey_id")
    if not jid:
        return jsonify({"ok": False, "error": "No session"}), 400
    with get_db() as conn:
        conn.execute("UPDATE journey SET legit_answer=? WHERE id=?", (answer, jid))
        conn.commit()
    print(f"[save_legit] jid={jid} answer={answer}", flush=True)
    return jsonify({"ok": True})


@app.route("/api/save/why", methods=["POST"])
def save_why():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    if len(text) > 5000:
        return jsonify({"ok": False, "error": "Too long"}), 400
    jid = session.get("journey_id")
    if not jid:
        return jsonify({"ok": False, "error": "No session"}), 400
    with get_db() as conn:
        conn.execute(
            "UPDATE journey SET why_answer=? WHERE id=?",
            (text or "(no answer)", jid),
        )
        conn.commit()
    print(f"[save_why] jid={jid} len={len(text)}", flush=True)
    return jsonify({"ok": True})


@app.route("/api/save/final", methods=["POST"])
def save_final():
    data = request.get_json(silent=True) or {}
    button = (data.get("button") or "").strip()
    allowed = {
        "SORRY, NO 💔": "NO",
        "NOT YET 🥹": "NOT_YET",
        "YES, OF COURSE! ❤️": "YES",
    }
    if button not in allowed:
        return jsonify({"ok": False, "error": "Invalid button"}), 400

    jid = session.get("journey_id")
    if not jid:
        return jsonify({"ok": False, "error": "No session"}), 400

    now = datetime.utcnow().isoformat(timespec="seconds")
    final = allowed[button]
    completed = now if final == "YES" else None
    with get_db() as conn:
        conn.execute(
            """UPDATE journey
               SET final_answer=?, selected_button=?, completed_at=?
               WHERE id=?""",
            (final, button, completed, jid),
        )
        conn.commit()
    print(f"[save_final] jid={jid} button={button} final={final}", flush=True)
    return jsonify({"ok": True, "final": final})


# ---------------- ADMIN ROUTES ----------------
@app.route("/admin/login", methods=["GET", "POST"])
def admin_login():
    if request.method == "POST":
        password = request.form.get("password", "")
        if check_password_hash(ADMIN_PASSWORD_HASH, password):
            session["admin_logged_in"] = True
            return redirect(url_for("admin_dashboard"))
        flash("Incorrect password. Please try again.", "error")
    return render_template("admin_login.html")


@app.route("/admin/logout")
def admin_logout():
    session.pop("admin_logged_in", None)
    return redirect(url_for("admin_login"))


@app.route("/admin")
@login_required
def admin_dashboard():
    with get_db() as conn:
        rows = conn.execute("SELECT * FROM journey ORDER BY id DESC").fetchall()
    return render_template("admin_dashboard.html", journeys=[dict(r) for r in rows])


@app.route("/admin/delete/<int:jid>", methods=["POST"])
@login_required
def admin_delete(jid):
    with get_db() as conn:
        conn.execute("DELETE FROM journey WHERE id=?", (jid,))
        conn.commit()
    if session.get("journey_id") == jid:
        session.pop("journey_id", None)
    flash(f"Journey #{jid} deleted.", "success")
    return redirect(url_for("admin_dashboard"))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=False, host="0.0.0.0", port=port)