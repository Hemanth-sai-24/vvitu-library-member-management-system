"""
VVITU Library Member Management System — Python Flask Backend
Institution: Vasireddy Venkatadri International Technological University (VVITU)
Database: MySQL (Member, Membership, Fine_Payment, User_Account, Activity_Log)
"""

from datetime import date, datetime, timedelta, timezone
from functools import wraps
import hashlib
import hmac
import json
import base64
import os
import re
import secrets
from typing import Any, Callable

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error as MySQLError
from werkzeug.security import check_password_hash, generate_password_hash

load_dotenv()

app = Flask(__name__)

# Restrict CORS to configured frontend origin (never wildcard on authenticated routes)
ALLOWED_ORIGIN = os.getenv("ALLOWED_ORIGIN", "http://localhost:3000")
CORS(
    app,
    resources={r"/api/*": {"origins": [ALLOWED_ORIGIN]}},
    supports_credentials=False,
    allow_headers=["Content-Type", "Authorization"],
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)

# Secret key from environment with cryptographically random runtime fallback
SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_hex(32)
TOKEN_TTL_HOURS = int(os.getenv("TOKEN_TTL_HOURS", "8"))


# ---------------------------------------------------------------------------
# Database Connection Helper
# ---------------------------------------------------------------------------
def get_db():
    return mysql.connector.connect(
        host=os.getenv("MYSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MYSQL_PORT", "3306")),
        user=os.getenv("MYSQL_USER", "root"),
        password=os.getenv("MYSQL_PASSWORD", ""),
        database=os.getenv("MYSQL_DATABASE", "vvitu_library_db"),
        autocommit=False,
    )


