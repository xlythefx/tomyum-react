import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '@/components/shared/Header';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { FeedbackModal } from '@/components/ui/feedback-modal';
import type { FeedbackModalVariant } from '@/components/ui/feedback-modal';
import { motion } from 'framer-motion';
import { User, Mail, Camera, Edit2, Lock, Key, Calendar, ArrowLeft, Loader2, ImageOff } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { useIsMobile } from '@/hooks/use-mobile';
import { useDefaultWithdrawalAccountLabel } from '@/hooks/useDefaultWithdrawalAccountLabel';
import { authAPI } from '@/lib/api';
import { PinInput } from '@/components/shared/PinInput';

type EmailChangeStep = 'request' | 'verify';

type ProfileForm = {
  name: string;
  email: string;
  bio: string;
  joinDate: string;
};

function formatJoinDate(iso: string | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

const Profile = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const { user, token, setAuth } = useAuthStore();

  const [profileData, setProfileData] = useState<ProfileForm>({
    name: user?.name || '',
    email: user?.email || '',
    bio: user?.bio || '',
    joinDate: formatJoinDate(user?.date_registered),
  });

  const [profileLoading, setProfileLoading] = useState(true);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editDraft, setEditDraft] = useState<ProfileForm>(profileData);
  const [savingProfile, setSavingProfile] = useState(false);

  const [feedback, setFeedback] = useState<{
    open: boolean;
    variant: FeedbackModalVariant;
    title: string;
    description?: string;
  }>({ open: false, variant: 'success', title: '' });

  const openFeedback = (variant: FeedbackModalVariant, title: string, description?: string) => {
    setFeedback({ open: true, variant, title, description });
  };

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSubmitting, setPasswordSubmitting] = useState(false);

  const [walletPinModalOpen, setWalletPinModalOpen] = useState(false);
  const [wpAccountPassword, setWpAccountPassword] = useState('');
  const [wpCurrentPin, setWpCurrentPin] = useState('');
  const [wpNewPin, setWpNewPin] = useState('');
  const [walletPinSubmitting, setWalletPinSubmitting] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailStep, setEmailStep] = useState<EmailChangeStep>('request');
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailCode, setEmailCode] = useState('');
  const [emailSubmitting, setEmailSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!token) {
        setProfileLoading(false);
        return;
      }
      try {
        const res = await authAPI.profile();
        if (cancelled || !res?.success || !res.user) return;
        const u = res.user;
        setProfileData({
          name: u.name ?? '',
          email: u.email ?? '',
          bio: u.bio ?? '',
          joinDate: formatJoinDate(u.date_registered),
        });
        setAuth(token, {
          uni_id: u.uni_id,
          email: u.email,
          name: u.name,
          status: u.status,
          balance_thb: String(u.balance_thb ?? ''),
          profile_image: u.profile_image,
          date_registered: u.date_registered,
          is_verified: u.is_verified,
          bio: u.bio,
          wallet_pin_set: u.wallet_pin_set,
        });
      } catch {
        if (!cancelled) openFeedback('error', 'Could not load profile', 'Please try again.');
      } finally {
        if (!cancelled) setProfileLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const openEditModal = () => {
    setEditDraft({ ...profileData });
    setEditModalOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!token) return;
    setSavingProfile(true);
    try {
      const res = await authAPI.updateProfile({ name: editDraft.name, bio: editDraft.bio });
      if (!res?.success) {
        openFeedback('error', 'Update failed', res?.message || 'Try again.');
        return;
      }
      const u = res.user;
      setProfileData({
        ...editDraft,
        email: u.email ?? editDraft.email,
        joinDate: formatJoinDate(u.date_registered),
      });
      setAuth(token, {
        uni_id: u.uni_id,
        email: u.email,
        name: u.name,
        status: user?.status ?? 'active',
        balance_thb: user?.balance_thb ?? '0',
        profile_image: u.profile_image ?? user?.profile_image,
        date_registered: u.date_registered ?? user?.date_registered ?? '',
        is_verified: u.is_verified ?? user?.is_verified,
        bio: u.bio ?? editDraft.bio,
        wallet_pin_set: u.wallet_pin_set ?? user?.wallet_pin_set,
      });
      setEditModalOpen(false);
      openFeedback('success', 'Profile updated', 'Your changes have been saved.');
    } catch (err: unknown) {
      const msg = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data?.message
        : undefined;
      openFeedback('error', 'Update failed', msg || 'Try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleEditModalOpenChange = (open: boolean) => {
    if (!open) {
      setEditDraft(profileData);
    }
    setEditModalOpen(open);
  };

  const handleAvatarClick = () => fileInputRef.current?.click();

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !token) return;
    setAvatarUploading(true);
    try {
      const res = await authAPI.uploadAvatar(file);
      if (!res?.success) {
        openFeedback('error', 'Upload failed', res?.message || 'Could not upload image.');
        return;
      }
      const url = res.profile_image as string;
      setAuth(token, {
        uni_id: user?.uni_id ?? '',
        email: user?.email ?? '',
        name: user?.name ?? '',
        status: user?.status ?? 'active',
        balance_thb: user?.balance_thb ?? '0',
        profile_image: url,
        date_registered: user?.date_registered ?? '',
        is_verified: user?.is_verified,
        bio: user?.bio,
        wallet_pin_set: user?.wallet_pin_set,
      });
      openFeedback('success', 'Photo updated', 'Your profile picture was saved.');
    } catch {
      openFeedback('error', 'Upload failed', 'Please use a JPG, PNG, GIF, or WebP under 4MB.');
    } finally {
      setAvatarUploading(false);
    }
  };

  const openPasswordModal = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordModalOpen(true);
  };

  const openWalletPinModal = () => {
    setWpAccountPassword('');
    setWpCurrentPin('');
    setWpNewPin('');
    setWalletPinModalOpen(true);
  };

  const handleRemoveAvatar = async () => {
    if (!token || !avatarUrl) return;
    setRemovingAvatar(true);
    try {
      const res = await authAPI.removeAvatar();
      if (!res?.success) {
        openFeedback('error', 'Could not remove photo', res?.message || 'Try again.');
        return;
      }
      setAuth(token, {
        uni_id: user?.uni_id ?? '',
        email: user?.email ?? '',
        name: user?.name ?? '',
        status: user?.status ?? 'active',
        balance_thb: user?.balance_thb ?? '0',
        profile_image: undefined,
        date_registered: user?.date_registered ?? '',
        is_verified: user?.is_verified,
        bio: user?.bio,
        wallet_pin_set: user?.wallet_pin_set,
      });
      openFeedback('success', 'Photo removed', 'Your default initial is shown again.');
    } catch {
      openFeedback('error', 'Could not remove photo', 'Try again.');
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleWalletPinSubmit = async () => {
    if (!token) return;
    const np = wpNewPin.replace(/\D/g, '');
    if (np.length !== 6) {
      openFeedback('error', 'Invalid PIN', 'New PIN must be exactly 6 digits.');
      return;
    }
    setWalletPinSubmitting(true);
    try {
      const res = await authAPI.changeWalletPin(
        wpAccountPassword,
        wpCurrentPin.replace(/\D/g, ''),
        np,
      );
      if (!res?.success) {
        openFeedback('error', 'Could not update PIN', res?.message || 'Check your password and current PIN.');
        return;
      }
      setWalletPinModalOpen(false);
      openFeedback('success', 'Wallet PIN updated', 'Use your new PIN after you sign in again.');
    } catch (err: unknown) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data
        : undefined;
      openFeedback('error', 'Could not update PIN', data?.message || 'Check your entries.');
    } finally {
      setWalletPinSubmitting(false);
    }
  };

  const handlePasswordSubmit = async () => {
    if (!token) return;
    if (newPassword !== confirmPassword) {
      openFeedback('error', 'Passwords do not match', 'Confirm your new password.');
      return;
    }
    setPasswordSubmitting(true);
    try {
      const res = await authAPI.changePassword(currentPassword, newPassword, confirmPassword);
      if (!res?.success) {
        openFeedback('error', 'Could not update password', res?.message || 'Check your current password.');
        return;
      }
      setPasswordModalOpen(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      openFeedback('success', 'Password updated', 'Use your new password next time you sign in.');
    } catch (err: unknown) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } }).response?.data
        : undefined;
      const msg = data?.message || data?.errors?.current_password?.[0] || 'Check your current password.';
      openFeedback('error', 'Could not update password', msg);
    } finally {
      setPasswordSubmitting(false);
    }
  };

  const openEmailModal = () => {
    setNewEmail('');
    setEmailPassword('');
    setEmailCode('');
    setEmailStep('request');
    setEmailModalOpen(true);
  };

  const handleEmailChangeRequest = async () => {
    if (!token || !newEmail || !emailPassword) return;
    setEmailSubmitting(true);
    try {
      const res = await authAPI.requestEmailChange(newEmail, emailPassword);
      if (!res?.success) {
        openFeedback('error', 'Could not send code', res?.message || 'Check your details.');
        return;
      }
      setEmailStep('verify');
      openFeedback('success', 'Code sent', `A verification code was sent to ${newEmail}.`);
    } catch (err: unknown) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data
        : undefined;
      openFeedback('error', 'Could not send code', data?.message || 'Check the email and password.');
    } finally {
      setEmailSubmitting(false);
    }
  };

  const handleEmailChangeVerify = async () => {
    if (!token || emailCode.length !== 6) return;
    setEmailSubmitting(true);
    try {
      const res = await authAPI.confirmEmailChange(emailCode);
      if (!res?.success) {
        openFeedback('error', 'Verification failed', res?.message || 'Invalid or expired code.');
        return;
      }
      const updatedEmail = res.email as string;
      setProfileData((prev) => ({ ...prev, email: updatedEmail }));
      setAuth(token, {
        uni_id: user?.uni_id ?? '',
        email: updatedEmail,
        name: user?.name ?? '',
        status: user?.status ?? 'active',
        balance_thb: user?.balance_thb ?? '0',
        profile_image: user?.profile_image,
        date_registered: user?.date_registered ?? '',
        is_verified: user?.is_verified,
        bio: user?.bio,
        wallet_pin_set: user?.wallet_pin_set,
      });
      setEmailModalOpen(false);
      openFeedback('success', 'Email updated', `Your email is now ${updatedEmail}.`);
    } catch (err: unknown) {
      const data = err && typeof err === 'object' && 'response' in err
        ? (err as { response?: { data?: { message?: string } } }).response?.data
        : undefined;
      openFeedback('error', 'Verification failed', data?.message || 'Invalid or expired code.');
    } finally {
      setEmailSubmitting(false);
    }
  };

  const isVerified = user?.is_verified === true;
  const avatarUrl = user?.profile_image;
  const { label: defaultWithdrawalAccountLabel, loading: defaultWithdrawalAccountLoading } =
    useDefaultWithdrawalAccountLabel();

  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg text-text">
        <Header />

        <main className={`container mx-auto px-4 py-8 ${isMobile ? 'pb-20' : ''}`}>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mx-auto max-w-4xl"
          >
            <div className="mb-4 hidden md:block">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="-ml-2 gap-1 text-text-muted hover:text-text"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Wallet
              </Button>
            </div>

            {/* Profile Header */}
            <div className="mb-6 rounded-2xl border border-border/50 bg-surface p-6 lg:p-8">
              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <div className="relative">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt=""
                      className="h-24 w-24 rounded-full object-cover ring-2 ring-border/50"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-gradient-brand text-3xl font-bold text-white">
                      {profileData.name.charAt(0) || '?'}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleAvatarClick}
                    disabled={avatarUploading || profileLoading || removingAvatar}
                    className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-brand transition-colors hover:bg-brand-hover disabled:opacity-50"
                    aria-label="Upload profile photo"
                  >
                    {avatarUploading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                    ) : (
                      <Camera className="h-4 w-4 text-white" />
                    )}
                  </button>
                  {avatarUrl ? (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={removingAvatar || avatarUploading}
                      className="absolute -bottom-1 -left-1 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-muted transition-colors hover:bg-bg hover:text-text"
                      aria-label="Remove profile photo"
                      title="Remove photo"
                    >
                      {removingAvatar ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImageOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  ) : null}
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <h1 className="mb-2 text-2xl font-bold">
                    {profileLoading ? '…' : profileData.name}
                  </h1>
                  <p className="mb-2 text-text-muted">{profileData.bio || '—'}</p>
                  <div className="flex flex-wrap items-center justify-center gap-4 sm:justify-start">
                    <span className="max-w-full text-sm text-text-muted">
                      {defaultWithdrawalAccountLoading ? (
                        '…'
                      ) : defaultWithdrawalAccountLabel ? (
                        <>Default withdrawal account: {defaultWithdrawalAccountLabel}</>
                      ) : (
                        'No withdrawal account added'
                      )}
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  onClick={openEditModal}
                  className="gap-2 rounded-xl bg-brand px-4 py-2 text-white hover:bg-brand-hover"
                >
                  <Edit2 className="h-4 w-4" />
                  Edit Profile
                </Button>
              </div>
            </div>

            {/* Personal Information — read-only */}
            <div className="mb-6 rounded-2xl border border-border/50 bg-surface p-6 lg:p-8">
              <h2 className="mb-6 text-xl font-semibold">Personal Information</h2>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm text-text-muted">
                    <User className="h-4 w-4" />
                    Full Name
                  </label>
                  <p className="rounded-xl bg-bg px-4 py-3">{profileData.name}</p>
                </div>

                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm text-text-muted">
                    <Mail className="h-4 w-4" />
                    Email Address
                  </label>
                  <p className="rounded-xl bg-bg px-4 py-3">{profileData.email}</p>
                </div>
              </div>

              <div className="mt-6">
                <label className="mb-2 block text-sm text-text-muted">Bio</label>
                <p className="rounded-xl bg-bg px-4 py-3 text-text">{profileData.bio || '—'}</p>
              </div>
            </div>

            {/* Security */}
            <div className="mb-6 rounded-2xl border border-border/50 bg-surface p-6 lg:p-8">
              <h2 className="mb-6 text-xl font-semibold">Security</h2>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 rounded-xl border-border"
                  onClick={openPasswordModal}
                >
                  <Key className="h-4 w-4" />
                  Change password
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="gap-2 rounded-xl border-border"
                  onClick={openEmailModal}
                >
                  <Mail className="h-4 w-4" />
                  Change email
                </Button>
                {user?.wallet_pin_set ? (
                  <Button
                    type="button"
                    className="gap-2 rounded-xl bg-brand text-white hover:bg-brand-hover"
                    onClick={openWalletPinModal}
                  >
                    <Lock className="h-4 w-4" />
                    Change wallet PIN
                  </Button>
                ) : null}
              </div>
            </div>

            {/* Account Information */}
            <div className="rounded-2xl border border-border/50 bg-surface p-6 lg:p-8">
              <h2 className="mb-6 text-xl font-semibold">Account Information</h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-bg p-4">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-text-muted" />
                    <div>
                      <p className="text-sm font-medium">Member Since</p>
                      <p className="text-xs text-text-muted">{profileData.joinDate}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl bg-bg p-4">
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-text-muted" />
                    <div>
                      <p className="text-sm font-medium">Email verified</p>
                      <p className={`text-xs ${isVerified ? 'text-accent' : 'text-text-muted'}`}>
                        {isVerified ? 'Verified' : 'Not verified'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </main>

        {isMobile && <BottomNavigation />}

        {/* Edit profile */}
        <Dialog open={editModalOpen} onOpenChange={handleEditModalOpenChange}>
          <DialogContent className="max-h-[90vh] overflow-y-auto rounded-2xl border-border bg-surface p-0 sm:max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="p-6 pt-8"
            >
              <DialogHeader className="space-y-2 text-left">
                <DialogTitle className="text-text">Edit profile</DialogTitle>
                <DialogDescription className="text-text-muted">
                  Update your name and bio. Email is managed separately.
                </DialogDescription>
              </DialogHeader>

              <div className="mt-6 space-y-4">
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm text-text-muted">
                    <User className="h-4 w-4" />
                    Full name
                  </label>
                  <input
                    type="text"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                    className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none transition-colors focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-2 flex items-center gap-2 text-sm text-text-muted">
                    <Mail className="h-4 w-4" />
                    Email
                  </label>
                  <input
                    type="email"
                    value={editDraft.email}
                    readOnly
                    disabled
                    className="w-full cursor-not-allowed rounded-xl border border-border bg-bg/50 px-4 py-3 text-text-muted outline-none"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm text-text-muted">Bio</label>
                  <textarea
                    value={editDraft.bio}
                    onChange={(e) => setEditDraft({ ...editDraft, bio: e.target.value })}
                    rows={4}
                    className="w-full resize-none rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none transition-colors focus:border-brand"
                  />
                </div>
              </div>
            </motion.div>

            <DialogFooter className="gap-2 border-t border-border bg-bg/50 px-6 py-4 sm:justify-end">
              <Button
                type="button"
                variant="outline"
                className="rounded-xl border-border"
                onClick={() => handleEditModalOpenChange(false)}
                disabled={savingProfile}
              >
                Cancel
              </Button>
              <Button
                type="button"
                className="rounded-xl bg-brand text-white hover:bg-brand-hover"
                onClick={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? 'Saving…' : 'Save changes'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Change account password */}
        <Dialog open={passwordModalOpen} onOpenChange={setPasswordModalOpen}>
          <DialogContent className="rounded-2xl border-border bg-surface sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-text">Change password</DialogTitle>
              <DialogDescription className="text-text-muted">
                Enter your current password, then choose a new one.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <label className="mb-2 block text-sm text-text-muted">Current password</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm text-text-muted">New password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm text-text-muted">Confirm new password</label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none focus:border-brand"
                />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setPasswordModalOpen(false)} disabled={passwordSubmitting}>
                Cancel
              </Button>
              <Button type="button" className="bg-brand text-white hover:bg-brand-hover" onClick={handlePasswordSubmit} disabled={passwordSubmitting}>
                {passwordSubmitting ? 'Saving…' : 'Update password'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Change wallet PIN (requires account password + current PIN) */}
        <Dialog open={walletPinModalOpen} onOpenChange={setWalletPinModalOpen}>
          <DialogContent className="rounded-2xl border-border bg-surface sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-text">Change wallet PIN</DialogTitle>
              <DialogDescription className="text-text-muted">
                Enter your account password and current PIN, then set your new 6-digit PIN.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div>
                <label className="mb-2 block text-sm text-text-muted">Account password</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={wpAccountPassword}
                  onChange={(e) => setWpAccountPassword(e.target.value)}
                  className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none focus:border-brand"
                />
              </div>
              <div>
                <label className="mb-2 block text-sm text-text-muted">Current wallet PIN</label>
                <PinInput value={wpCurrentPin} onChange={setWpCurrentPin} disabled={walletPinSubmitting} />
              </div>
              <div>
                <label className="mb-2 block text-sm text-text-muted">New wallet PIN</label>
                <PinInput value={wpNewPin} onChange={setWpNewPin} disabled={walletPinSubmitting} />
              </div>
            </div>
            <DialogFooter className="gap-2 sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setWalletPinModalOpen(false)} disabled={walletPinSubmitting}>
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-brand text-white hover:bg-brand-hover"
                onClick={handleWalletPinSubmit}
                disabled={walletPinSubmitting}
              >
                {walletPinSubmitting ? 'Saving…' : 'Update wallet PIN'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Change email */}
        <Dialog open={emailModalOpen} onOpenChange={setEmailModalOpen}>
          <DialogContent className="rounded-2xl border-border bg-surface sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-text">Change email</DialogTitle>
              <DialogDescription className="text-text-muted">
                {emailStep === 'request'
                  ? 'Enter your new email and account password. A verification code will be sent to the new address.'
                  : `Enter the 6-digit code sent to ${newEmail}.`}
              </DialogDescription>
            </DialogHeader>

            {emailStep === 'request' ? (
              <div className="space-y-4 py-2">
                <div>
                  <label className="mb-2 block text-sm text-text-muted">New email address</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none focus:border-brand"
                    placeholder="you@example.com"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm text-text-muted">Account password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                    className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-text outline-none focus:border-brand"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <div>
                  <label className="mb-2 block text-sm text-text-muted">Verification code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={emailCode}
                    onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full rounded-xl border border-border bg-bg px-4 py-3 font-mono text-center text-lg tracking-[0.5em] text-text outline-none focus:border-brand"
                    placeholder="000000"
                  />
                </div>
              </div>
            )}

            <DialogFooter className="gap-2 sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setEmailModalOpen(false)} disabled={emailSubmitting}>
                Cancel
              </Button>
              <Button
                type="button"
                className="bg-brand text-white hover:bg-brand-hover"
                onClick={emailStep === 'request' ? handleEmailChangeRequest : handleEmailChangeVerify}
                disabled={emailSubmitting}
              >
                {emailSubmitting
                  ? 'Please wait…'
                  : emailStep === 'request'
                    ? 'Send code'
                    : 'Verify & update'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <FeedbackModal
          open={feedback.open}
          onOpenChange={(open) => setFeedback((f) => ({ ...f, open }))}
          variant={feedback.variant}
          title={feedback.title}
          description={feedback.description}
          actionLabel="OK"
        />
      </div>
    </AuthGuard>
  );
};

export default Profile;
