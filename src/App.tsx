import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import {
  AuthSession,
  FinePayment,
  LibraryDatabaseState,
  Member,
  Membership,
  NavSection,
  PaymentStatus,
  Role,
  ToastNotification,
  ToastVariant,
  UserAccount,
} from './types';
import { computeMembershipStatus, formatISODate } from './data/seedData';
import {
  addMonthsToDate,
  authenticateUser,
  createLogEntry,
  DEFAULT_API_BASE_URL,
  generateNextId,
  generateSimpleNextId,
  loadDemoDatabase,
  resetDemoDatabase,
  saveDemoDatabase,
} from './services/libraryStore';
import { LoginView } from './components/LoginView';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { MembersView } from './components/MembersView';
import { MembershipsView } from './components/MembershipsView';
import { FinesView } from './components/FinesView';
import { SearchStatusView } from './components/SearchStatusView';
import {
  MemberFinesView,
  MemberProfileView,
  MemberStatusView,
} from './components/MemberPortalViews';
import {
  ActivityMonitorView,
  SystemSetupView,
  UserAccountsView,
} from './components/AdminViews';
import { ToastContainer } from './components/ToastContainer';

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  members: 'Member Directory',
  register: 'Register Member',
  memberships: 'Memberships & Renewals',
  fines: 'Fines & Payments',
  search: 'Search & Status Check',
  'user-accounts': 'User Accounts',
  'activity-monitor': 'Activity Monitor',
  'system-setup': 'Database & Setup',
  'my-profile': 'Personal Profile',
  'my-membership': 'Membership Status',
  'my-fines': 'Fine Details',
};

