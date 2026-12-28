import sqlite3
import os
from datetime import datetime
from functools import wraps

from flask import (
    Flask, render_template, request, jsonify,
    session, redirect, url_for, flash
)
from werkzeug.security import generate_password_hash, check_password_hash

# ------------------------------------------------------------------
# CONFIG
# ------------------------------------------------------------------
APP_DIR = os.path.dirname(os.path.abspath(__file__))
DATABASE = os.environ.get("DB_PATH", os.path.join(APP_DIR, "database.db"))# 👉 CHANGE THIS PASSWORD BEFORE DEPLOYING / SHARING!
ADMIN_PASSWORD = "bebe"
ADMIN_PASSWORD_HASH = generate_password_hash(ADMIN_PASSWORD)

app = Flask(__name__)
app.secret_key = "replace-this-with-a-long-random-secret-key-8f3a9c2b1d"
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"


# ------------------------------------------------------------------
# DATABASE HELPERS
# ------------------------------------------------------------------
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS responses (
                id                  INTEGER PRIMARY KEY AUTOINCREMENT,
                final_answer        TEXT NOT NULL,
                selected_button     TEXT NOT NULL,
                personal_message    TEXT,
                created_at          TEXT NOT NULL,
                message_submitted_at TEXT
            )
        """)
        conn.commit()


# ------------------------------------------------------------------
# ADMIN AUTH DECORATOR
# ------------------------------------------------------------------
def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if not session.get("admin_logged_in"):
            return redirect(url_for("admin_login"))
        return f(*args, **kwargs)
    return wrapper


# ------------------------------------------------------------------
# PUBLIC ROUTES
# ------------------------------------------------------------------
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/save-answer", methods=["POST"])
def save_answer():
    """Called when the visitor clicks either YES button on the final question."""
    data = request.get_json(silent=True) or {}
    button = (data.get("selected_button") or "").strip()

    allowed = {"YES! ❤️", "YES, OF COURSE! 💗"}
    if button not in allowed:
        return jsonify({"ok": False, "error": "Invalid button selection."}), 400

    # Prevent duplicate accidental submissions from the same session
    if session.get("answer_saved_id"):
        return jsonify({
            "ok": True,
            "id": session["answer_saved_id"],
            "duplicate": True
        })

    now = datetime.utcnow().isoformat(timespec="seconds")
    try:
        with get_db() as conn:
            cur = conn.execute(
                """INSERT INTO responses
                   (final_answer, selected_button, created_at)
                   VALUES (?, ?, ?)""",
                ("YES", button, now),
            )
            conn.commit()
            new_id = cur.lastrowid
        session["answer_saved_id"] = new_id
        return jsonify({"ok": True, "id": new_id})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


@app.route("/api/save-message", methods=["POST"])
def save_message():
    """Called when the visitor submits the optional personal message."""
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()

    if len(message) > 3000:
        return jsonify({"ok": False, "error": "Message too long (max 3000 chars)."}), 400

    response_id = session.get("answer_saved_id")
    if not response_id:
        return jsonify({
            "ok": False,
            "error": "Please answer the final question first."
        }), 400

    now = datetime.utcnow().isoformat(timespec="seconds")
    try:
        with get_db() as conn:
            row = conn.execute(
                "SELECT id FROM responses WHERE id = ?", (response_id,)
            ).fetchone()
            if not row:
                return jsonify({"ok": False, "error": "Response not found."}), 404

            conn.execute(
                """UPDATE responses
                   SET personal_message = ?, message_submitted_at = ?
                   WHERE id = ?""",
                (message if message else "(no message)", now, response_id),
            )
            conn.commit()
        return jsonify({"ok": True})
    except Exception as e:
        return jsonify({"ok": False, "error": str(e)}), 500


# ------------------------------------------------------------------
# ADMIN ROUTES
# ------------------------------------------------------------------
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
            "SELECT * FROM responses ORDER BY id DESC"
        ).fetchall()
    responses = [dict(r) for r in rows]
    return render_template("admin_dashboard.html", responses=responses)


@app.route("/admin/delete/<int:response_id>", methods=["POST"])
@login_required
def admin_delete(response_id):
    with get_db() as conn:
        conn.execute("DELETE FROM responses WHERE id = ?", (response_id,))
        conn.commit()
    if session.get("answer_saved_id") == response_id:
        session.pop("answer_saved_id", None)
    flash(f"Response #{response_id} deleted.", "success")
    return redirect(url_for("admin_dashboard"))


# ------------------------------------------------------------------
# STARTUP
# ------------------------------------------------------------------
if __name__ == "__main__":
    init_db()
    print("=" * 55)
    print("  💝 New Year's Love Surprise is running!")
    print("  Public site   →  http://127.0.0.1:5000/")
    print("  Admin panel   →  http://127.0.0.1:5000/admin")
    print(f"  Admin password: {ADMIN_PASSWORD}")
    print("=" * 55)
    port = int(os.environ.get("PORT", 5000))
    app.run(debug=False, host="0.0.0.0", port=port)