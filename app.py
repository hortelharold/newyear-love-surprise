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

ADMIN_PASSWORD = "bebe"
ADMIN_PASSWORD_HASH = generate_password_hash(ADMIN_PASSWORD)

app = Flask(__name__)
app.secret_key = "replace-with-a-long-random-secret-8f3a9c2b1d5e7f9"
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SECURE"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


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
                client_id           TEXT UNIQUE,
                love_answer         TEXT,
                legit_answer        TEXT,
                why_answer          TEXT,
                final_answer        TEXT,
                selected_button     TEXT,
                created_at          TEXT NOT NULL,
                completed_at        TEXT,
                updated_at          TEXT
            )
        """)
        conn.commit()
        # Migrate older tables that don't have client_id / updated_at columns
        try:
            conn.execute("ALTER TABLE journey ADD COLUMN client_id TEXT")
        except Exception:
            pass
        try:
            conn.execute("ALTER TABLE journey ADD COLUMN updated_at TEXT")
        except Exception:
            pass
        conn.commit()


init_db()


# ---------------- ADMIN AUTH ----------------
def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return redirect(url_for("admin_login"))
        return f(*args, **kwargs)
    return wrapper


# ---------------- HELPERS ----------------
def now_iso():
    return datetime.utcnow().isoformat(timespec="seconds")


def get_or_create_journey(client_id):
    """Return the journey row id for a client_id, creating it if needed."""
    if not client_id:
        return None
    with get_db() as conn:
        row = conn.execute(
            "SELECT id FROM journey WHERE client_id=?", (client_id,)
        ).fetchone()
        if row:
            return row["id"]
        cur = conn.execute(
            "INSERT INTO journey (client_id, created_at, updated_at) VALUES (?, ?, ?)",
            (client_id, now_iso(), now_iso()),
        )
        conn.commit()
        return cur.lastrowid


# ---------------- PUBLIC ROUTES ----------------
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/session/start", methods=["POST"])
def start_session():
    """Called from JS on first interaction. Uses client_id instead of a cookie."""
    data = request.get_json(silent=True) or {}
    client_id = (data.get("client_id") or "").strip()
    if not client_id:
        return jsonify({"ok": False, "error": "Missing client_id"}), 400

    try:
        jid = get_or_create_journey(client_id)
        print(f"[start_session] client_id={client_id} → jid={jid}", flush=True)
        return jsonify({"ok": True, "id": jid})
    except Exception as e:
        print(f"[start_session] ERROR: {e}", flush=True)
        return jsonify({"ok": False, "error": str(e)}), 500


@app.route("/api/save/love", methods=["POST"])
def save_love():
    data = request.get_json(silent=True) or {}
    answer = (data.get("answer") or "").strip()
    client_id = (data.get("client_id") or "").strip()
    if answer not in ("YES", "NO"):
        return jsonify({"ok": False, "error": "Invalid answer"}), 400

    jid = get_or_create_journey(client_id)
    if not jid:
        return jsonify({"ok": False, "error": "Missing client_id"}), 400

    with get_db() as conn:
        conn.execute(
            "UPDATE journey SET love_answer=?, updated_at=? WHERE id=?",
            (answer, now_iso(), jid),
        )
        conn.commit()
    print(f"[save_love] jid={jid} answer={answer}", flush=True)
    return jsonify({"ok": True})


@app.route("/api/save/legit", methods=["POST"])
def save_legit():
    data = request.get_json(silent=True) or {}
    answer = (data.get("answer") or "").strip()
    client_id = (data.get("client_id") or "").strip()
    if answer not in ("YES", "ATIK"):
        return jsonify({"ok": False, "error": "Invalid answer"}), 400

    jid = get_or_create_journey(client_id)
    if not jid:
        return jsonify({"ok": False, "error": "Missing client_id"}), 400

    with get_db() as conn:
        conn.execute(
            "UPDATE journey SET legit_answer=?, updated_at=? WHERE id=?",
            (answer, now_iso(), jid),
        )
        conn.commit()
    print(f"[save_legit] jid={jid} answer={answer}", flush=True)
    return jsonify({"ok": True})


@app.route("/api/save/why", methods=["POST"])
def save_why():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    client_id = (data.get("client_id") or "").strip()
    if len(text) > 5000:
        return jsonify({"ok": False, "error": "Too long"}), 400

    jid = get_or_create_journey(client_id)
    if not jid:
        return jsonify({"ok": False, "error": "Missing client_id"}), 400

    with get_db() as conn:
        conn.execute(
            "UPDATE journey SET why_answer=?, updated_at=? WHERE id=?",
            (text or "(no answer)", now_iso(), jid),
        )
        conn.commit()
    print(f"[save_why] jid={jid} len={len(text)}", flush=True)
    return jsonify({"ok": True})


@app.route("/api/save/final", methods=["POST"])
def save_final():
    data = request.get_json(silent=True) or {}
    button = (data.get("button") or "").strip()
    client_id = (data.get("client_id") or "").strip()
    allowed = {
        "SORRY, NO 💔": "NO",
        "NOT YET 🥹": "NOT_YET",
        "YES, OF COURSE! ❤️": "YES",
    }
    if button not in allowed:
        return jsonify({"ok": False, "error": "Invalid button"}), 400

    jid = get_or_create_journey(client_id)
    if not jid:
        return jsonify({"ok": False, "error": "Missing client_id"}), 400

    final = allowed[button]
    completed = now_iso() if final == "YES" else None
    with get_db() as conn:
        conn.execute(
            """UPDATE journey
               SET final_answer=?, selected_button=?, completed_at=?, updated_at=?
               WHERE id=?""",
            (final, button, completed, now_iso(), jid),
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
        rows = conn.execute(
            "SELECT * FROM journey ORDER BY id DESC"
        ).fetchall()
    return render_template("admin_dashboard.html", journeys=[dict(r) for r in rows])


@app.route("/admin/delete/<int:jid>", methods=["POST"])
@login_required
def admin_delete(jid):
    with get_db() as conn:
        conn.execute("DELETE FROM journey WHERE id=?", (jid,))
        conn.commit()
    flash(f"Journey #{jid} deleted.", "success")
    return redirect(url_for("admin_dashboard"))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=False, host="0.0.0.0", port=port)