import React, { useState, useEffect, useCallback } from 'react';
import { User, UserCreatePayload } from '@/types';
import { usersApi, ApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { RoleBadge } from '@/components/common/RoleBadge';
import { AlertTriangle, RotateCw, Loader2, X } from 'lucide-react';

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [setPasswordTarget, setSetPasswordTarget] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);

  const [createUsername, setCreateUsername] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState<'auditor' | 'technician'>('technician');
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({});
  const [createGeneralError, setCreateGeneralError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  const [isDeactivating, setIsDeactivating] = useState(false);

  const fetchUsers = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    setError(null);
    try {
      const data = await usersApi.getUsers();
      setUsers(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to load user accounts. Check connection and retry.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateGeneralError(null);
    const errors: Record<string, string> = {};

    const trimmedUser = createUsername.trim();
    if (!trimmedUser) {
      errors.username = 'Username is required.';
    } else if (trimmedUser.length > 150) {
      errors.username = 'Username cannot exceed 150 characters.';
    }

    if (!createPassword) {
      errors.password = 'Password is required.';
    } else if (createPassword.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setCreateFieldErrors(errors);
      return;
    }

    setCreateFieldErrors({});
    setIsCreating(true);

    const payload: UserCreatePayload = {
      username: trimmedUser,
      password: createPassword,
      role: createRole,
    };

    try {
      const created = await usersApi.createUser(payload);
      showSuccess(`User '${created.username}' created with role ${created.role}`);
      setIsCreateOpen(false);
      setCreateUsername('');
      setCreatePassword('');
      setCreateRole('technician');
      await fetchUsers();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) {
          const apiFieldErrors: Record<string, string> = {};
          for (const [key, val] of Object.entries(err.fields)) {
            apiFieldErrors[key] = Array.isArray(val) ? val.join(' ') : String(val);
          }
          setCreateFieldErrors(apiFieldErrors);
        }
        setCreateGeneralError(err.message);
      } else {
        setCreateGeneralError('Network error while creating user. Check connection and retry.');
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleRoleChange = async (targetUser: User, newRole: 'auditor' | 'technician') => {
    if (targetUser.role === newRole) return;

    if (targetUser.id === currentUser?.id) {
      showError('Administrators cannot change their own role.');
      return;
    }

    try {
      const updated = await usersApi.updateUser(targetUser.id, { role: newRole });
      showSuccess(`Role for '${updated.username}' updated to ${updated.role}`);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: updated.role } : u))
      );
    } catch (err) {
      if (err instanceof ApiError) {
        showError(err.message);
      } else {
        showError('Unable to change user role.');
      }
      await fetchUsers();
    }
  };

  const handleSetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!setPasswordTarget) return;

    if (!newPassword || newPassword.length < 8) {
      setPasswordError('Password must be at least 8 characters.');
      return;
    }

    setPasswordError(null);
    setIsSettingPassword(true);

    try {
      await usersApi.setPassword(setPasswordTarget.id, { password: newPassword });
      showSuccess(`Password updated for '${setPasswordTarget.username}'. Active sessions revoked.`);
      setSetPasswordTarget(null);
      setNewPassword('');
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields?.password) {
          const pErr = Array.isArray(err.fields.password)
            ? err.fields.password.join(' ')
            : String(err.fields.password);
          setPasswordError(pErr);
        } else {
          setPasswordError(err.message);
        }
      } else {
        setPasswordError('Unable to update password.');
      }
    } finally {
      setIsSettingPassword(false);
    }
  };

  const handleToggleActive = async (targetUser: User) => {
    if (targetUser.id === currentUser?.id) {
      showError('Administrators cannot deactivate their own account.');
      return;
    }

    if (targetUser.is_active) {
      setDeactivateTarget(targetUser);
    } else {
      try {
        const updated = await usersApi.updateUser(targetUser.id, { is_active: true });
        showSuccess(`User '${updated.username}' reactivated`);
        setUsers((prev) =>
          prev.map((u) => (u.id === targetUser.id ? { ...u, is_active: true } : u))
        );
      } catch (err) {
        if (err instanceof ApiError) {
          showError(err.message);
        } else {
          showError('Unable to reactivate user.');
        }
        await fetchUsers();
      }
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivateTarget) return;
    setIsDeactivating(true);

    try {
      await usersApi.deleteUser(deactivateTarget.id);
      showSuccess(`User '${deactivateTarget.username}' deactivated and sessions revoked`);
      setUsers((prev) =>
        prev.map((u) => (u.id === deactivateTarget.id ? { ...u, is_active: false } : u))
      );
      setDeactivateTarget(null);
    } catch (err) {
      if (err instanceof ApiError) {
        showError(err.message);
      } else {
        showError('Unable to deactivate user.');
      }
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Administration"
        description="Manage staff accounts, roles, passwords, and active access."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchUsers(true)}
              disabled={isLoading || isRefreshing}
              aria-label="Refresh user list"
              className="btn-base btn-secondary btn-sm"
            >
              <RotateCw
                className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              data-testid="user-create-button"
              onClick={() => {
                setCreateFieldErrors({});
                setCreateGeneralError(null);
                setIsCreateOpen(true);
              }}
              className="btn-base btn-primary btn-sm"
            >
              Create user
            </button>
          </>
        }
      />

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-4 py-3 text-[15px] text-[var(--danger-text)]"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchUsers(true)}
            className="btn-base btn-secondary btn-sm"
          >
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="panel p-8 text-center text-[15px] text-[var(--text-muted)]">
          Loading user accounts...
        </div>
      ) : users.length === 0 ? (
        <div className="panel p-8 text-center text-[15px] text-[var(--text-muted)]">
          No user accounts found.
        </div>
      ) : (
        <div className="panel overflow-hidden">
          <div className="max-h-[600px] overflow-auto">
            <table
              data-testid="users-table"
              className="w-full min-w-[600px] text-left border-collapse"
            >
              <thead className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[13px] font-semibold text-[var(--text-secondary)]">
                <tr className="h-11">
                  <th className="py-2.5 px-4">Username</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[15px]">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isAdminUser = u.role === 'admin';

                  return (
                    <tr
                      key={u.id}
                      data-testid={`user-row-${u.username}`}
                      className="h-12 even:bg-[#faf9f6] hover:bg-[var(--bg-subtle)]"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {u.username}
                          </span>
                          {isSelf && (
                            <span className="font-mono text-[13px] text-[var(--text-muted)]">
                              (you)
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-4">
                        {isAdminUser ? (
                          <RoleBadge role={u.role} />
                        ) : (
                          <select
                            data-testid={`user-role-select-${u.username}`}
                            value={u.role}
                            disabled={isSelf}
                            title={
                              isSelf
                                ? 'You cannot change your own role'
                                : `Change role for ${u.username}`
                            }
                            onChange={(e) =>
                              handleRoleChange(u, e.target.value as 'auditor' | 'technician')
                            }
                            className="min-h-[40px] rounded-[4px] border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-[15px] text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <option value="technician">Technician</option>
                            <option value="auditor">Auditor</option>
                          </select>
                        )}
                      </td>

                      <td className="py-2.5 px-4">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--text-primary)]">
                            <span className="inline-block h-2 w-2 rounded-full bg-[#2e7d4f]" aria-hidden="true" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 text-[15px] text-[var(--text-muted)]">
                            <span className="inline-block h-2 w-2 rounded-full bg-[#8b877e]" aria-hidden="true" />
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            data-testid={`user-setpassword-${u.username}`}
                            onClick={() => {
                              setPasswordError(null);
                              setNewPassword('');
                              setSetPasswordTarget(u);
                            }}
                            title={`Reset password for ${u.username}`}
                            className="btn-base btn-secondary btn-sm"
                          >
                            Set password
                          </button>

                          <button
                            type="button"
                            data-testid={`user-deactivate-${u.username}`}
                            disabled={isSelf}
                            title={
                              isSelf
                                ? 'You cannot deactivate your own account'
                                : u.is_active
                                ? `Deactivate ${u.username}`
                                : `Reactivate ${u.username}`
                            }
                            onClick={() => handleToggleActive(u)}
                            className={`btn-base btn-sm ${
                              u.is_active ? 'btn-danger-outline' : 'btn-secondary'
                            }`}
                          >
                            {u.is_active ? 'Deactivate' : 'Reactivate'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CREATE USER MODAL */}
      {isCreateOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-user-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="panel w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4">
              <div>
                <h3
                  id="create-user-dialog-title"
                  className="text-[18px] font-semibold text-[var(--text-primary)]"
                >
                  Create user
                </h3>
                <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
                  Add a new auditor or technician account.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                disabled={isCreating}
                aria-label="Close dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {createGeneralError && (
              <div
                role="alert"
                className="mx-5 mt-4 rounded-[4px] border border-[var(--danger-border)] bg-[var(--danger-soft)] p-3.5 text-[15px] text-[var(--danger-text)]"
              >
                {createGeneralError}
              </div>
            )}

            <form noValidate onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="user-create-username"
                  className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Username <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="user-create-username"
                  data-testid="user-create-username"
                  type="text"
                  maxLength={150}
                  placeholder="staff_technician"
                  value={createUsername}
                  onChange={(e) => {
                    setCreateUsername(e.target.value);
                    setCreateFieldErrors((prev) => ({ ...prev, username: '' }));
                  }}
                  disabled={isCreating}
                  className={`input-control font-mono ${
                    createFieldErrors.username ? 'input-control-error' : ''
                  }`}
                />
                {createFieldErrors.username && (
                  <p className="mt-1 text-[13px] text-[var(--danger-text)]">{createFieldErrors.username}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-create-password"
                  className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Temporary password <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="user-create-password"
                  data-testid="user-create-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={createPassword}
                  onChange={(e) => {
                    setCreatePassword(e.target.value);
                    setCreateFieldErrors((prev) => ({ ...prev, password: '' }));
                  }}
                  disabled={isCreating}
                  className={`input-control font-mono ${
                    createFieldErrors.password ? 'input-control-error' : ''
                  }`}
                />
                {createFieldErrors.password && (
                  <p className="mt-1 text-[13px] text-[var(--danger-text)]">{createFieldErrors.password}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-create-role"
                  className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Role <span className="text-[var(--danger)]">*</span>
                </label>
                <select
                  id="user-create-role"
                  data-testid="user-create-role"
                  value={createRole}
                  onChange={(e) => setCreateRole(e.target.value as 'auditor' | 'technician')}
                  disabled={isCreating}
                  className="input-control"
                >
                  <option value="technician">Technician (Load & Unload stock)</option>
                  <option value="auditor">Auditor (Read-only inspection)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isCreating}
                  className="btn-base btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="user-create-submit"
                  disabled={isCreating}
                  className="btn-base btn-primary"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create user</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SET PASSWORD MODAL */}
      {setPasswordTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="set-password-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="panel w-full max-w-md overflow-hidden">
            <div className="flex items-start justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4">
              <div>
                <h3
                  id="set-password-dialog-title"
                  className="text-[18px] font-semibold text-[var(--text-primary)]"
                >
                  Set new password
                </h3>
                <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
                  Account: <span className="font-mono text-[var(--text-primary)]">{setPasswordTarget.username}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSetPasswordTarget(null)}
                disabled={isSettingPassword}
                aria-label="Close dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form noValidate onSubmit={handleSetPasswordSubmit} className="p-5 space-y-4">
              <p className="rounded-[4px] border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3.5 text-[14px] text-[var(--warning-text)]">
                Saving a new password revokes all active tokens for{' '}
                <strong className="font-mono">{setPasswordTarget.username}</strong>.
              </p>

              <div>
                <label
                  htmlFor="set-new-password"
                  className="block text-[14px] font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  New password <span className="text-[var(--danger)]">*</span>
                </label>
                <input
                  id="set-new-password"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError(null);
                  }}
                  disabled={isSettingPassword}
                  className={`input-control font-mono ${
                    passwordError ? 'input-control-error' : ''
                  }`}
                />
                {passwordError && (
                  <p className="mt-1 text-[13px] text-[var(--danger-text)]">{passwordError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setSetPasswordTarget(null)}
                  disabled={isSettingPassword}
                  className="btn-base btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSettingPassword}
                  className="btn-base btn-primary"
                >
                  {isSettingPassword ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Update Password</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DEACTIVATE MODAL */}
      {deactivateTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="deactivate-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="panel w-full max-w-md overflow-hidden">
            <div className="flex items-start justify-between border-b border-[var(--border)] bg-[var(--bg-subtle)] px-5 py-4">
              <div>
                <h3
                  id="deactivate-dialog-title"
                  className="text-[18px] font-semibold text-[var(--text-primary)]"
                >
                  Deactivate user
                </h3>
                <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
                  Account: <span className="font-mono text-[var(--text-primary)]">{deactivateTarget.username}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                disabled={isDeactivating}
                aria-label="Close dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-[15px] text-[var(--text-secondary)]">
                Deactivating <strong className="font-mono text-[var(--text-primary)]">{deactivateTarget.username}</strong> revokes active tokens and blocks sign-in immediately.
              </p>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setDeactivateTarget(null)}
                  disabled={isDeactivating}
                  className="btn-base btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeactivate}
                  disabled={isDeactivating}
                  className="btn-base btn-danger"
                >
                  {isDeactivating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Deactivating...</span>
                    </>
                  ) : (
                    <span>Deactivate Account</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default UsersPage;