export default function App() {
  const [db, setDb] = useState<LibraryDatabaseState>(() => loadDemoDatabase());
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [apiBaseUrl, setApiBaseUrl] = useState<string>(DEFAULT_API_BASE_URL);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [preselectedMembershipMemberId, setPreselectedMembershipMemberId] = useState<
    string | undefined
  >(undefined);

  // Persist demo database changes locally
  useEffect(() => {
    saveDemoDatabase(db);
  }, [db]);

  const notify = useCallback((title: string, message?: string, variant: ToastVariant = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, title, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleLogin = async (
    username: string,
    password: string,
    role: Role
  ): Promise<string | null> => {
    const result = await authenticateUser(username, password, role, db, apiBaseUrl);
    if (result.error || !result.session) {
      notify('Login Failed', result.error || 'Invalid credentials.', 'error');
      return result.error || 'Invalid credentials.';
    }

    if (result.updatedUsers || result.log) {
      setDb((prev) => ({
        ...prev,
        users: result.updatedUsers || prev.users,
        logs: result.log ? [result.log, ...prev.logs] : prev.logs,
      }));
    }

    setSession(result.session);
    setActiveSection('dashboard');
    notify(
      `Welcome, ${result.session.user.Full_Name}`,
      `Signed in to ${result.session.user.Role} Portal (${
        result.session.mode === 'live' ? 'Python API' : 'Demo Mode'
      }).`,
      'success'
    );
    return null;
  };

  const handleLogout = () => {
    if (session) {
      const log = createLogEntry(
        db.logs,
        session.user.Username,
        session.user.Role,
        'User Logout',
        session.user.User_ID,
        'Signed out of the VVITU Library Portal.'
      );
      setDb((prev) => ({ ...prev, logs: [log, ...prev.logs] }));
    }
    setSession(null);
    setActiveSection('dashboard');
    setMobileMenuOpen(false);
    notify('Signed Out', 'Your session has been closed safely.', 'info');
  };

  // Member CRUD Handlers
  const handleRegisterMember = (
    member: Member,
    issueInitialMembership: boolean,
    durationMonths: number
  ) => {
    if (!session) return;
    setDb((prev) => {
      const nextMembers = [member, ...prev.members];
      let nextMemberships = prev.memberships;
      let membershipNote = '';

      if (issueInitialMembership) {
        const startDate = formatISODate(new Date());
        const expiryDate = addMonthsToDate(startDate, durationMonths);
        const newMembership: Membership = {
          Membership_ID: generateNextId(
            'MEM',
            prev.memberships.map((m) => m.Membership_ID)
          ),
          Member_ID: member.Member_ID,
          Start_Date: startDate,
          Expiry_Date: expiryDate,
          Status: computeMembershipStatus(expiryDate),
        };
        nextMemberships = [newMembership, ...prev.memberships];
        membershipNote = ` and issued ${newMembership.Membership_ID}`;
      }

      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Register Member',
        member.Member_ID,
        `Registered ${member.Member_Type} ${member.Member_Name} (${member.Department})${membershipNote}.`
      );

      return {
        ...prev,
        members: nextMembers,
        memberships: nextMemberships,
        logs: [log, ...prev.logs],
      };
    });

    notify(
      'Member Registered',
      `${member.Member_Name} (${member.Member_ID}) saved to Member records.`,
      'success'
    );
    if (activeSection === 'register') {
      setActiveSection('members');
    }
  };

  const handleUpdateMember = (updated: Member) => {
    if (!session) return;
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Update Member Details',
        updated.Member_ID,
        `Updated details for ${updated.Member_Name} (${updated.Department}).`
      );
      return {
        ...prev,
        members: prev.members.map((m) => (m.Member_ID === updated.Member_ID ? updated : m)),
        logs: [log, ...prev.logs],
      };
    });
    notify('Member Updated', `Changes saved for ${updated.Member_Name}.`, 'success');
  };

  const handleDeleteMember = (memberId: string) => {
    if (!session) return;
    const target = db.members.find((m) => m.Member_ID === memberId);
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Delete Member',
        memberId,
        `Deleted member record ${target?.Member_Name || memberId} and linked records.`
      );
      return {
        ...prev,
        members: prev.members.filter((m) => m.Member_ID !== memberId),
        memberships: prev.memberships.filter((ms) => ms.Member_ID !== memberId),
        fines: prev.fines.filter((f) => f.Member_ID !== memberId),
        logs: [log, ...prev.logs],
      };
    });
    notify(
      'Member Deleted',
      `Removed ${target?.Member_Name || memberId} from library records.`,
      'warning'
    );
  };

  // Membership Handlers
  const handleIssueMembership = (memberId: string, startDate: string, expiryDate: string) => {
    if (!session) return;
    const newId = generateNextId(
      'MEM',
      db.memberships.map((m) => m.Membership_ID)
    );
    const record: Membership = {
      Membership_ID: newId,
      Member_ID: memberId,
      Start_Date: startDate,
      Expiry_Date: expiryDate,
      Status: computeMembershipStatus(expiryDate),
    };
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Issue Membership',
        newId,
        `Issued membership ${newId} to ${memberId} (valid until ${expiryDate}).`
      );
      return {
        ...prev,
        memberships: [record, ...prev.memberships],
        logs: [log, ...prev.logs],
      };
    });
    notify('Membership Issued', `${newId} activated for member ${memberId}.`, 'success');
  };

  const handleRenewMembership = (membershipId: string, newExpiryDate: string) => {
    if (!session) return;
    const existing = db.memberships.find((m) => m.Membership_ID === membershipId);
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Renew Membership',
        membershipId,
        `Extended membership ${membershipId} (${existing?.Member_ID || ''}) to ${newExpiryDate} and updated status to Active.`
      );
      return {
        ...prev,
        memberships: prev.memberships.map((ms) =>
          ms.Membership_ID === membershipId
            ? {
                ...ms,
                Expiry_Date: newExpiryDate,
                Status: computeMembershipStatus(newExpiryDate),
              }
            : ms
        ),
        logs: [log, ...prev.logs],
      };
    });
    notify(
      'Membership Renewed',
      `${membershipId} extended through ${newExpiryDate} (Active).`,
      'success'
    );
  };

  const handleQuickRenewOneYear = (ms: Membership) => {
    const today = formatISODate(new Date());
    const base = ms.Expiry_Date > today ? ms.Expiry_Date : today;
    const nextExpiry = addMonthsToDate(base, 12);
    handleRenewMembership(ms.Membership_ID, nextExpiry);
  };

  // Fine Handlers
  const handleRecordFine = (
    memberId: string,
    amount: number,
    fineDate: string,
    paymentStatus: PaymentStatus,
    note: string
  ) => {
    if (!session) return;
    const newId = generateNextId(
      'FINE',
      db.fines.map((f) => f.Fine_ID)
    );
    const fine: FinePayment = {
      Fine_ID: newId,
      Member_ID: memberId,
      Amount: amount,
      Fine_Date: fineDate,
      Payment_Status: paymentStatus,
      Note: note || undefined,
    };
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Record Fine',
        newId,
        `Recorded ₹${amount.toFixed(2)} fine (${paymentStatus}) for ${memberId}.`
      );
      return {
        ...prev,
        fines: [fine, ...prev.fines],
        logs: [log, ...prev.logs],
      };
    });
    notify('Fine Recorded', `${newId} (₹${amount.toFixed(2)}) added to ledger.`, 'success');
  };

  const handleUpdatePaymentStatus = (fineId: string, nextStatus: PaymentStatus) => {
    if (!session) return;
    const target = db.fines.find((f) => f.Fine_ID === fineId);
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Update Payment Status',
        fineId,
        `Updated fine ${fineId} (${target?.Member_ID || ''}) payment status to ${nextStatus}.`
      );
      return {
        ...prev,
        fines: prev.fines.map((f) =>
          f.Fine_ID === fineId ? { ...f, Payment_Status: nextStatus } : f
        ),
        logs: [log, ...prev.logs],
      };
    });
    notify('Payment Status Updated', `${fineId} marked as ${nextStatus}.`, 'success');
  };

  // Admin User Account Handlers
  const handleCreateUser = (account: Omit<UserAccount, 'User_ID' | 'Last_Login'>) => {
    if (!session) return;
    const newUserId = generateSimpleNextId(
      'USR',
      db.users.map((u) => u.User_ID)
    );
    const newUser: UserAccount = {
      ...account,
      User_ID: newUserId,
      Last_Login: new Date().toISOString(),
    };
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Create User Account',
        newUserId,
        `Created ${account.Role} account "${account.Username}" for ${account.Full_Name}.`
      );
      return {
        ...prev,
        users: [...prev.users, newUser],
        logs: [log, ...prev.logs],
      };
    });
    notify('User Account Created', `${account.Username} (${account.Role}) is ready.`, 'success');
  };

  const handleUpdateUser = (updated: UserAccount) => {
    if (!session) return;
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Update User Account',
        updated.User_ID,
        `Updated account "${updated.Username}" (${updated.Role}, ${updated.Account_Status}).`
      );
      return {
        ...prev,
        users: prev.users.map((u) => (u.User_ID === updated.User_ID ? updated : u)),
        logs: [log, ...prev.logs],
      };
    });
    if (session.user.User_ID === updated.User_ID) {
      setSession({ ...session, user: updated });
    }
    notify('User Account Updated', `Saved changes for ${updated.Username}.`, 'success');
  };

  const handleDeleteUser = (userId: string) => {
    if (!session) return;
    const target = db.users.find((u) => u.User_ID === userId);
    setDb((prev) => {
      const log = createLogEntry(
        prev.logs,
        session.user.Username,
        session.user.Role,
        'Delete User Account',
        userId,
        `Deleted user account "${target?.Username || userId}".`
      );
      return {
        ...prev,
        users: prev.users.filter((u) => u.User_ID !== userId),
        logs: [log, ...prev.logs],
      };
    });
    notify('Account Deleted', `Removed user ${target?.Username || userId}.`, 'warning');
  };

  const handleResetDemoData = () => {
    const fresh = resetDemoDatabase();
    setDb(fresh);
    notify('Demo Data Restored', 'All VVITU sample records have been reset.', 'info');
  };

  // Role-aware counts for sidebar
  const currentMemberRecord = useMemo(() => {
    if (!session || session.user.Role !== 'Member') return undefined;
    return (
      db.members.find((m) => m.Member_ID === session.user.Linked_Member_ID) ||
      db.members.find((m) => m.Member_ID === session.user.Username)
    );
  }, [session, db.members]);

  const sidebarPendingFinesCount = useMemo(() => {
    if (!session) return 0;
    if (session.user.Role === 'Member') {
      const memberId = currentMemberRecord?.Member_ID;
      if (!memberId) return 0;
      return db.fines.filter((f) => f.Member_ID === memberId && f.Payment_Status === 'Pending')
        .length;
    }
    return db.fines.filter((f) => f.Payment_Status === 'Pending').length;
  }, [session, currentMemberRecord, db.fines]);

  const sidebarExpiredMembershipsCount = useMemo(
    () => db.memberships.filter((ms) => ms.Status === 'Expired').length,
    [db.memberships]
  );

  // Unauthenticated view -> Login Module
  if (!session) {
    return (
      <>
        <LoginView onLogin={handleLogin} apiBaseUrl={apiBaseUrl} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const handleSelectSection = (section: NavSection) => {
    setPreselectedMembershipMemberId(undefined);
    setActiveSection(section);
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex">
      <Sidebar
        user={session.user}
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        pendingFinesCount={sidebarPendingFinesCount}
        expiredMembershipsCount={sidebarExpiredMembershipsCount}
      />

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[264px]">
        {/* Top Bar (Contextual Breadcrumb + Clean Mode/Role Reference) */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1 text-[#0F1E3D] hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                {session.user.Role} Portal
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0F1E3D] truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
            <span className="hidden md:inline font-mono text-slate-500">
              {session.mode === 'live' ? 'Python API Connected' : 'Demo Mode'}
            </span>
            <span className="hidden md:inline text-slate-300" aria-hidden="true">
              ·
            </span>
            <span className="font-medium text-[#0F1E3D] whitespace-nowrap">
              {session.user.Full_Name}
            </span>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-5 sm:p-8 max-w-[1360px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              user={session.user}
              members={db.members}
              memberships={db.memberships}
              fines={db.fines}
              users={db.users}
              logs={db.logs}
              onNavigate={handleSelectSection}
              onQuickRenew={handleQuickRenewOneYear}
              onQuickMarkFinePaid={(fine) => handleUpdatePaymentStatus(fine.Fine_ID, 'Paid')}
            />
          )}

          {(activeSection === 'members' || activeSection === 'register') && (
            <MembersView
              key={activeSection}
              role={session.user.Role}
              members={db.members}
              memberships={db.memberships}
              fines={db.fines}
              initialShowRegister={activeSection === 'register'}
              onRegisterMember={handleRegisterMember}
              onUpdateMember={handleUpdateMember}
              onDeleteMember={handleDeleteMember}
              onQuickRenew={handleQuickRenewOneYear}
              onOpenIssueMembership={(memberId) => {
                setPreselectedMembershipMemberId(memberId);
                setActiveSection('memberships');
              }}
            />
          )}

          {activeSection === 'memberships' && (
            <MembershipsView
              key={preselectedMembershipMemberId || 'memberships'}
              role={session.user.Role}
              members={db.members}
              memberships={db.memberships}
              preselectedMemberId={preselectedMembershipMemberId}
              onIssueMembership={handleIssueMembership}
              onRenewMembership={handleRenewMembership}
            />
          )}

          {activeSection === 'fines' && (
            <FinesView
              role={session.user.Role}
              members={db.members}
              fines={db.fines}
              onRecordFine={handleRecordFine}
              onUpdatePaymentStatus={handleUpdatePaymentStatus}
            />
          )}

          {activeSection === 'search' && (
            <SearchStatusView
              role={session.user.Role}
              currentMemberId={currentMemberRecord?.Member_ID}
              members={db.members}
              memberships={db.memberships}
              fines={db.fines}
              onQuickRenew={handleQuickRenewOneYear}
            />
          )}

          {activeSection === 'my-profile' && (
            <MemberProfileView
              user={session.user}
              member={currentMemberRecord}
              memberships={db.memberships}
              fines={db.fines}
            />
          )}

          {activeSection === 'my-membership' && (
            <MemberStatusView
              user={session.user}
              member={currentMemberRecord}
              memberships={db.memberships}
              fines={db.fines}
            />
          )}

          {activeSection === 'my-fines' && (
            <MemberFinesView
              user={session.user}
              member={currentMemberRecord}
              memberships={db.memberships}
              fines={db.fines}
            />
          )}

          {activeSection === 'user-accounts' && session.user.Role === 'Administrator' && (
            <UserAccountsView
              currentUser={session.user}
              users={db.users}
              members={db.members}
              onCreateUser={handleCreateUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          )}

          {activeSection === 'activity-monitor' && session.user.Role === 'Administrator' && (
            <ActivityMonitorView
              db={db}
              logs={db.logs}
              onResetDemoData={handleResetDemoData}
            />
          )}

          {activeSection === 'system-setup' && (
            <SystemSetupView
              apiBaseUrl={apiBaseUrl}
              onUpdateApiBaseUrl={(url) => {
                setApiBaseUrl(url);
                notify(
                  url ? 'Python API Connected' : 'Demo Mode Enabled',
                  url
                    ? `API base set to ${url}.`
                    : 'Running in local Demo Mode with browser storage.',
                  'info'
                );
              }}
              db={db}
            />
          )}
        </main>

        {/* Quiet Institutional Footer */}
        <footer className="px-6 sm:px-8 py-4 border-t border-slate-200 bg-white text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span>
            Vasireddy Venkatadri International Technological University (VVITU) · Central Library
          </span>
          <span>Nambur, Guntur - 522 508 · Library Member Management System</span>
        </footer>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
