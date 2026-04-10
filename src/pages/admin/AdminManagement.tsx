import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AxiosError } from 'axios';
import {
  UserPlus,
  KeyRound,
  RefreshCw,
  Shield,
  Pencil,
  Trash2,
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { adminAPI } from '@/lib/adminAPI';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Skeleton } from '@/components/ui/Skeleton';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface AdminRow {
  admin_id: number;
  email: string;
  name: string;
  role: string;
  status: string;
  last_login: string | null;
  created_at: string;
  updated_at: string;
}

export default function AdminManagement() {
  const navigate = useNavigate();

  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);

  const [createOpen, setCreateOpen] = useState(false);
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createName, setCreateName] = useState('');
  const [createRole, setCreateRole] = useState<'admin' | 'staff'>('staff');
  const [createStatus, setCreateStatus] = useState<'active' | 'suspended'>('active');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [newPw2, setNewPw2] = useState('');
  const [ownPwSubmitting, setOwnPwSubmitting] = useState(false);
  const [changePasswordModalOpen, setChangePasswordModalOpen] = useState(false);
  const [confirmPasswordOpen, setConfirmPasswordOpen] = useState(false);
  /** When true, closing the confirm dialog must not reopen the password fields modal (successful save). */
  const skipPasswordModalReopenRef = useRef(false);
  /** When true, closing the password dialog is only to show confirmation — do not clear fields. */
  const transitioningToConfirmRef = useRef(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminRow | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<'admin' | 'staff'>('staff');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  /** Used only in the separate "reset other admin password" modal */
  const [otherPwNew, setOtherPwNew] = useState('');
  const [otherPwNew2, setOtherPwNew2] = useState('');
  const [otherPwActor, setOtherPwActor] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [resetOtherAdminPwOpen, setResetOtherAdminPwOpen] = useState(false);
  const [otherPwSubmitting, setOtherPwSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminRow | null>(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const currentAdminId = (() => {
    try {
      const raw = localStorage.getItem('adminAuth');
      if (!raw) return null;
      return (JSON.parse(raw) as { admin?: { admin_id?: number } }).admin?.admin_id ?? null;
    } catch {
      return null;
    }
  })();

  const loadAdmins = useCallback(async () => {
    try {
      setLoading(true);
      setForbidden(false);
      const res = await adminAPI.getAdmins();
      if (res.success && res.data?.admins) {
        setAdmins(res.data.admins as AdminRow[]);
      }
    } catch (e) {
      if (e instanceof AxiosError && e.response?.status === 403) {
        setForbidden(true);
      } else {
        toast({
          title: 'Failed to load admins',
          description: e instanceof Error ? e.message : 'Unknown error',
          variant: 'destructive',
        });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmins();
  }, [loadAdmins]);

  const submitCreate = async () => {
    setCreateSubmitting(true);
    try {
      const res = await adminAPI.createAdmin({
        email: createEmail.trim(),
        password: createPassword,
        name: createName.trim(),
        role: createRole,
        status: createStatus,
      });
      if (res.success) {
        toast({ title: 'Admin created', description: res.message ?? 'Success' });
        setCreateOpen(false);
        setCreateEmail('');
        setCreatePassword('');
        setCreateName('');
        setCreateRole('staff');
        setCreateStatus('active');
        await loadAdmins();
      }
    } catch (e) {
      const msg =
        e instanceof AxiosError && e.response?.data && typeof (e.response.data as { message?: string }).message === 'string'
          ? (e.response.data as { message: string }).message
          : 'Could not create admin';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setCreateSubmitting(false);
    }
  };

  const openChangePasswordModal = () => {
    setCurrentPw('');
    setNewPw('');
    setNewPw2('');
    setChangePasswordModalOpen(true);
  };

  const continueToPasswordConfirm = () => {
    if (currentPw.length < 1) {
      toast({ title: 'Required', description: 'Enter your current password.', variant: 'destructive' });
      return;
    }
    if (newPw.length < 6) {
      toast({ title: 'Invalid', description: 'New password must be at least 6 characters.', variant: 'destructive' });
      return;
    }
    if (newPw !== newPw2) {
      toast({ title: 'Mismatch', description: 'New password and confirmation do not match.', variant: 'destructive' });
      return;
    }
    transitioningToConfirmRef.current = true;
    setChangePasswordModalOpen(false);
    setConfirmPasswordOpen(true);
  };

  const performOwnPasswordChange = async () => {
    setOwnPwSubmitting(true);
    try {
      const res = await adminAPI.changeOwnPassword({
        current_password: currentPw,
        new_password: newPw,
        new_password_confirmation: newPw2,
      });
      if (res.success) {
        skipPasswordModalReopenRef.current = true;
        toast({ title: 'Password updated', description: res.message ?? 'You can use your new password next time.' });
        setCurrentPw('');
        setNewPw('');
        setNewPw2('');
        setConfirmPasswordOpen(false);
        setChangePasswordModalOpen(false);
      }
    } catch (e) {
      const msg =
        e instanceof AxiosError && e.response?.data && typeof (e.response.data as { message?: string }).message === 'string'
          ? (e.response.data as { message: string }).message
          : 'Failed to change password';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setOwnPwSubmitting(false);
    }
  };

  const openEdit = (a: AdminRow) => {
    setEditingAdmin(a);
    setEditName(a.name);
    setEditEmail(a.email);
    setEditRole(a.role === 'admin' ? 'admin' : 'staff');
    setEditStatus(a.status === 'suspended' ? 'suspended' : 'active');
    setOtherPwNew('');
    setOtherPwNew2('');
    setOtherPwActor('');
    setResetOtherAdminPwOpen(false);
    setEditOpen(true);
  };

  const openResetOtherAdminPasswordModal = () => {
    if (!editingAdmin || currentAdminId === null || editingAdmin.admin_id === currentAdminId) return;
    setOtherPwNew('');
    setOtherPwNew2('');
    setOtherPwActor('');
    setResetOtherAdminPwOpen(true);
  };

  const submitResetOtherAdminPassword = async () => {
    if (!editingAdmin) return;
    if (otherPwNew.length < 6 || otherPwNew !== otherPwNew2 || !otherPwActor) {
      toast({
        title: 'Required',
        description: 'New password (6+ characters), confirmation, and your password are required.',
        variant: 'destructive',
      });
      return;
    }
    setOtherPwSubmitting(true);
    try {
      const pr = await adminAPI.resetAdminPassword(editingAdmin.admin_id, {
        new_password: otherPwNew,
        new_password_confirmation: otherPwNew2,
        actor_password: otherPwActor,
      });
      if (pr.success) {
        toast({ title: 'Password updated', description: pr.message ?? 'Done.' });
        setResetOtherAdminPwOpen(false);
        setOtherPwNew('');
        setOtherPwNew2('');
        setOtherPwActor('');
        await loadAdmins();
      }
    } catch (e) {
      const msg =
        e instanceof AxiosError && e.response?.data && typeof (e.response.data as { message?: string }).message === 'string'
          ? (e.response.data as { message: string }).message
          : 'Failed to reset password';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setOtherPwSubmitting(false);
    }
  };

  const saveEdit = async () => {
    if (!editingAdmin) return;
    if (!editName.trim() || !editEmail.trim()) {
      toast({ title: 'Required', description: 'Name and email are required.', variant: 'destructive' });
      return;
    }
    setEditSubmitting(true);
    try {
      const res = await adminAPI.updateAdmin(editingAdmin.admin_id, {
        name: editName.trim(),
        email: editEmail.trim(),
        role: editRole,
        status: editStatus,
      });
      if (!res.success) {
        throw new Error('Update failed');
      }
      toast({ title: 'Saved', description: res.message ?? 'Administrator updated.' });
      setEditOpen(false);
      setEditingAdmin(null);
      setResetOtherAdminPwOpen(false);
      await loadAdmins();
    } catch (e) {
      const msg =
        e instanceof AxiosError && e.response?.data && typeof (e.response.data as { message?: string }).message === 'string'
          ? (e.response.data as { message: string }).message
          : e instanceof Error
            ? e.message
            : 'Update failed';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setEditSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteSubmitting(true);
    try {
      const res = await adminAPI.deleteAdmin(deleteTarget.admin_id);
      if (res.success) {
        toast({ title: 'Deleted', description: res.message ?? 'Administrator removed.' });
        setDeleteTarget(null);
        await loadAdmins();
      }
    } catch (e) {
      const msg =
        e instanceof AxiosError && e.response?.data && typeof (e.response.data as { message?: string }).message === 'string'
          ? (e.response.data as { message: string }).message
          : 'Failed to delete';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setDeleteSubmitting(false);
    }
  };

  const roleBadge = (role: string) =>
    role === 'admin' ? (
      <Badge className="bg-brand/15 text-brand border-brand/30">admin</Badge>
    ) : (
      <Badge className="bg-blue-500/10 text-blue-400 border-blue-400/30">staff</Badge>
    );

  const statusBadge = (status: string) =>
    status === 'active' ? (
      <Badge className="bg-green-500/10 text-green-500 border-green-500/20">active</Badge>
    ) : (
      <Badge className="bg-red-500/10 text-red-500 border-red-500/20">suspended</Badge>
    );

  const adminActions = (a: AdminRow) => (
    <div className="flex justify-end items-center gap-0.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-9 w-9 text-text-muted hover:text-brand touch-manipulation"
        title="Edit"
        aria-label={`Edit ${a.name}`}
        onClick={() => openEdit(a)}
      >
        <Pencil className="h-4 w-4" />
      </Button>
      {currentAdminId !== null && a.admin_id !== currentAdminId && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-text-muted hover:text-red-500 touch-manipulation"
          title="Delete"
          aria-label={`Delete ${a.name}`}
          onClick={() => setDeleteTarget(a)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );

  return (
    <AdminGuard>
      <AdminLayout
        title="Management"
        subtitle="Manage administrator accounts"
        headerRight={
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 touch-manipulation"
            onClick={() => loadAdmins()}
            disabled={loading || forbidden}
          >
            <RefreshCw className={`h-4 w-4 sm:mr-2 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        }
      >
          <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6">
            {forbidden && (
              <Card className="border-yellow-500/30 bg-yellow-500/5 mb-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Shield className="w-5 h-5" />
                    Access restricted
                  </CardTitle>
                  <CardDescription>
                    Only super-admins (role <code className="text-xs">admin</code>) can manage other administrators.
                    Staff accounts can use the rest of the panel.
                  </CardDescription>
                </CardHeader>
              </Card>
            )}

            {!forbidden && (
              <div className="flex flex-col xl:flex-row gap-6 items-start">
                <Card className="flex-1 min-w-0 border-border/50 w-full">
                  <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-3 sm:gap-4 space-y-0 pb-4">
                    <div className="min-w-0">
                      <CardTitle className="text-lg">Administrators</CardTitle>
                      <CardDescription className="text-xs sm:text-sm">Accounts stored in the admins table.</CardDescription>
                    </div>
                    <Button onClick={() => setCreateOpen(true)} className="touch-manipulation shrink-0">
                      <UserPlus className="w-4 h-4 mr-2" />
                      New admin
                    </Button>
                  </CardHeader>
                  <CardContent className="p-0">
                    {loading ? (
                      <div className="p-4 sm:p-6 space-y-3">
                        <Skeleton className="h-24 w-full rounded-lg md:h-10" />
                        <Skeleton className="h-24 w-full rounded-lg md:h-10" />
                      </div>
                    ) : (
                      <>
                        {/* Cards: small / medium screens */}
                        <div className="space-y-3 p-4 pt-0 md:hidden">
                          {admins.map((a) => (
                            <Card
                              key={a.admin_id}
                              className="border-border/50 bg-bg/40 shadow-sm"
                            >
                              <CardContent className="p-4 space-y-3">
                                <div className="flex gap-3 justify-between items-start">
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-text leading-tight">{a.name}</p>
                                    <p className="text-sm font-mono text-text-muted break-all mt-1">{a.email}</p>
                                  </div>
                                  {adminActions(a)}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  {roleBadge(a.role)}
                                  {statusBadge(a.status)}
                                </div>
                                <p className="text-xs text-text-muted">
                                  Last login:{' '}
                                  {a.last_login
                                    ? format(new Date(a.last_login.replace(' ', 'T')), 'MMM d, yyyy h:mm a')
                                    : '—'}
                                </p>
                              </CardContent>
                            </Card>
                          ))}
                        </div>

                        {/* Table: md and up */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full min-w-[640px]">
                            <thead>
                              <tr className="border-b border-border/50 bg-surface">
                                <th className="text-left py-3 px-4 text-sm font-medium text-text-muted">Name</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-text-muted">Email</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-text-muted">Role</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-text-muted">Status</th>
                                <th className="text-left py-3 px-4 text-sm font-medium text-text-muted">Last login</th>
                                <th className="text-right py-3 px-4 text-sm font-medium text-text-muted">Actions</th>
                              </tr>
                            </thead>
                            <tbody>
                              {admins.map((a) => (
                                <tr key={a.admin_id} className="border-b border-border/30">
                                  <td className="py-3 px-4 text-sm text-text">{a.name}</td>
                                  <td className="py-3 px-4 text-sm font-mono text-text">{a.email}</td>
                                  <td className="py-3 px-4">{roleBadge(a.role)}</td>
                                  <td className="py-3 px-4">{statusBadge(a.status)}</td>
                                  <td className="py-3 px-4 text-sm text-text-muted">
                                    {a.last_login
                                      ? format(new Date(a.last_login.replace(' ', 'T')), 'MMM d, yyyy h:mm a')
                                      : '—'}
                                  </td>
                                  <td className="py-3 px-4 text-right">{adminActions(a)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card className="w-full xl:w-72 shrink-0 border-border/50 xl:sticky xl:top-6">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Your account</CardTitle>
                    <CardDescription className="text-xs">Update the password for your admin login.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button
                      type="button"
                      className="w-full bg-brand text-white hover:bg-brand/90 font-medium shadow-sm"
                      onClick={openChangePasswordModal}
                    >
                      <KeyRound className="w-4 h-4 mr-2" />
                      Change password
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
      </AdminLayout>

      <Dialog
        open={changePasswordModalOpen}
        onOpenChange={(open) => {
          setChangePasswordModalOpen(open);
          if (!open) {
            if (transitioningToConfirmRef.current) {
              transitioningToConfirmRef.current = false;
              return;
            }
            setCurrentPw('');
            setNewPw('');
            setNewPw2('');
          }
        }}
      >
        <DialogContent className="bg-surface border-border/50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change your password</DialogTitle>
            <DialogDescription>Enter your current password, then choose a new one.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="cur-pw">Current password</Label>
              <Input
                id="cur-pw"
                type="password"
                autoComplete="current-password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                className="bg-bg border-border/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-pw">New password</Label>
              <Input
                id="new-pw"
                type="password"
                autoComplete="new-password"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                className="bg-bg border-border/50"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-pw2">Confirm new password</Label>
              <Input
                id="new-pw2"
                type="password"
                autoComplete="new-password"
                value={newPw2}
                onChange={(e) => setNewPw2(e.target.value)}
                className="bg-bg border-border/50"
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setChangePasswordModalOpen(false);
                setCurrentPw('');
                setNewPw('');
                setNewPw2('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="bg-brand text-white hover:bg-brand/90"
              onClick={continueToPasswordConfirm}
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={confirmPasswordOpen}
        onOpenChange={(open) => {
          setConfirmPasswordOpen(open);
          if (!open) {
            if (!skipPasswordModalReopenRef.current) {
              setChangePasswordModalOpen(true);
            }
            skipPasswordModalReopenRef.current = false;
          }
        }}
      >
        <AlertDialogContent className="bg-surface border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm password change</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update your password? You will use the new password the next time you sign in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">No</AlertDialogCancel>
            <Button
              type="button"
              className="bg-brand text-white hover:bg-brand/90"
              disabled={ownPwSubmitting}
              onClick={() => void performOwnPasswordChange()}
            >
              {ownPwSubmitting ? 'Saving…' : 'Yes, change password'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          setEditOpen(open);
          if (!open) {
            setEditingAdmin(null);
            setResetOtherAdminPwOpen(false);
          }
        }}
      >
        <DialogContent className="bg-surface border-border/50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit administrator</DialogTitle>
            <DialogDescription>Update name, email, role, and status.</DialogDescription>
          </DialogHeader>
          {editingAdmin && (
            <div className="grid gap-3 py-2">
              <div className="space-y-2">
                <Label htmlFor="e-name">Name</Label>
                <Input
                  id="e-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="bg-bg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="e-email">Email</Label>
                <Input
                  id="e-email"
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="bg-bg"
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={editRole} onValueChange={(v) => setEditRole(v as 'admin' | 'staff')}>
                  <SelectTrigger className="bg-bg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="staff">staff</SelectItem>
                    <SelectItem value="admin">admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={editStatus} onValueChange={(v) => setEditStatus(v as 'active' | 'suspended')}>
                  <SelectTrigger className="bg-bg">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">active</SelectItem>
                    <SelectItem value="suspended" disabled={currentAdminId !== null && editingAdmin.admin_id === currentAdminId}>
                      suspended
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {currentAdminId !== null && editingAdmin.admin_id !== currentAdminId && (
                <div className="pt-2 border-t border-border/50">
                  <Button
                    type="button"
                    className="w-full bg-brand text-white hover:bg-brand/90 font-medium"
                    onClick={openResetOtherAdminPasswordModal}
                  >
                    <KeyRound className="w-4 h-4 mr-2" />
                    Change password
                  </Button>
                  <p className="text-xs text-text-muted mt-2">Opens a separate step to set a new password for this account.</p>
                </div>
              )}

              {currentAdminId !== null && editingAdmin.admin_id === currentAdminId && (
                <p className="text-xs text-text-muted pt-1">
                  To change your own password, use <strong>Change password</strong> in the panel on the right.
                </p>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-brand text-white hover:bg-brand/90"
              disabled={editSubmitting || !editName.trim() || !editEmail.trim()}
              onClick={() => void saveEdit()}
            >
              {editSubmitting ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={resetOtherAdminPwOpen}
        onOpenChange={(open) => {
          setResetOtherAdminPwOpen(open);
          if (!open) {
            setOtherPwNew('');
            setOtherPwNew2('');
            setOtherPwActor('');
          }
        }}
      >
        <DialogContent
          overlayClassName="z-[220]"
          className="z-[221] bg-surface border-border/50 sm:max-w-md"
        >
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>
              Set a new login password for <strong>{editingAdmin?.email}</strong>. Enter your password to authorize.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="o-np">New password</Label>
              <Input
                id="o-np"
                type="password"
                value={otherPwNew}
                onChange={(e) => setOtherPwNew(e.target.value)}
                className="bg-bg"
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="o-np2">Confirm new password</Label>
              <Input
                id="o-np2"
                type="password"
                value={otherPwNew2}
                onChange={(e) => setOtherPwNew2(e.target.value)}
                className="bg-bg"
                autoComplete="new-password"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="o-ap">Your password (to authorize)</Label>
              <Input
                id="o-ap"
                type="password"
                value={otherPwActor}
                onChange={(e) => setOtherPwActor(e.target.value)}
                className="bg-bg"
                autoComplete="current-password"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResetOtherAdminPwOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-brand text-white hover:bg-brand/90"
              disabled={
                otherPwSubmitting ||
                otherPwNew.length < 6 ||
                otherPwNew !== otherPwNew2 ||
                !otherPwActor
              }
              onClick={() => void submitResetOtherAdminPassword()}
            >
              {otherPwSubmitting ? 'Saving…' : 'Save password'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent className="bg-surface border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete administrator?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove <strong>{deleteTarget?.email}</strong> and revoke their sessions. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">No</AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteSubmitting}
              onClick={() => void confirmDelete()}
            >
              {deleteSubmitting ? 'Deleting…' : 'Yes, delete'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-surface border-border/50 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create administrator</DialogTitle>
            <DialogDescription>Add a new row to the admins table. Password is stored hashed.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="c-email">Email</Label>
              <Input
                id="c-email"
                type="email"
                value={createEmail}
                onChange={(e) => setCreateEmail(e.target.value)}
                className="bg-bg"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-name">Display name</Label>
              <Input id="c-name" value={createName} onChange={(e) => setCreateName(e.target.value)} className="bg-bg" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-pw">Password</Label>
              <Input
                id="c-pw"
                type="password"
                value={createPassword}
                onChange={(e) => setCreatePassword(e.target.value)}
                className="bg-bg"
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={createRole} onValueChange={(v) => setCreateRole(v as 'admin' | 'staff')}>
                <SelectTrigger className="bg-bg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="staff">staff</SelectItem>
                  <SelectItem value="admin">admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={createStatus} onValueChange={(v) => setCreateStatus(v as 'active' | 'suspended')}>
                <SelectTrigger className="bg-bg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">active</SelectItem>
                  <SelectItem value="suspended">suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={submitCreate}
              disabled={
                createSubmitting || !createEmail.trim() || !createName.trim() || createPassword.length < 6
              }
            >
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </AdminGuard>
  );
}
