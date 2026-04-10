import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { adminAPI } from '@/lib/adminAPI';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import {
  Bell,
  Shield,
  Globe,
  Database,
  Lock,
  Save,
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

/** Set to `false` to re-enable editing and saving trading settings. */
const TRADING_SETTINGS_LOCKED = true;

export default function AdminSettings() {
  const navigate = useNavigate();
  
  // General Settings
  const [siteName, setSiteName] = useState('TomYum Finance');
  const [siteDescription, setSiteDescription] = useState('Digital Finance Platform');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  
  // Security Settings
  const [withdrawalsEnabled, setWithdrawalsEnabled] = useState(true);
  const [maxWithdrawalLimit, setMaxWithdrawalLimit] = useState('100000');
  const [maxDailyWithdrawalLimit, setMaxDailyWithdrawalLimit] = useState('500000');
  const [minWithdrawalAmount, setMinWithdrawalAmount] = useState('100');
  const [withdrawalFee, setWithdrawalFee] = useState('5');
  
  // Notification Settings
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  // Trading Settings (locked in UI when `TRADING_SETTINGS_LOCKED` is true)
  const [tradingEnabled, setTradingEnabled] = useState(true);
  const [minTradeAmount, setMinTradeAmount] = useState('10');
  const [maxTradeAmount, setMaxTradeAmount] = useState('100000');
  const [tradingFee, setTradingFee] = useState('0.1');

  // Security Modal State
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [securityPassword, setSecurityPassword] = useState('');
  const [securityKey, setSecurityKey] = useState('');
  const [pendingSaveAction, setPendingSaveAction] = useState<(() => Promise<void>) | null>(null);

  // Fetch current settings from backend
  const fetchCurrentSettings = async () => {
    try {
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) return;

      const data = await adminAPI.getSettings();
      
      if (data.success) {
        const settings = data.data;
        
        // Update all state variables with current values
        setSiteName(settings.site_name || 'TomYum Finance');
        setSiteDescription(settings.site_description || 'Digital Finance Platform');
        setMaintenanceMode(settings.maintenance_mode ?? false);
        setRegistrationEnabled(settings.registration_enabled ?? true);
        setWithdrawalsEnabled(settings.withdrawals_enabled ?? true);
        setMaxWithdrawalLimit(settings.max_withdrawal_limit?.toString() || '100000');
        setMaxDailyWithdrawalLimit(settings.max_daily_withdrawal_limit?.toString() || '500000');
        setMinWithdrawalAmount(settings.min_withdrawal_amount?.toString() || '100');
        setWithdrawalFee(settings.withdrawal_fee?.toString() || '5');
        setEmailNotifications(settings.email_notifications ?? true);
        setPushNotifications(settings.push_notifications ?? true);
        setTradingEnabled(settings.trading_enabled ?? true);
        setMinTradeAmount(settings.min_trade_amount?.toString() || '10');
        setMaxTradeAmount(settings.max_trade_amount?.toString() || '100000');
        setTradingFee(settings.trading_fee?.toString() || '0.1');
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  // Security verification functions
  const openSecurityModal = (saveAction: () => Promise<void>) => {
    setPendingSaveAction(() => saveAction);
    setIsSecurityModalOpen(true);
    setSecurityPassword('');
    setSecurityKey('');
  };

  const handleSecurityVerification = async () => {
    try {
      // Validate inputs
      if (!securityPassword.trim()) {
        toast({
          title: 'Error',
          description: 'Please enter your password',
          variant: 'destructive',
        });
        return;
      }

      if (securityKey.trim() !== '123') {
        toast({
          title: 'Error',
          description: 'Invalid security key',
          variant: 'destructive',
        });
        return;
      }

      // Verify admin password
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        toast({
          title: 'Error',
          description: 'Admin session not found',
          variant: 'destructive',
        });
        return;
      }

      // Verify password with backend
      await adminAPI.verifyPassword(securityPassword);

      // Close modal and execute pending action
      setIsSecurityModalOpen(false);
      setSecurityPassword('');
      setSecurityKey('');
      
      if (pendingSaveAction) {
        await pendingSaveAction();
      }
      
    } catch (error) {
      toast({
        title: 'Error',
        description: `Security verification failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  };

  const cancelSecurityVerification = () => {
    setIsSecurityModalOpen(false);
    setSecurityPassword('');
    setSecurityKey('');
    setPendingSaveAction(null);
  };

  // Load settings on component mount
  useEffect(() => {
    fetchCurrentSettings();
  }, []);

  // API functions for updating settings
  const updateGeneralSettings = async () => {
    try {
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        toast({
          title: 'Error',
          description: 'Admin authentication not found. Please login again.',
          variant: 'destructive',
        });
        return;
      }

      await adminAPI.updateGeneralSettings({
        site_name: siteName,
        site_description: siteDescription,
        maintenance_mode: maintenanceMode,
        registration_enabled: registrationEnabled,
      });

      toast({
        title: 'Settings Saved',
        description: 'General settings have been updated successfully.',
      });
      // Refresh settings to get updated values
      await fetchCurrentSettings();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to update general settings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  };

  const handleSaveGeneralSettings = () => {
    openSecurityModal(updateGeneralSettings);
  };

  const updateSecuritySettings = async () => {
    try {
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        toast({
          title: 'Error',
          description: 'Admin authentication not found. Please login again.',
          variant: 'destructive',
        });
        return;
      }

      await adminAPI.updateSecuritySettings({
        withdrawals_enabled: withdrawalsEnabled,
        max_withdrawal_limit: parseFloat(maxWithdrawalLimit),
        max_daily_withdrawal_limit: parseFloat(maxDailyWithdrawalLimit),
        min_withdrawal_amount: parseFloat(minWithdrawalAmount),
        withdrawal_fee: parseFloat(withdrawalFee),
      });

      toast({
        title: 'Settings Saved',
        description: 'Security settings have been updated successfully.',
      });
      // Refresh settings to get updated values
      await fetchCurrentSettings();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to update security settings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  };

  const handleSaveSecuritySettings = () => {
    openSecurityModal(updateSecuritySettings);
  };

  const updateNotificationSettings = async () => {
    try {
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        toast({
          title: 'Error',
          description: 'Admin authentication not found. Please login again.',
          variant: 'destructive',
        });
        return;
      }

      await adminAPI.updateNotificationSettings({
        email_notifications: emailNotifications,
        push_notifications: pushNotifications,
      });

      toast({
        title: 'Settings Saved',
        description: 'Notification settings have been updated successfully.',
      });
      // Refresh settings to get updated values
      await fetchCurrentSettings();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to update notification settings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  };

  const handleSaveNotificationSettings = () => {
    openSecurityModal(updateNotificationSettings);
  };

  const updateTradingSettings = async () => {
    try {
      const adminAuth = localStorage.getItem('adminAuth');
      if (!adminAuth) {
        toast({
          title: 'Error',
          description: 'Admin authentication not found. Please login again.',
          variant: 'destructive',
        });
        return;
      }

      await adminAPI.updateTradingSettings({
        trading_enabled: tradingEnabled,
        min_trade_amount: parseFloat(minTradeAmount),
        max_trade_amount: parseFloat(maxTradeAmount),
        trading_fee: parseFloat(tradingFee),
      });

      toast({
        title: 'Settings Saved',
        description: 'Trading settings have been updated successfully.',
      });
      await fetchCurrentSettings();
    } catch (error) {
      toast({
        title: 'Error',
        description: `Failed to update trading settings: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    }
  };

  const handleSaveTradingSettings = () => {
    if (TRADING_SETTINGS_LOCKED) return;
    openSecurityModal(updateTradingSettings);
  };

  const settingsTabTriggerClass =
    'gap-2 rounded-md data-[state=active]:bg-brand/20 data-[state=active]:text-brand data-[state=active]:shadow-sm data-[state=active]:font-semibold data-[state=inactive]:text-text-muted data-[state=inactive]:hover:text-text';

  return (
    <AdminGuard>
      <AdminLayout title="Settings" subtitle="Configure platform settings">
          {/* Settings Content */}
          <div className="p-6">
            <Tabs defaultValue="general" className="space-y-6">
              <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-4 gap-1 rounded-lg bg-surface p-1 border border-border/50">
                <TabsTrigger value="general" className={settingsTabTriggerClass}>
                  <Globe className="h-4 w-4 shrink-0" />
                  General
                </TabsTrigger>
                <TabsTrigger value="security" className={settingsTabTriggerClass}>
                  <Shield className="h-4 w-4 shrink-0" />
                  Security
                </TabsTrigger>
                <TabsTrigger value="notifications" className={settingsTabTriggerClass}>
                  <Bell className="h-4 w-4 shrink-0" />
                  Notifications
                </TabsTrigger>
                <TabsTrigger
                  value="trading"
                  title={TRADING_SETTINGS_LOCKED ? 'Trading settings are locked (view only)' : undefined}
                  className={cn(
                    settingsTabTriggerClass,
                    TRADING_SETTINGS_LOCKED && 'opacity-75 data-[state=inactive]:opacity-60',
                  )}
                >
                  <Database className="h-4 w-4 shrink-0" />
                  Trading
                  {TRADING_SETTINGS_LOCKED ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden />
                  ) : null}
                </TabsTrigger>
              </TabsList>

              {/* General Settings */}
              <TabsContent value="general">
                <Card className="border-border/50">
                  <CardHeader>
                    <CardTitle>General Settings</CardTitle>
                    <CardDescription>
                      Configure basic platform settings and preferences
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="siteName">Site Name</Label>
                      <Input
                        id="siteName"
                        value={siteName}
                        onChange={(e) => setSiteName(e.target.value)}
                        className="bg-bg border-border/50"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="siteDescription">Site Description</Label>
                      <Textarea
                        id="siteDescription"
                        value={siteDescription}
                        onChange={(e) => setSiteDescription(e.target.value)}
                        rows={3}
                        className="bg-bg border-border/50"
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="maintenance">Maintenance Mode</Label>
                        <p className="text-sm text-text-muted">
                          Enable to show maintenance page to users
                        </p>
                      </div>
                      <Switch
                        id="maintenance"
                        checked={maintenanceMode}
                        onCheckedChange={setMaintenanceMode}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="registration">User Registration</Label>
                        <p className="text-sm text-text-muted">
                          Allow new users to register
                        </p>
                      </div>
                      <Switch
                        id="registration"
                        checked={registrationEnabled}
                        onCheckedChange={setRegistrationEnabled}
                      />
                    </div>
                    
                    <Button 
                      onClick={handleSaveGeneralSettings}
                      className="bg-brand hover:bg-brand-hover text-white gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save General Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Security Settings */}
              <TabsContent value="security">
                <Card className="border-border/50">
                  <CardHeader>
                    <CardTitle>Security Settings</CardTitle>
                    <CardDescription>
                      Manage platform security and authentication settings
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="withdrawals">Enable Withdrawals</Label>
                        <p className="text-sm text-text-muted">
                          Allow users to withdraw funds
                        </p>
                      </div>
                      <Switch
                        id="withdrawals"
                        checked={withdrawalsEnabled}
                        onCheckedChange={setWithdrawalsEnabled}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="withdrawalFee">Withdrawal Fee (%)</Label>
                      <Input
                        id="withdrawalFee"
                        type="number"
                        step="0.1"
                        value={withdrawalFee}
                        onChange={(e) => setWithdrawalFee(e.target.value)}
                        className="bg-bg border-border/50"
                        placeholder="5"
                      />
                      <p className="text-sm text-text-muted">
                        Percentage fee applied to all withdrawals
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="maxWithdrawal">Max Withdrawal per Transaction (THB)</Label>
                      <Input
                        id="maxWithdrawal"
                        type="number"
                        value={maxWithdrawalLimit}
                        onChange={(e) => setMaxWithdrawalLimit(e.target.value)}
                        className="bg-bg border-border/50"
                        placeholder="100000"
                      />
                      <p className="text-sm text-text-muted">
                        Maximum amount allowed per withdrawal
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="maxDailyWithdrawal">Max Daily Withdrawal Limit (THB)</Label>
                      <Input
                        id="maxDailyWithdrawal"
                        type="number"
                        value={maxDailyWithdrawalLimit}
                        onChange={(e) => setMaxDailyWithdrawalLimit(e.target.value)}
                        className="bg-bg border-border/50"
                        placeholder="500000"
                      />
                      <p className="text-sm text-text-muted">
                        Maximum total withdrawals per user per day
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="minWithdrawal">Minimum Withdrawal Amount (THB)</Label>
                      <Input
                        id="minWithdrawal"
                        type="number"
                        value={minWithdrawalAmount}
                        onChange={(e) => setMinWithdrawalAmount(e.target.value)}
                        className="bg-bg border-border/50"
                        placeholder="100"
                      />
                      <p className="text-sm text-text-muted">
                        Minimum amount required for withdrawal
                      </p>
                    </div>
                    
                    <Button 
                      onClick={handleSaveSecuritySettings}
                      className="bg-brand hover:bg-brand-hover text-white gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save Security Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Notification Settings */}
              <TabsContent value="notifications">
                <Card className="border-border/50">
                  <CardHeader>
                    <CardTitle>Notification Settings</CardTitle>
                    <CardDescription>
                      Configure notification preferences and channels
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="emailNotif">Email Notifications</Label>
                        <p className="text-sm text-text-muted">
                          Send notifications via email
                        </p>
                      </div>
                      <Switch
                        id="emailNotif"
                        checked={emailNotifications}
                        onCheckedChange={setEmailNotifications}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <Label htmlFor="pushNotif">Push Notifications</Label>
                        <p className="text-sm text-text-muted">
                          Send browser push notifications
                        </p>
                      </div>
                      <Switch
                        id="pushNotif"
                        checked={pushNotifications}
                        onCheckedChange={setPushNotifications}
                      />
                    </div>
                    
                    <Button 
                      onClick={handleSaveNotificationSettings}
                      className="bg-brand hover:bg-brand-hover text-white gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save Notification Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Trading Settings — tab stays visible; form is read-only while locked */}
              <TabsContent value="trading">
                <Card className="border-border/50">
                  <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2">
                      Trading Settings
                      {TRADING_SETTINGS_LOCKED ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
                          <Lock className="h-3 w-3" />
                          Locked
                        </span>
                      ) : null}
                    </CardTitle>
                    <CardDescription>
                      Configure trading limits and fees
                      {TRADING_SETTINGS_LOCKED
                        ? ' — editing is disabled until this section is unlocked in code.'
                        : ''}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {TRADING_SETTINGS_LOCKED ? (
                      <div
                        className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 flex gap-3 text-sm"
                        role="status"
                      >
                        <Lock className="h-5 w-5 shrink-0 text-warning" aria-hidden />
                        <div>
                          <p className="font-medium text-warning">Trading settings are locked</p>
                          <p className="mt-1 text-text-muted">
                            Values are read-only for now. To allow changes, set{' '}
                            <code className="rounded bg-bg px-1 py-0.5 text-xs">TRADING_SETTINGS_LOCKED</code> to{' '}
                            <code className="rounded bg-bg px-1 py-0.5 text-xs">false</code> in{' '}
                            <code className="rounded bg-bg px-1 py-0.5 text-xs">AdminSettings.tsx</code>.
                          </p>
                        </div>
                      </div>
                    ) : null}

                    <div className="flex items-center justify-between gap-4">
                      <div className="space-y-0.5">
                        <Label htmlFor="tradingEnabled">Trading Enabled</Label>
                        <p className="text-sm text-text-muted">Allow users to perform trades</p>
                      </div>
                      <Switch
                        id="tradingEnabled"
                        checked={tradingEnabled}
                        onCheckedChange={setTradingEnabled}
                        disabled={TRADING_SETTINGS_LOCKED}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="minTrade">Minimum Trade Amount ($)</Label>
                      <Input
                        id="minTrade"
                        type="number"
                        value={minTradeAmount}
                        onChange={(e) => setMinTradeAmount(e.target.value)}
                        className="bg-bg border-border/50"
                        disabled={TRADING_SETTINGS_LOCKED}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="maxTrade">Maximum Trade Amount ($)</Label>
                      <Input
                        id="maxTrade"
                        type="number"
                        value={maxTradeAmount}
                        onChange={(e) => setMaxTradeAmount(e.target.value)}
                        className="bg-bg border-border/50"
                        disabled={TRADING_SETTINGS_LOCKED}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="tradingFee">Trading Fee (%)</Label>
                      <Input
                        id="tradingFee"
                        type="number"
                        step="0.01"
                        value={tradingFee}
                        onChange={(e) => setTradingFee(e.target.value)}
                        className="bg-bg border-border/50"
                        disabled={TRADING_SETTINGS_LOCKED}
                      />
                    </div>

                    <Button
                      type="button"
                      onClick={handleSaveTradingSettings}
                      disabled={TRADING_SETTINGS_LOCKED}
                      className="bg-brand hover:bg-brand-hover text-white gap-2 disabled:pointer-events-none disabled:opacity-50"
                    >
                      <Save className="h-4 w-4" />
                      Save Trading Settings
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
      </AdminLayout>

      {/* Security Verification Modal */}
      <Dialog open={isSecurityModalOpen} onOpenChange={setIsSecurityModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-brand" />
              Security Verification Required
            </DialogTitle>
            <DialogDescription>
              Please enter your password and security key to save settings.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="securityPassword">Admin Password</Label>
              <Input
                id="securityPassword"
                type="password"
                value={securityPassword}
                onChange={(e) => setSecurityPassword(e.target.value)}
                placeholder="Enter your password"
                className="bg-bg border-border/50"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="securityKey">Security Key</Label>
              <Input
                id="securityKey"
                type="text"
                value={securityKey}
                onChange={(e) => setSecurityKey(e.target.value)}
                placeholder="Enter security key"
                className="bg-bg border-border/50"
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button
                onClick={handleSecurityVerification}
                className="bg-brand hover:bg-brand-hover text-white flex-1"
              >
                Verify & Save
              </Button>
              <Button
                onClick={cancelSecurityVerification}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminGuard>
  );
}