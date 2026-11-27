import { LibraryDatabaseState, MembershipStatus } from '../types';

export const VVITU_DEPARTMENTS = [
  'CSE',
  'CSE (AI)',
  'CSE (Data Science)',
  'IT',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
] as const;

export function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDaysISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return formatISODate(d);
}

export function offsetTimestampISO(hoursOffset: number): string {
  const d = new Date();
  d.setHours(d.getHours() + hoursOffset);
  return d.toISOString();
}

export function computeMembershipStatus(expiryDate: string): MembershipStatus {
  const today = formatISODate(new Date());
  return expiryDate < today ? 'Expired' : 'Active';
}

export function getDaysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(`${expiryDate}T00:00:00`);
  return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function createSeedDatabase(): LibraryDatabaseState {
  const members: LibraryDatabaseState['members'] = [
    {
      Member_ID: '2025DADBT10168',
      Member_Name: 'Aasritha',
      Department: 'CSE (Data Science)',
      Email: 'aasritha.168@vvitu.ac.in',
      Phone: '9848010168',
      Member_Type: 'Student',
    },
    {
      Member_ID: '2025DADBT10169',
      Member_Name: 'Hemanth Sai',
      Department: 'CSE (Data Science)',
      Email: 'hemanthsai.169@vvitu.ac.in',
      Phone: '9848010169',
      Member_Type: 'Student',
    },
    {
      Member_ID: '2025DADBT10170',
      Member_Name: 'Krishna',
      Department: 'CSE (Data Science)',
      Email: 'krishna.170@vvitu.ac.in',
      Phone: '9848010170',
      Member_Type: 'Student',
    },
    {
      Member_ID: '2025DADBT10171',
      Member_Name: 'Subhash',
      Department: 'CSE (Data Science)',
      Email: 'subhash.171@vvitu.ac.in',
      Phone: '9848010171',
      Member_Type: 'Student',
    },
    {
      Member_ID: '2025DADBT10172',
      Member_Name: 'Sai',
      Department: 'CSE (Data Science)',
      Email: 'sai.172@vvitu.ac.in',
      Phone: '9848010172',
      Member_Type: 'Student',
    },
    {
      Member_ID: 'VVITU-FAC-001',
      Member_Name: 'Mr. B. Avinash',
      Department: 'CSE',
      Email: 'avinash.b@vvitu.ac.in',
      Phone: '9866120401',
      Member_Type: 'Faculty',
    },
    {
      Member_ID: 'VVITU-FAC-014',
      Member_Name: 'Dr. K. Padmavathi',
      Department: 'CSE (AI)',
      Email: 'padmavathi.k@vvitu.ac.in',
      Phone: '9440281914',
      Member_Type: 'Faculty',
    },
    {
      Member_ID: '2024CSABT10042',
      Member_Name: 'Lakshmi Prasanna',
      Department: 'CSE',
      Email: 'lakshmiprasanna.042@vvitu.ac.in',
      Phone: '9701450042',
      Member_Type: 'Student',
    },
    {
      Member_ID: '2025AIABT10085',
      Member_Name: 'Karthikeya Reddy',
      Department: 'CSE (AI)',
      Email: 'karthikeya.085@vvitu.ac.in',
      Phone: '9121340085',
      Member_Type: 'Student',
    },
    {
      Member_ID: '2024ECABT10112',
      Member_Name: 'Divya Sree',
      Department: 'ECE',
      Email: 'divyasree.112@vvitu.ac.in',
      Phone: '9000780112',
      Member_Type: 'Student',
    },
    {
      Member_ID: 'VVITU-FAC-029',
      Member_Name: 'Dr. S. Venkateswara Rao',
      Department: 'ECE',
      Email: 'venkateswararao.s@vvitu.ac.in',
      Phone: '9849310029',
      Member_Type: 'Faculty',
    },
    {
      Member_ID: '2023ITABT10064',
      Member_Name: 'Rohan Varma',
      Department: 'IT',
      Email: 'rohanvarma.064@vvitu.ac.in',
      Phone: '9550190064',
      Member_Type: 'Student',
    },
  ];

  const memberships: LibraryDatabaseState['memberships'] = [
    {
      Membership_ID: 'MEM-2026-001',
      Member_ID: '2025DADBT10168',
      Start_Date: offsetDaysISO(-150),
      Expiry_Date: offsetDaysISO(215),
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-002',
      Member_ID: '2025DADBT10169',
      Start_Date: offsetDaysISO(-170),
      Expiry_Date: offsetDaysISO(195),
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-003',
      Member_ID: '2025DADBT10170',
      Start_Date: offsetDaysISO(-350),
      Expiry_Date: offsetDaysISO(14), // Expiring soon
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-004',
      Member_ID: '2025DADBT10171',
      Start_Date: offsetDaysISO(-390),
      Expiry_Date: offsetDaysISO(-25), // Expired
      Status: 'Expired',
    },
    {
      Membership_ID: 'MEM-2026-005',
      Member_ID: '2025DADBT10172',
      Start_Date: offsetDaysISO(-120),
      Expiry_Date: offsetDaysISO(245),
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-006',
      Member_ID: 'VVITU-FAC-001',
      Start_Date: offsetDaysISO(-200),
      Expiry_Date: offsetDaysISO(530),
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-007',
      Member_ID: 'VVITU-FAC-014',
      Start_Date: offsetDaysISO(-345),
      Expiry_Date: offsetDaysISO(20), // Expiring soon
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-008',
      Member_ID: '2024CSABT10042',
      Start_Date: offsetDaysISO(-410),
      Expiry_Date: offsetDaysISO(-45), // Expired
      Status: 'Expired',
    },
    {
      Membership_ID: 'MEM-2026-009',
      Member_ID: '2025AIABT10085',
      Start_Date: offsetDaysISO(-90),
      Expiry_Date: offsetDaysISO(275),
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-010',
      Member_ID: '2024ECABT10112',
      Start_Date: offsetDaysISO(-355),
      Expiry_Date: offsetDaysISO(9), // Expiring soon
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-011',
      Member_ID: 'VVITU-FAC-029',
      Start_Date: offsetDaysISO(-180),
      Expiry_Date: offsetDaysISO(550),
      Status: 'Active',
    },
    {
      Membership_ID: 'MEM-2026-012',
      Member_ID: '2023ITABT10064',
      Start_Date: offsetDaysISO(-380),
      Expiry_Date: offsetDaysISO(-15), // Expired
      Status: 'Expired',
    },
  ];

  const fines: LibraryDatabaseState['fines'] = [
    {
      Fine_ID: 'FINE-2026-001',
      Member_ID: '2025DADBT10169',
      Amount: 75,
      Fine_Date: offsetDaysISO(-18),
      Payment_Status: 'Pending',
      Note: 'Late membership renewal administrative fee',
    },
    {
      Fine_ID: 'FINE-2026-002',
      Member_ID: '2025DADBT10169',
      Amount: 50,
      Fine_Date: offsetDaysISO(-64),
      Payment_Status: 'Paid',
      Note: 'Library ID card re-issuance charge',
    },
    {
      Fine_ID: 'FINE-2026-003',
      Member_ID: '2025DADBT10171',
      Amount: 150,
      Fine_Date: offsetDaysISO(-12),
      Payment_Status: 'Pending',
      Note: 'Overdue reading room clearance fine',
    },
    {
      Fine_ID: 'FINE-2026-004',
      Member_ID: '2024CSABT10042',
      Amount: 200,
      Fine_Date: offsetDaysISO(-32),
      Payment_Status: 'Pending',
      Note: 'Expired membership penalty fee',
    },
    {
      Fine_ID: 'FINE-2026-005',
      Member_ID: '2025DADBT10168',
      Amount: 40,
      Fine_Date: offsetDaysISO(-45),
      Payment_Status: 'Paid',
      Note: 'Reference material late clearance',
    },
    {
      Fine_ID: 'FINE-2026-006',
      Member_ID: '2023ITABT10064',
      Amount: 120,
      Fine_Date: offsetDaysISO(-9),
      Payment_Status: 'Pending',
      Note: 'Library clearance overdue balance',
    },
    {
      Fine_ID: 'FINE-2026-007',
      Member_ID: '2025DADBT10170',
      Amount: 60,
      Fine_Date: offsetDaysISO(-29),
      Payment_Status: 'Paid',
      Note: 'Duplicate membership slip charge',
    },
    {
      Fine_ID: 'FINE-2026-008',
      Member_ID: '2024ECABT10112',
      Amount: 90,
      Fine_Date: offsetDaysISO(-6),
      Payment_Status: 'Pending',
      Note: 'Late resource return fine',
    },
  ];

  const users: LibraryDatabaseState['users'] = [
    {
      User_ID: 'USR-001',
      Username: 'admin',
      Full_Name: 'Dr. R. Srinivasa Rao',
      Email: 'admin.library@vvitu.ac.in',
      Role: 'Administrator',
      Account_Status: 'Active',
      Last_Login: offsetTimestampISO(-1),
      Demo_Password: 'password123',
    },
    {
      User_ID: 'USR-002',
      Username: 'librarian',
      Full_Name: 'Smt. M. Anitha Devi',
      Email: 'librarian@vvitu.ac.in',
      Role: 'Librarian',
      Account_Status: 'Active',
      Last_Login: offsetTimestampISO(-2),
      Demo_Password: 'password123',
    },
    {
      User_ID: 'USR-003',
      Username: '2025DADBT10169',
      Full_Name: 'Hemanth Sai',
      Email: 'hemanthsai.169@vvitu.ac.in',
      Role: 'Member',
      Linked_Member_ID: '2025DADBT10169',
      Account_Status: 'Active',
      Last_Login: offsetTimestampISO(-5),
      Demo_Password: 'password123',
    },
    {
      User_ID: 'USR-004',
      Username: '2025DADBT10168',
      Full_Name: 'Aasritha',
      Email: 'aasritha.168@vvitu.ac.in',
      Role: 'Member',
      Linked_Member_ID: '2025DADBT10168',
      Account_Status: 'Active',
      Last_Login: offsetTimestampISO(-18),
      Demo_Password: 'password123',
    },
    {
      User_ID: 'USR-005',
      Username: 'VVITU-FAC-001',
      Full_Name: 'Mr. B. Avinash',
      Email: 'avinash.b@vvitu.ac.in',
      Role: 'Member',
      Linked_Member_ID: 'VVITU-FAC-001',
      Account_Status: 'Active',
      Last_Login: offsetTimestampISO(-26),
      Demo_Password: 'password123',
    },
  ];

  const logs: LibraryDatabaseState['logs'] = [
    {
      Log_ID: 'LOG-1006',
      Timestamp: offsetTimestampISO(-1),
      Actor_Username: 'admin',
      Actor_Role: 'Administrator',
      Action: 'System Audit Check',
      Target_ID: 'SYSTEM',
      Details: 'Verified monthly membership expiry statuses and database backup readiness.',
    },
    {
      Log_ID: 'LOG-1005',
      Timestamp: offsetTimestampISO(-3),
      Actor_Username: 'librarian',
      Actor_Role: 'Librarian',
      Action: 'Record Fine',
      Target_ID: 'FINE-2026-008',
      Details: 'Recorded ₹90.00 fine for member 2024ECABT10112 (Divya Sree).',
    },
    {
      Log_ID: 'LOG-1004',
      Timestamp: offsetTimestampISO(-7),
      Actor_Username: 'librarian',
      Actor_Role: 'Librarian',
      Action: 'Register Member',
      Target_ID: '2025AIABT10085',
      Details: 'Registered Student Karthikeya Reddy (CSE AI) and issued membership MEM-2026-009.',
    },
    {
      Log_ID: 'LOG-1003',
      Timestamp: offsetTimestampISO(-14),
      Actor_Username: 'librarian',
      Actor_Role: 'Librarian',
      Action: 'Update Payment Status',
      Target_ID: 'FINE-2026-007',
      Details: 'Marked fine FINE-2026-007 (₹60.00) as Paid for member 2025DADBT10170.',
    },
    {
      Log_ID: 'LOG-1002',
      Timestamp: offsetTimestampISO(-24),
      Actor_Username: '2025DADBT10169',
      Actor_Role: 'Member',
      Action: 'Check Membership Status',
      Target_ID: 'MEM-2026-002',
      Details: 'Viewed personal profile, membership validity, and fine ledger.',
    },
    {
      Log_ID: 'LOG-1001',
      Timestamp: offsetTimestampISO(-36),
      Actor_Username: 'admin',
      Actor_Role: 'Administrator',
      Action: 'Create User Account',
      Target_ID: 'USR-002',
      Details: 'Provisioned Librarian account for Smt. M. Anitha Devi.',
    },
  ];

  return { members, memberships, fines, users, logs };
}