# ---------------------------------------------------------------------------
# Signed Bearer Token Authentication (HMAC-SHA256)
# ---------------------------------------------------------------------------
def issue_token(user: dict[str, Any]) -> str:
    payload = {
        "uid": user["User_ID"],
        "username": user["Username"],
        "role": user["Role"],
        "linked_member_id": user.get("Linked_Member_ID"),
        "exp": int((datetime.now(timezone.utc) + timedelta(hours=TOKEN_TTL_HOURS)).timestamp()),
    }
    encoded = base64.urlsafe_b64encode(json.dumps(payload).encode("utf-8")).decode("utf-8")
    sig = hmac.new(SECRET_KEY.encode("utf-8"), encoded.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{encoded}.{sig}"


def verify_token(token: str) -> dict[str, Any] | None:
    try:
        encoded, sig = token.split(".", 1)
        expected = hmac.new(
            SECRET_KEY.encode("utf-8"), encoded.encode("utf-8"), hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(sig, expected):
            return None
        payload = json.loads(base64.urlsafe_b64decode(encoded.encode("utf-8")).decode("utf-8"))
        if payload.get("exp", 0) < int(datetime.now(timezone.utc).timestamp()):
            return None
        return payload
    except Exception:
        return None


def require_roles(*allowed_roles: str) -> Callable:
    def decorator(fn: Callable) -> Callable:
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get("Authorization", "")
            if not auth_header.startswith("Bearer "):
                return jsonify({"error": "Authentication required."}), 401
            token = auth_header.split(" ", 1)[1].strip()
            claims = verify_token(token)
            if not claims:
                return jsonify({"error": "Invalid or expired session token."}), 401
            if allowed_roles and claims.get("role") not in allowed_roles:
                return jsonify({"error": "Insufficient permissions for this action."}), 403
            g.current_user = claims
            return fn(*args, **kwargs)

        return wrapper

    return decorator


# ---------------------------------------------------------------------------
# Audit Log & Validation Helpers
# ---------------------------------------------------------------------------
def write_audit_log(cursor, actor_username: str, actor_role: str, action: str, target_id: str, details: str):
    log_id = f"LOG-{int(datetime.now(timezone.utc).timestamp() * 1000) % 10000000}"
    cursor.execute(
        """
        INSERT INTO Activity_Log (Log_ID, Timestamp, Actor_Username, Actor_Role, Action, Target_ID, Details)
        VALUES (%s, NOW(), %s, %s, %s, %s, %s)
        """,
        (log_id, actor_username, actor_role, action, target_id, details[:500]),
    )


def compute_status(expiry_str: str) -> str:
    today_str = date.today().isoformat()
    return "Expired" if expiry_str < today_str else "Active"


def is_valid_email(email: str) -> bool:
    return bool(re.match(r"^[^\s@]+@[^\s@]+\.[^\s@]+$", email or ""))


def is_valid_phone(phone: str) -> bool:
    return bool(re.match(r"^\d{10}$", (phone or "").replace(" ", "")))


def bootstrap_default_users():
    """Seeds initial hashed accounts if User_Account table is empty and INITIAL_DEMO_PASSWORD is set."""
    initial_pw = (os.getenv("INITIAL_DEMO_PASSWORD") or "").strip()
    if not initial_pw:
        return
    conn = None
    try:
        conn = get_db()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT COUNT(*) AS cnt FROM User_Account")
        if cursor.fetchone()["cnt"] == 0:
            hashed = generate_password_hash(initial_pw)
            seed_users = [
                ("USR-001", "admin", "Dr. R. Srinivasa Rao", "admin.library@vvitu.ac.in", hashed, "Administrator", None),
                ("USR-002", "librarian", "Smt. M. Anitha Devi", "librarian@vvitu.ac.in", hashed, "Librarian", None),
                ("USR-003", "2025DADBT10169", "Hemanth Sai", "hemanthsai.169@vvitu.ac.in", hashed, "Member", "2025DADBT10169"),
            ]
            cursor.executemany(
                """
                INSERT INTO User_Account
                  (User_ID, Username, Full_Name, Email, Password_Hash, Role, Linked_Member_ID, Account_Status)
                VALUES (%s, %s, %s, %s, %s, %s, %s, 'Active')
                """,
                seed_users,
            )
            conn.commit()
    except MySQLError:
        pass
    finally:
        if conn and conn.is_connected():
            conn.close()


# ---------------------------------------------------------------------------
# Health Check
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health():
    try:
        conn = get_db()
        conn.close()
        return jsonify({"status": "ok", "database": "MySQL Connected"})
    except MySQLError as exc:
        return jsonify({"status": "error", "database": str(exc)}), 500


# ---------------------------------------------------------------------------
# Module 1: Login Module
# ---------------------------------------------------------------------------
@app.post("/api/auth/login")
def login():
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()
    password = data.get("password") or ""
    if not username or not password:
        return jsonify({"error": "Username and password are required."}), 400

    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT User_ID, Username, Full_Name, Email, Password_Hash, Role, Linked_Member_ID, Account_Status, Last_Login
            FROM User_Account
            WHERE Username = %s OR Email = %s OR Linked_Member_ID = %s
            LIMIT 1
            """,
            (username, username, username),
        )
        user = cursor.fetchone()
        if not user or not check_password_hash(user["Password_Hash"], password):
            return jsonify({"error": "Invalid login credentials."}), 401
        if user["Account_Status"] != "Active":
            return jsonify({"error": "Account is inactive. Contact the Administrator."}), 403

        cursor.execute(
            "UPDATE User_Account SET Last_Login = NOW() WHERE User_ID = %s",
            (user["User_ID"],),
        )
        write_audit_log(
            cursor,
            user["Username"],
            user["Role"],
            "User Login",
            user["User_ID"],
            f"Authenticated into {user['Role']} portal.",
        )
        conn.commit()

        user.pop("Password_Hash", None)
        if user.get("Last_Login"):
            user["Last_Login"] = str(user["Last_Login"])
        token = issue_token(user)
        return jsonify({"user": user, "token": token})
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Modules 2, 3 & 6: Member Registration, Management & Search
# ---------------------------------------------------------------------------
@app.get("/api/members")
@require_roles("Administrator", "Librarian")
def list_members():
    q = (request.args.get("q") or "").strip()
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        if q:
            like_q = f"%{q}%"
            cursor.execute(
                """
                SELECT Member_ID, Member_Name, Department, Email, Phone, Member_Type
                FROM Member
                WHERE Member_ID LIKE %s OR Member_Name LIKE %s OR Department LIKE %s
                ORDER BY Member_Name ASC
                """,
                (like_q, like_q, like_q),
            )
        else:
            cursor.execute(
                "SELECT Member_ID, Member_Name, Department, Email, Phone, Member_Type FROM Member ORDER BY Member_Name ASC"
            )
        return jsonify({"members": cursor.fetchall()})
    finally:
        conn.close()


@app.get("/api/members/<member_id>")
@require_roles("Administrator", "Librarian", "Member")
def get_member(member_id: str):
    # Enforce member ownership check for Member role
    if g.current_user["role"] == "Member" and g.current_user.get("linked_member_id") != member_id:
        return jsonify({"error": "Members may only view their own profile."}), 403

    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT Member_ID, Member_Name, Department, Email, Phone, Member_Type FROM Member WHERE Member_ID = %s",
            (member_id,),
        )
        member = cursor.fetchone()
        if not member:
            return jsonify({"error": "Member not found."}), 404

        cursor.execute(
            "SELECT Membership_ID, Member_ID, DATE_FORMAT(Start_Date, '%%Y-%%m-%%d') AS Start_Date, DATE_FORMAT(Expiry_Date, '%%Y-%%m-%%d') AS Expiry_Date, Status FROM Membership WHERE Member_ID = %s ORDER BY Expiry_Date DESC",
            (member_id,),
        )
        memberships = cursor.fetchall()

        cursor.execute(
            "SELECT Fine_ID, Member_ID, CAST(Amount AS FLOAT) AS Amount, DATE_FORMAT(Fine_Date, '%%Y-%%m-%%d') AS Fine_Date, Payment_Status, Note FROM Fine_Payment WHERE Member_ID = %s ORDER BY Fine_Date DESC",
            (member_id,),
        )
        fines = cursor.fetchall()
        return jsonify({"member": member, "memberships": memberships, "fines": fines})
    finally:
        conn.close()


@app.post("/api/members")
@require_roles("Administrator", "Librarian")
def register_member():
    data = request.get_json(silent=True) or {}
    member_id = (data.get("Member_ID") or "").strip()
    name = (data.get("Member_Name") or "").strip()
    dept = (data.get("Department") or "").strip()
    email = (data.get("Email") or "").strip()
    phone = (data.get("Phone") or "").replace(" ", "")
    member_type = data.get("Member_Type") or "Student"

    if not member_id or not name or not dept or not is_valid_email(email) or not is_valid_phone(phone):
        return jsonify({"error": "Invalid member registration fields."}), 400
    if member_type not in ("Student", "Faculty"):
        return jsonify({"error": "Member_Type must be Student or Faculty."}), 400

    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            INSERT INTO Member (Member_ID, Member_Name, Department, Email, Phone, Member_Type)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (member_id, name, dept, email, phone, member_type),
        )
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Register Member",
            member_id,
            f"Registered {member_type} {name} ({dept}).",
        )
        conn.commit()
        return jsonify({"message": "Member registered successfully.", "Member_ID": member_id}), 201
    except MySQLError as exc:
        conn.rollback()
        return jsonify({"error": f"Unable to register member: {exc.msg}"}), 400
    finally:
        conn.close()


@app.put("/api/members/<member_id>")
@require_roles("Administrator", "Librarian")
def update_member(member_id: str):
    data = request.get_json(silent=True) or {}
    name = (data.get("Member_Name") or "").strip()
    dept = (data.get("Department") or "").strip()
    email = (data.get("Email") or "").strip()
    phone = (data.get("Phone") or "").replace(" ", "")
    member_type = data.get("Member_Type") or "Student"

    if not name or not dept or not is_valid_email(email) or not is_valid_phone(phone):
        return jsonify({"error": "Invalid member update fields."}), 400
    if member_type not in ("Student", "Faculty"):
        return jsonify({"error": "Member_Type must be Student or Faculty."}), 400

    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE Member
            SET Member_Name = %s, Department = %s, Email = %s, Phone = %s, Member_Type = %s
            WHERE Member_ID = %s
            """,
            (name, dept, email, phone, member_type, member_id),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Member not found."}), 404
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Update Member Details",
            member_id,
            f"Updated details for {name} ({dept}).",
        )
        conn.commit()
        return jsonify({"message": "Member updated successfully."})
    finally:
        conn.close()


@app.delete("/api/members/<member_id>")
@require_roles("Administrator", "Librarian")
def delete_member(member_id: str):
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM Member WHERE Member_ID = %s", (member_id,))
        if cursor.rowcount == 0:
            return jsonify({"error": "Member not found."}), 404
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Delete Member",
            member_id,
            f"Deleted member {member_id} and cascaded linked records.",
        )
        conn.commit()
        return jsonify({"message": "Member deleted successfully."})
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Module 4: Membership Module (Issue & Renewals)
# ---------------------------------------------------------------------------
@app.get("/api/memberships")
@require_roles("Administrator", "Librarian")
def list_memberships():
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        # Keep expired statuses synchronized
        cursor.execute("UPDATE Membership SET Status = 'Expired' WHERE Expiry_Date < CURDATE() AND Status = 'Active'")
        conn.commit()
        cursor.execute(
            """
            SELECT Membership_ID, Member_ID,
                   DATE_FORMAT(Start_Date, '%%Y-%%m-%%d') AS Start_Date,
                   DATE_FORMAT(Expiry_Date, '%%Y-%%m-%%d') AS Expiry_Date,
                   Status
            FROM Membership
            ORDER BY Expiry_Date ASC
            """
        )
        return jsonify({"memberships": cursor.fetchall()})
    finally:
        conn.close()


