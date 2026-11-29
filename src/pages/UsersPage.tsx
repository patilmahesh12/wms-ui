import React, { useState, useEffect, useCallback } from 'react';
import { User, UserCreatePayload } from '@/types';
import { usersApi, ApiError } from '@/api/client';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { RoleBadge } from '@/components/common/RoleBadge';
import {
  UserPlus,
  KeyRound,
  UserX,
  UserCheck,
  AlertTriangle,
  RotateCw,
  Loader2,
  X,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [setPasswordTarget, setSetPasswordTarget] = useState<User | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null);

  // Create form state
  const [createUsername, setCreateUsername] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createRole, setCreateRole] = useState<'auditor' | 'technician'>('technician');
  const [createFieldErrors, setCreateFieldErrors] = useState<Record<string, string>>({});
  const [createGeneralError, setCreateGeneralError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Set password form state
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  // Deactivation state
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
        setError('Failed to load user accounts.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Handle Create User
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateGeneralError(null);
    const errors: Record<string, string> = {};

    const trimmedUser = createUsername.trim();
    if (!trimmedUser) {
      errors.username = 'Username cannot be blank.';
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
      showSuccess(`User '${created.username}' created successfully with role ${created.role}.`);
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
        setCreateGeneralError('Network error creating user.');
      }
    } finally {
      setIsCreating(false);
    }
  };

  // Handle Role Change
  const handleRoleChange = async (targetUser: User, newRole: 'auditor' | 'technician') => {
    if (targetUser.role === newRole) return;

    if (targetUser.id === currentUser?.id) {
      showError('Admins cannot change their own role.');
      return;
    }

    try {
      const updated = await usersApi.updateUser(targetUser.id, { role: newRole });
      showSuccess(`Role for '${updated.username}' updated to ${updated.role}.`);
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: updated.role } : u))
      );
    } catch (err) {
      if (err instanceof ApiError) {
        showError(err.message);
      } else {
        showError('Failed to change user role.');
      }
      await fetchUsers();
    }
  };

  // Handle Set Password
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
      showSuccess(`Password updated for user '${setPasswordTarget.username}'. Active tokens revoked.`);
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
        setPasswordError('Failed to update password.');
      }
    } finally {
      setIsSettingPassword(false);
    }
  };

  // Handle Deactivate / Reactivate
  const handleToggleActive = async (targetUser: User) => {
    if (targetUser.id === currentUser?.id) {
      showError('Admins cannot deactivate their own account.');
      return;
    }

    if (targetUser.is_active) {
      // Open confirmation modal for deactivation
      setDeactivateTarget(targetUser);
    } else {
      // Reactivate directly
      try {
        const updated = await usersApi.updateUser(targetUser.id, { is_active: true });
        showSuccess(`User '${updated.username}' reactivated successfully.`);
        setUsers((prev) =>
          prev.map((u) => (u.id === targetUser.id ? { ...u, is_active: true } : u))
        );
      } catch (err) {
        if (err instanceof ApiError) {
          showError(err.message);
        } else {
          showError('Failed to reactivate user.');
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
      showSuccess(`User '${deactivateTarget.username}' deactivated and active tokens revoked.`);
      setUsers((prev) =>
        prev.map((u) => (u.id === deactivateTarget.id ? { ...u, is_active: false } : u))
      );
      setDeactivateTarget(null);
    } catch (err) {
      if (err instanceof ApiError) {
        showError(err.message);
      } else {
        showError('Failed to deactivate user.');
      }
    } finally {
      setIsDeactivating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            User Administration
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create staff accounts, assign system roles, set passwords, and manage access privileges.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="user-create-button"
            onClick={() => {
              setCreateFieldErrors({});
              setCreateGeneralError(null);
              setIsCreateOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 transition-colors"
          >
            <UserPlus className="h-4 w-4" />
            <span>Create User</span>
          </button>

          <button
            type="button"
            onClick={() => fetchUsers(true)}
            disabled={isLoading || isRefreshing}
            aria-label="Refresh user list"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            <RotateCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 shadow-2xs"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => fetchUsers(true)}
            className="text-xs font-semibold text-rose-900 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Users Table */}
      {isLoading ? (
        <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-sm font-medium text-slate-600">Loading user accounts...</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table data-testid="users-table" className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const isAdminUser = u.role === 'admin';

                  return (
                    <tr
                      key={u.id}
                      data-testid={`user-row-${u.username}`}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      {/* Username */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">{u.username}</span>
                          {isSelf && (
                            <span className="rounded-md bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-semibold text-blue-700">
                              You
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Role selection */}
                      <td className="py-3 px-4">
                        {isAdminUser ? (
                          <RoleBadge role={u.role} />
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              data-testid={`user-role-select-${u.username}`}
                              value={u.role}
                              disabled={isSelf}
                              title={isSelf ? 'Admins cannot change their own role' : `Change role for ${u.username}`}
                              onChange={(e) => handleRoleChange(u, e.target.value as 'auditor' | 'technician')}
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-800 shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <option value="technician">Technician</option>
                              <option value="auditor">Auditor</option>
                            </select>
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-300 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                            <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                            Inactive
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Set Password Button */}
                          <button
                            type="button"
                            data-testid={`user-setpassword-${u.username}`}
                            onClick={() => {
                              setPasswordError(null);
                              setNewPassword('');
                              setSetPasswordTarget(u);
                            }}
                            title={`Reset password for ${u.username}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 focus:outline-hidden focus:ring-2 focus:ring-blue-500 transition-colors"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                            <span className="hidden sm:inline">Set Password</span>
                          </button>

                          {/* Deactivate / Reactivate Button */}
                          <button
                            type="button"
                            data-testid={`user-deactivate-${u.username}`}
                            disabled={isSelf}
                            title={isSelf ? 'Admins cannot deactivate their own account' : u.is_active ? 'Deactivate user' : 'Reactivate user'}
                            onClick={() => handleToggleActive(u)}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                              u.is_active
                                ? 'border-rose-200 bg-rose-50/50 text-rose-700 hover:bg-rose-100/70'
                                : 'border-emerald-200 bg-emerald-50/50 text-emerald-700 hover:bg-emerald-100/70'
                            }`}
                          >
                            {u.is_active ? (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Deactivate</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Reactivate</span>
                              </>
                            )}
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="create-user-dialog-title" className="text-base font-bold text-slate-900">
                    Create New Staff User
                  </h3>
                  <p className="text-xs text-slate-500">
                    Assign an Auditor or Technician role.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                disabled={isCreating}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createGeneralError && (
              <div
                role="alert"
                className="mx-6 mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                <div className="font-medium leading-relaxed">{createGeneralError}</div>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="user-create-username"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
                >
                  Username <span className="text-rose-500">*</span>
                </label>
                <input
                  id="user-create-username"
                  data-testid="user-create-username"
                  type="text"
                  maxLength={150}
                  placeholder="e.g. staff_auditor1"
                  value={createUsername}
                  onChange={(e) => {
                    setCreateUsername(e.target.value);
                    setCreateFieldErrors((prev) => ({ ...prev, username: '' }));
                  }}
                  disabled={isCreating}
                  className={`w-full rounded-xl border px-3 py-2 text-sm shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                    createFieldErrors.username
                      ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                      : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                  }`}
                />
                {createFieldErrors.username && (
                  <p className="mt-1 text-xs text-rose-600">{createFieldErrors.username}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-create-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
                >
                  Temporary Password <span className="text-rose-500">*</span>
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
                  className={`w-full rounded-xl border px-3 py-2 text-sm shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                    createFieldErrors.password
                      ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                      : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                  }`}
                />
                {createFieldErrors.password && (
                  <p className="mt-1 text-xs text-rose-600">{createFieldErrors.password}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="user-create-role"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
                >
                  Role <span className="text-rose-500">*</span>
                </label>
                <select
                  id="user-create-role"
                  data-testid="user-create-role"
                  value={createRole}
                  onChange={(e) => setCreateRole(e.target.value as 'auditor' | 'technician')}
                  disabled={isCreating}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm shadow-2xs focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="technician">Technician (Load & Unload stock)</option>
                  <option value="auditor">Auditor (Read-only stats & inspection)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  disabled={isCreating}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  data-testid="user-create-submit"
                  disabled={isCreating}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Creating...</span>
                    </>
                  ) : (
                    <span>Create User</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="set-password-dialog-title" className="text-base font-bold text-slate-900">
                    Set New Password
                  </h3>
                  <p className="text-xs text-slate-500">
                    User: <strong className="text-slate-800 font-mono">{setPasswordTarget.username}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSetPasswordTarget(null)}
                disabled={isSettingPassword}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSetPasswordSubmit} className="p-6 space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                <div className="leading-snug">
                  Updating this password will immediately invalidate all active sessions and tokens for{' '}
                  <strong>{setPasswordTarget.username}</strong>.
                </div>
              </div>

              <div>
                <label
                  htmlFor="set-new-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1"
                >
                  New Password <span className="text-rose-500">*</span>
                </label>
                <input
                  id="set-new-password"
                  type="password"
                  placeholder="Enter new password (min 8 chars)"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError(null);
                  }}
                  disabled={isSettingPassword}
                  className={`w-full rounded-xl border px-3 py-2 text-sm shadow-2xs focus:outline-hidden focus:ring-2 transition-colors ${
                    passwordError
                      ? 'border-rose-300 bg-rose-50/50 focus:ring-rose-500 text-rose-900'
                      : 'border-slate-200 bg-white focus:ring-blue-500 text-slate-900'
                  }`}
                />
                {passwordError && (
                  <p className="mt-1 text-xs text-rose-600">{passwordError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSetPasswordTarget(null)}
                  disabled={isSettingPassword}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSettingPassword}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
                >
                  {isSettingPassword ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150"
        >
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/70">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h3 id="deactivate-dialog-title" className="text-base font-bold text-slate-900">
                    Confirm Account Deactivation
                  </h3>
                  <p className="text-xs text-slate-500">
                    Revoke access for <strong className="text-slate-800 font-mono">{deactivateTarget.username}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeactivateTarget(null)}
                disabled={isDeactivating}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">
                Are you sure you want to deactivate <strong className="font-mono text-slate-900">{deactivateTarget.username}</strong>?
              </p>

              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900 leading-snug">
                Deactivation immediately purges all active authentication tokens and blocks login. You can reactivate this account later from this panel.
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setDeactivateTarget(null)}
                  disabled={isDeactivating}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeactivate}
                  disabled={isDeactivating}
                  className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-rose-700 focus:outline-hidden focus:ring-2 focus:ring-rose-500 disabled:opacity-50"
                >
                  {isDeactivating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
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
