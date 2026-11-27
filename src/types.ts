export type Role = 'Administrator' | 'Librarian' | 'Member';

export type MemberType = 'Student' | 'Faculty';

export type MembershipStatus = 'Active' | 'Expired';

export type PaymentStatus = 'Paid' | 'Pending';

export type AccountStatus = 'Active' | 'Inactive';

export interface Member {
  Member_ID: string;
  Member_Name: string;
  Department: string;
  Email: string;
  Phone: string;
  Member_Type: MemberType;
}

export interface Membership {
  Membership_ID: string;
  Member_ID: string;
  Start_Date: string; // YYYY-MM-DD
  Expiry_Date: string; // YYYY-MM-DD
  Status: MembershipStatus;
}

export interface FinePayment {
  Fine_ID: string;
  Member_ID: string;
  Amount: number;
  Fine_Date: string; // YYYY-MM-DD
  Payment_Status: PaymentStatus;
  Note?: string;
}

export interface UserAccount {
  User_ID: string;
  Username: string;
  Full_Name: string;
  Email: string;
  Role: Role;
  Linked_Member_ID?: string;
  Account_Status: AccountStatus;
  Last_Login: string;
  /** Demo mode local verification only; backend stores salted scrypt/pbkdf2 hashes */
  Demo_Password?: string;
}

export interface ActivityLog {
  Log_ID: string;
  Timestamp: string;
  Actor_Username: string;
  Actor_Role: Role;
  Action: string;
  Target_ID: string;
  Details: string;
}

export interface AuthSession {
  user: UserAccount;
  token: string; // Held strictly in memory, never localStorage
  mode: 'demo' | 'live';
}

export type ToastVariant = 'success' | 'error' | 'info' | 'warning';

export interface ToastNotification {
  id: string;
  title: string;
  message?: string;
  variant: ToastVariant;
}

export type NavSection =
  | 'dashboard'
  | 'members'
  | 'register'
  | 'memberships'
  | 'fines'
  | 'search'
  | 'user-accounts'
  | 'activity-monitor'
  | 'system-setup'
  | 'my-profile'
  | 'my-membership'
  | 'my-fines';

export interface LibraryDatabaseState {
  members: Member[];
  memberships: Membership[];
  fines: FinePayment[];
  users: UserAccount[];
  logs: ActivityLog[];
}
