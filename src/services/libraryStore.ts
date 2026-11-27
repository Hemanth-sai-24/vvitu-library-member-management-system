import {
  ActivityLog,
  AuthSession,
  FinePayment,
  LibraryDatabaseState,
  Member,
  Membership,
  PaymentStatus,
  Role,
  UserAccount,
} from '../types';
import {
  computeMembershipStatus,
  createSeedDatabase,
  formatISODate,
} from '../data/seedData';

const STORAGE_KEY = 'vvitu_lmms_demo_db_v1';

export const DEFAULT_API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() || '';

export function loadDemoDatabase(): LibraryDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      saveDemoDatabase(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as LibraryDatabaseState;
    if (!parsed.members || !parsed.memberships || !parsed.fines || !parsed.users) {
      const seed = createSeedDatabase();
      saveDemoDatabase(seed);
      return seed;
    }
    // Recompute expiry status accurately against today's date
    parsed.memberships = parsed.memberships.map((m) => ({
      ...m,
      Status: computeMembershipStatus(m.Expiry_Date),
    }));
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    saveDemoDatabase(seed);
    return seed;
  }
}

export function saveDemoDatabase(state: LibraryDatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function resetDemoDatabase(): LibraryDatabaseState {
  const seed = createSeedDatabase();
  saveDemoDatabase(seed);
  return seed;
}

export function generateNextId(prefix: string, existingIds: string[]): string {
  const year = new Date().getFullYear();
  const pattern = new RegExp(`^${prefix}-${year}-(\\d+)$`);
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(pattern);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

export function generateSimpleNextId(prefix: string, existingIds: string[]): string {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  let maxNum = 0;
  for (const id of existingIds) {
    const match = id.match(pattern);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
}

export function createLogEntry(
  existingLogs: ActivityLog[],
  actorUsername: string,
  actorRole: Role,
  action: string,
  targetId: string,
  details: string
): ActivityLog {
  const maxNum = existingLogs.reduce((acc, l) => {
    const m = l.Log_ID.match(/^LOG-(\d+)$/);
    return m ? Math.max(acc, parseInt(m[1], 10)) : acc;
  }, 1000);
  return {
    Log_ID: `LOG-${maxNum + 1}`,
    Timestamp: new Date().toISOString(),
    Actor_Username: actorUsername,
    Actor_Role: actorRole,
    Action: action,
    Target_ID: targetId,
    Details: details,
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateMemberInput(
  member: Member,
  existingMembers: Member[],
  isEdit: boolean
): ValidationResult {
  const id = member.Member_ID.trim();
  const name = member.Member_Name.trim();
  const email = member.Email.trim();
  const phone = member.Phone.replace(/\s+/g, '');

  if (!id || id.length < 4) {
    return { valid: false, error: 'Member ID must be at least 4 characters (e.g., 2025DADBT10175).' };
  }
  if (!isEdit && existingMembers.some((m) => m.Member_ID.toLowerCase() === id.toLowerCase())) {
    return { valid: false, error: `Member ID "${id}" is already registered.` };
  }
  if (!name || name.length < 2) {
    return { valid: false, error: 'Please enter a valid Member Name.' };
  }
  if (!member.Department.trim()) {
    return { valid: false, error: 'Please select a Department.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Please enter a valid university email address.' };
  }
  if (!/^\d{10}$/.test(phone)) {
    return { valid: false, error: 'Phone number must be a 10-digit mobile number.' };
  }
  return { valid: true };
}

export function validateMembershipInput(startDate: string, expiryDate: string): ValidationResult {
  if (!startDate || !expiryDate) {
    return { valid: false, error: 'Both Start Date and Expiry Date are required.' };
  }
  if (expiryDate <= startDate) {
    return { valid: false, error: 'Expiry Date must be later than Start Date.' };
  }
  return { valid: true };
}

export function validateFineInput(amount: number, fineDate: string): ValidationResult {
  if (!Number.isFinite(amount) || amount <= 0 || amount > 50000) {
    return { valid: false, error: 'Fine amount must be between ₹1 and ₹50,000.' };
  }
  if (!fineDate) {
    return { valid: false, error: 'Fine date is required.' };
  }
  return { valid: true };
}

export function addMonthsToDate(isoDate: string, months: number): string {
  const base = new Date(`${isoDate}T00:00:00`);
  base.setMonth(base.getMonth() + months);
  return formatISODate(base);
}

/** Optional live health check for a user-configured Python Flask backend */
export async function checkPythonBackendHealth(baseUrl: string): Promise<{
  reachable: boolean;
  database?: string;
  message: string;
}> {
  const cleanUrl = baseUrl.trim().replace(/\/+$/, '');
  if (!cleanUrl) {
    return {
      reachable: false,
      message: 'No Python backend URL configured. Running in self-contained Demo Mode.',
    };
  }
  try {
    const parsed = new URL(cleanUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        reachable: false,
        message: 'Backend URL must use http:// or https://.',
      };
    }
  } catch {
    return {
      reachable: false,
      message: 'Please enter a valid backend URL (e.g., http://localhost:5000/api).',
    };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(`${cleanUrl}/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      return { reachable: false, message: `Backend responded with HTTP ${res.status}.` };
    }
    const data = (await res.json()) as { status?: string; database?: string };
    return {
      reachable: true,
      database: data.database || 'MySQL',
      message: `Connected to Python Flask API (${data.database || 'MySQL'} ready).`,
    };
  } catch {
    return {
      reachable: false,
      message: 'Python backend unreachable. Demo Mode remains active so all features work without interruption.',
    };
  }
}

export async function authenticateUser(
  usernameInput: string,
  passwordInput: string,
  expectedRole: Role | 'Any',
  db: LibraryDatabaseState,
  apiBaseUrl: string
): Promise<{
  session?: AuthSession;
  updatedUsers?: UserAccount[];
  log?: ActivityLog;
  error?: string;
}> {
  const username = usernameInput.trim();
  const password = passwordInput;

  if (!username || !password) {
    return { error: 'Please enter both Username / Member ID and Password.' };
  }

  // Attempt Live Python Flask API if configured
  if (apiBaseUrl.trim()) {
    try {
      const cleanUrl = apiBaseUrl.trim().replace(/\/+$/, '');
      const res = await fetch(`${cleanUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        const payload = (await res.json()) as { user: UserAccount; token: string };
        if (expectedRole !== 'Any' && payload.user.Role !== expectedRole) {
          return {
            error: `This account belongs to the ${payload.user.Role} role. Please select the ${payload.user.Role} tab.`,
          };
        }
        return {
          session: { user: payload.user, token: payload.token, mode: 'live' },
        };
      }
      if (res.status === 401 || res.status === 403) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        return { error: errData.error || 'Invalid login credentials.' };
      }
    } catch {
      // Fall through cleanly to Demo Mode if backend is offline
    }
  }

  // Demo Mode authentication (also supports logging in by Member_ID for any registered member!)
  const existingUser = db.users.find(
    (u) =>
      u.Username.toLowerCase() === username.toLowerCase() ||
      u.Email.toLowerCase() === username.toLowerCase() ||
      (u.Linked_Member_ID && u.Linked_Member_ID.toLowerCase() === username.toLowerCase())
  );

  if (existingUser) {
    if (existingUser.Account_Status !== 'Active') {
      return { error: 'This user account is currently inactive. Contact the Administrator.' };
    }
    const validPassword = existingUser.Demo_Password || 'password123';
    if (password !== validPassword) {
      return { error: 'Invalid credentials. Please verify your username and password.' };
    }
    if (expectedRole !== 'Any' && existingUser.Role !== expectedRole) {
      return {
        error: `Account "${existingUser.Username}" is registered as ${existingUser.Role}. Switch role tab to sign in.`,
      };
    }

    const nowIso = new Date().toISOString();
    const updatedUser: UserAccount = { ...existingUser, Last_Login: nowIso };
    const updatedUsers = db.users.map((u) =>
      u.User_ID === existingUser.User_ID ? updatedUser : u
    );
    const log = createLogEntry(
      db.logs,
      existingUser.Username,
      existingUser.Role,
      'User Login',
      existingUser.User_ID,
      `Signed into ${existingUser.Role} portal (Demo Mode).`
    );
    return {
      session: {
        user: updatedUser,
        token: `demo-session-${Date.now()}`,
        mode: 'demo',
      },
      updatedUsers,
      log,
    };
  }

  // Also allow any registered Member from Member table to sign in with Member_ID + 'password123'
  const matchedMember = db.members.find(
    (m) =>
      m.Member_ID.toLowerCase() === username.toLowerCase() ||
      m.Email.toLowerCase() === username.toLowerCase()
  );

  if (matchedMember && password === 'password123') {
    if (expectedRole !== 'Any' && expectedRole !== 'Member') {
      return {
        error: `Member ID "${matchedMember.Member_ID}" is a Member account. Switch to the Member role tab.`,
      };
    }
    const synthesizedUser: UserAccount = {
      User_ID: generateSimpleNextId('USR', db.users.map((u) => u.User_ID)),
      Username: matchedMember.Member_ID,
      Full_Name: matchedMember.Member_Name,
      Email: matchedMember.Email,
      Role: 'Member',
      Linked_Member_ID: matchedMember.Member_ID,
      Account_Status: 'Active',
      Last_Login: new Date().toISOString(),
      Demo_Password: 'password123',
    };
    const log = createLogEntry(
      db.logs,
      synthesizedUser.Username,
      'Member',
      'User Login',
      matchedMember.Member_ID,
      `Member ${matchedMember.Member_Name} signed into Member portal.`
    );
    return {
      session: {
        user: synthesizedUser,
        token: `demo-session-${Date.now()}`,
        mode: 'demo',
      },
      updatedUsers: [...db.users, synthesizedUser],
      log,
    };
  }

  return { error: 'Invalid username or password. Please check your credentials and try again.' };
}

export function exportDatabaseToJSON(db: LibraryDatabaseState): void {
  const sanitized = {
    exportedAt: new Date().toISOString(),
    institution: 'Vasireddy Venkatadri International Technological University (VVITU)',
    system: 'Library Member Management System',
    tables: {
      Member: db.members,
      Membership: db.memberships,
      Fine_Payment: db.fines,
      User_Account: db.users.map(({ Demo_Password: _pw, ...safeUser }) => safeUser),
      Activity_Log: db.logs,
    },
  };
  const blob = new Blob([JSON.stringify(sanitized, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `vvitu-library-backup-${formatISODate(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportMembersToCSV(
  members: Member[],
  memberships: Membership[],
  fines: FinePayment[]
): void {
  const headers = [
    'Member_ID',
    'Member_Name',
    'Department',
    'Email',
    'Phone',
    'Member_Type',
    'Latest_Membership_ID',
    'Expiry_Date',
    'Membership_Status',
    'Pending_Fines_INR',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const rows = members.map((member) => {
    const latestMembership = memberships
      .filter((ms) => ms.Member_ID === member.Member_ID)
      .sort((a, b) => b.Expiry_Date.localeCompare(a.Expiry_Date))[0];
    const pendingTotal = fines
      .filter((f) => f.Member_ID === member.Member_ID && f.Payment_Status === 'Pending')
      .reduce((sum, f) => sum + f.Amount, 0);

    return [
      member.Member_ID,
      member.Member_Name,
      member.Department,
      member.Email,
      member.Phone,
      member.Member_Type,
      latestMembership?.Membership_ID || 'None',
      latestMembership?.Expiry_Date || '—',
      latestMembership?.Status || 'None',
      pendingTotal.toFixed(2),
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `vvitu-library-members-${formatISODate(new Date())}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function formatCurrencyINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatReadableDate(isoDate: string): string {
  if (!isoDate) return '—';
  const d = new Date(isoDate.includes('T') ? isoDate : `${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoTimestamp: string): string {
  if (!isoTimestamp) return '—';
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return isoTimestamp;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getMemberLatestMembership(
  memberId: string,
  memberships: Membership[]
): Membership | undefined {
  return memberships
    .filter((m) => m.Member_ID === memberId)
    .sort((a, b) => b.Expiry_Date.localeCompare(a.Expiry_Date))[0];
}

export function getMemberFineSummary(
  memberId: string,
  fines: FinePayment[]
): { pendingCount: number; pendingAmount: number; paidAmount: number; totalCount: number } {
  const memberFines = fines.filter((f) => f.Member_ID === memberId);
  let pendingCount = 0;
  let pendingAmount = 0;
  let paidAmount = 0;
  for (const fine of memberFines) {
    if (fine.Payment_Status === 'Pending') {
      pendingCount += 1;
      pendingAmount += fine.Amount;
    } else {
      paidAmount += fine.Amount;
    }
  }
  return { pendingCount, pendingAmount, paidAmount, totalCount: memberFines.length };
}

export function toggleFineStatus(current: PaymentStatus): PaymentStatus {
  return current === 'Paid' ? 'Pending' : 'Paid';
}