@app.post("/api/memberships")
@require_roles("Administrator", "Librarian")
def issue_membership():
    data = request.get_json(silent=True) or {}
    member_id = (data.get("Member_ID") or "").strip()
    start_date = (data.get("Start_Date") or "").strip()
    expiry_date = (data.get("Expiry_Date") or "").strip()

    if not member_id or not start_date or not expiry_date or expiry_date <= start_date:
        return jsonify({"error": "Valid Member_ID, Start_Date, and Expiry_Date (> Start_Date) are required."}), 400

    membership_id = f"MEM-{date.today().year}-{secrets.randbelow(900) + 100}"
    status = compute_status(expiry_date)

    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Membership (Membership_ID, Member_ID, Start_Date, Expiry_Date, Status)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (membership_id, member_id, start_date, expiry_date, status),
        )
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Issue Membership",
            membership_id,
            f"Issued membership {membership_id} to {member_id} until {expiry_date}.",
        )
        conn.commit()
        return jsonify({"Membership_ID": membership_id, "Status": status}), 201
    finally:
        conn.close()


@app.patch("/api/memberships/<membership_id>/renew")
@require_roles("Administrator", "Librarian")
def renew_membership(membership_id: str):
    data = request.get_json(silent=True) or {}
    new_expiry = (data.get("Expiry_Date") or "").strip()
    if not new_expiry or new_expiry <= date.today().isoformat():
        return jsonify({"error": "Renewed Expiry_Date must be a future date."}), 400

    status = compute_status(new_expiry)
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE Membership SET Expiry_Date = %s, Status = %s WHERE Membership_ID = %s",
            (new_expiry, status, membership_id),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Membership not found."}), 404
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Renew Membership",
            membership_id,
            f"Renewed membership {membership_id} through {new_expiry} ({status}).",
        )
        conn.commit()
        return jsonify({"Membership_ID": membership_id, "Expiry_Date": new_expiry, "Status": status})
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Module 5: Fine Management Module
# ---------------------------------------------------------------------------
@app.get("/api/fines")
@require_roles("Administrator", "Librarian")
def list_fines():
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT Fine_ID, Member_ID, CAST(Amount AS FLOAT) AS Amount,
                   DATE_FORMAT(Fine_Date, '%%Y-%%m-%%d') AS Fine_Date,
                   Payment_Status, Note
            FROM Fine_Payment
            ORDER BY Fine_Date DESC
            """
        )
        return jsonify({"fines": cursor.fetchall()})
    finally:
        conn.close()


@app.post("/api/fines")
@require_roles("Administrator", "Librarian")
def record_fine():
    data = request.get_json(silent=True) or {}
    member_id = (data.get("Member_ID") or "").strip()
    fine_date = (data.get("Fine_Date") or date.today().isoformat()).strip()
    payment_status = data.get("Payment_Status") or "Pending"
    note = (data.get("Note") or "").strip()[:255]
    try:
        amount = float(data.get("Amount", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid fine amount."}), 400

    if not member_id or amount <= 0 or payment_status not in ("Paid", "Pending"):
        return jsonify({"error": "Valid Member_ID, positive Amount, and Payment_Status are required."}), 400

    fine_id = f"FINE-{date.today().year}-{secrets.randbelow(900) + 100}"
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO Fine_Payment (Fine_ID, Member_ID, Amount, Fine_Date, Payment_Status, Note)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (fine_id, member_id, amount, fine_date, payment_status, note or None),
        )
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Record Fine",
            fine_id,
            f"Recorded ₹{amount:.2f} fine ({payment_status}) for {member_id}.",
        )
        conn.commit()
        return jsonify({"Fine_ID": fine_id}), 201
    finally:
        conn.close()


@app.patch("/api/fines/<fine_id>/status")
@require_roles("Administrator", "Librarian")
def update_fine_status(fine_id: str):
    data = request.get_json(silent=True) or {}
    payment_status = data.get("Payment_Status")
    if payment_status not in ("Paid", "Pending"):
        return jsonify({"error": "Payment_Status must be Paid or Pending."}), 400

    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE Fine_Payment SET Payment_Status = %s WHERE Fine_ID = %s",
            (payment_status, fine_id),
        )
        if cursor.rowcount == 0:
            return jsonify({"error": "Fine record not found."}), 404
        write_audit_log(
            cursor,
            g.current_user["username"],
            g.current_user["role"],
            "Update Payment Status",
            fine_id,
            f"Updated fine {fine_id} payment status to {payment_status}.",
        )
        conn.commit()
        return jsonify({"Fine_ID": fine_id, "Payment_Status": payment_status})
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Administrator: User Accounts & Activity Monitoring
# ---------------------------------------------------------------------------
@app.get("/api/admin/users")
@require_roles("Administrator")
def list_users():
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT User_ID, Username, Full_Name, Email, Role, Linked_Member_ID, Account_Status,
                   DATE_FORMAT(Last_Login, '%%Y-%%m-%%dT%%H:%%i:%%sZ') AS Last_Login
            FROM User_Account
            ORDER BY User_ID ASC
            """
        )
        return jsonify({"users": cursor.fetchall()})
    finally:
        conn.close()


@app.get("/api/admin/logs")
@require_roles("Administrator")
def list_logs():
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            """
            SELECT Log_ID, DATE_FORMAT(Timestamp, '%%Y-%%m-%%dT%%H:%%i:%%sZ') AS Timestamp,
                   Actor_Username, Actor_Role, Action, Target_ID, Details
            FROM Activity_Log
            ORDER BY Timestamp DESC
            LIMIT 200
            """
        )
        return jsonify({"logs": cursor.fetchall()})
    finally:
        conn.close()


if __name__ == "__main__":
    bootstrap_default_users()
    port = int(os.getenv("PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=False)
