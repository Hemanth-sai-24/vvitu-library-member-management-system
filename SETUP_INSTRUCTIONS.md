# VVITU Library Member Management System — Setup Instructions

**Institution:** Vasireddy Venkatadri International Technological University (VVITU), Nambur, Guntur – 522 508  
**Department:** Computer Science & Engineering  
**Architecture:** Web Frontend (HTML, CSS, JavaScript / React + Vite) · Python Backend (Flask) · MySQL Database

---

## 1. Quick Start (Interactive Demo Mode — No Database Required)

The web application works immediately in **Demo Mode** using browser storage if MySQL or Python is not running locally.

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser and sign in with any of the built-in demo accounts:

| Role | Username / Member ID | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Librarian** | `librarian` | `password123` | Register, search, update, delete members; issue & renew memberships; record fines & mark paid |
| **Administrator** | `admin` | `password123` | Manage user accounts, monitor system activity logs, export JSON backups, oversee records |
| **Student Member** | `2025DADBT10169` | `password123` | View personal profile, print digital member card, check membership status, view fine details |
| **Faculty Member** | `VVITU-FAC-001` | `password123` | View faculty member profile, membership validity, and fine clearance |

---

## 2. Full-Stack Setup with Python + MySQL

### Step 1: Configure MySQL Database
1. Start your local MySQL Server (MySQL 8.0+ or MariaDB).
2. Import the schema and sample VVITU records:
   ```bash
   mysql -u root -p < backend/database.sql
   ```
   This creates the `vvitu_library_db` database with the exact tables defined in Section 4.3 & 4.4 of the Project Report:
   - `Member` (`Member_ID`, `Member_Name`, `Department`, `Email`, `Phone`, `Member_Type`)
   - `Membership` (`Membership_ID`, `Member_ID`, `Start_Date`, `Expiry_Date`, `Status`)
   - `Fine_Payment` (`Fine_ID`, `Member_ID`, `Amount`, `Fine_Date`, `Payment_Status`, `Note`)
   - `User_Account` & `Activity_Log`

### Step 2: Run the Python Backend
1. Create and activate a Python virtual environment:
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate   # Windows: .venv\Scripts\activate
   ```
2. Install Python dependencies:
   ```bash
   pip install -r backend/requirements.txt
   ```
3. Configure environment variables:
   ```bash
   cp backend/.env.example backend/.env
   ```
   Edit `backend/.env` with your `MYSQL_USER`, `MYSQL_PASSWORD`, and a strong random `SECRET_KEY`.
4. Start the Flask server:
   ```bash
   python backend/app.py
   ```
   The API runs on `http://127.0.0.1:5000/api`.

### Step 3: Connect Frontend to Python API
- Either set `VITE_API_BASE_URL=http://127.0.0.1:5000/api` in your root `.env` file, **or**
- Open **Database & Setup** inside the running app and click **Test Python API**.

---

## 3. Verification Checklist (Project Report Section 5.2 Test Cases)

1. **Login with valid details** — Sign in as `librarian` / `password123` → Opens Librarian Dashboard.
2. **Login with invalid details** — Enter wrong password → Displays clear validation error alert.
3. **Register a new member** — Click **Register Member**, enter Member details → Record saved to Member table + Activity Log.
4. **Search for a member** — Use **Search & Status** with `2025DADBT10169` or `Aasritha` → Displays matching profile, membership status, and fines.
5. **Update member details** — Click Edit on any member row → Updates name, department, email, phone, or type.
6. **Renew a membership** — Open **Memberships & Renewals**, click **Renew** on an Expired member (`2025DADBT10171`) → Expiry date extends and status updates to `Active`.
7. **Check membership status** — Sign in as Member (`2025DADBT10169`) → View **Membership Status** and **Fine Details**.
