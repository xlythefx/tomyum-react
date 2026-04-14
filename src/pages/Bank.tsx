import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, Building2, Smartphone, Plus, Check, X, ArrowLeft, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { paymentMethodAPI } from '@/lib/api';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { useIsMobile } from '@/hooks/use-mobile';
import { clampPromptPayDigits, PROMPTPAY_MAX_DIGITS } from '@/lib/utils';

interface PaymentMethod {
  id: number;
  method_type: 'bank_account' | 'promptpay';
  bank_name?: string;
  bank_code?: string | null;
  account_number?: string;
  account_holder_name?: string;
  promptpay_id?: string;
  is_default: boolean;
  status: string;
  created_at: string;
}

/** When true, users cannot choose “Bank Account” in the add form (PromptPay only). Existing bank methods can still be edited. */
const ADD_BANK_ACCOUNT_DISABLED = true;

const PRESET_BANK_NAMES = new Set([
  'Bangkok Bank',
  'Kasikorn Bank',
  'Siam Commercial Bank',
  'Krung Thai Bank',
  'Bank of Ayudhya',
  'TMB Bank',
  'Kiatnakin Bank',
]);

const Bank = () => {  // Bank component
  const navigate = useNavigate();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [formData, setFormData] = useState({
    type: 'promptpay' as 'bank_account' | 'promptpay',
    bankName: '',
    bankCode: '',
    accountNumber: '',
    accountName: '',
    promptPayId: '',
  });
  const [editForm, setEditForm] = useState({
    bankName: '',
    bankCode: '',
    accountNumber: '',
    accountName: '',
    promptPayId: '',
  });

  // Saved withdrawal destinations (API: payment_methods)
  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  const fetchPaymentMethods = async () => {
    try {
      setIsLoading(true);
      const response = await paymentMethodAPI.getPaymentMethods();
      if (response.success) {
        setPaymentMethods(response.data);
      }
    } catch (error: any) {
      console.error('Error fetching withdrawal accounts:', error);
      toast({
        title: 'Error',
        description: 'Failed to load withdrawal accounts',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPaymentMethod = async () => {
    // Check if already at max limit
    if (paymentMethods.length >= 5) {
      toast({
        title: 'Error',
        description: 'Maximum 5 withdrawal accounts allowed',
        variant: 'destructive'
      });
      return;
    }

    if (ADD_BANK_ACCOUNT_DISABLED && formData.type === 'bank_account') {
      toast({
        title: 'Unavailable',
        description: 'Adding bank accounts is not available right now. Use PromptPay.',
        variant: 'destructive',
      });
      return;
    }

    if (formData.type === 'bank_account' && (!formData.bankName || !formData.accountNumber || !formData.accountName)) {
      toast({
        title: 'Error',
        description: 'Please fill in all bank account details',
        variant: 'destructive'
      });
      return;
    }
    
    if (formData.type === 'promptpay' && !formData.promptPayId) {
      toast({
        title: 'Error',
        description: 'Please enter PromptPay ID',
        variant: 'destructive'
      });
      return;
    }

    try {
      const paymentData = {
        method_type: formData.type,
        bank_name: formData.type === 'bank_account' ? formData.bankName : undefined,
        bank_code: formData.type === 'bank_account' ? formData.bankCode.trim() || undefined : undefined,
        account_number: formData.type === 'bank_account' ? formData.accountNumber : undefined,
        account_holder_name: formData.type === 'bank_account' ? formData.accountName : undefined,
        promptpay_id: formData.type === 'promptpay' ? clampPromptPayDigits(formData.promptPayId) : undefined,
        is_default: paymentMethods.length === 0,
      };

      const response = await paymentMethodAPI.addPaymentMethod(paymentData);
      
      if (response.success) {
        await fetchPaymentMethods(); // Refresh the list
        setShowAddForm(false);
        setFormData({
          type: 'promptpay',
          bankName: '',
          bankCode: '',
          accountNumber: '',
          accountName: '',
          promptPayId: '',
        });
        
        toast({
          title: 'Success',
          description: 'Withdrawal account added'
        });
      }
    } catch (error: any) {
      console.error('Error adding withdrawal account:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to add withdrawal account',
        variant: 'destructive'
      });
    }
  };

  const setDefaultMethod = async (id: number) => {
    try {
      const response = await paymentMethodAPI.setDefaultPaymentMethod(id);
      if (response.success) {
        await fetchPaymentMethods(); // Refresh the list
        toast({
          title: 'Success',
          description: 'Default withdrawal account updated'
        });
      }
    } catch (error: any) {
      console.error('Error setting default withdrawal account:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to update default withdrawal account',
        variant: 'destructive'
      });
    }
  };

  const openEdit = (method: PaymentMethod) => {
    setShowAddForm(false);
    setEditingMethod(method);
    setEditForm({
      bankName: method.bank_name || '',
      bankCode: method.bank_code || '',
      accountNumber: method.account_number || '',
      accountName: method.account_holder_name || '',
      promptPayId: clampPromptPayDigits(method.promptpay_id || ''),
    });
  };

  const closeEdit = () => {
    setEditingMethod(null);
    setEditForm({
      bankName: '',
      bankCode: '',
      accountNumber: '',
      accountName: '',
      promptPayId: '',
    });
  };

  const handleUpdatePaymentMethod = async () => {
    if (!editingMethod) return;

    if (editingMethod.method_type === 'bank_account') {
      if (!editForm.bankName || !editForm.accountNumber || !editForm.accountName) {
        toast({
          title: 'Error',
          description: 'Please fill in all bank account details',
          variant: 'destructive',
        });
        return;
      }
    } else if (!editForm.promptPayId) {
      toast({
        title: 'Error',
        description: 'Please enter PromptPay ID',
        variant: 'destructive',
      });
      return;
    }

    try {
      const payload =
        editingMethod.method_type === 'bank_account'
          ? {
              method_type: 'bank_account' as const,
              bank_name: editForm.bankName,
              bank_code: editForm.bankCode.trim() || undefined,
              account_number: editForm.accountNumber,
              account_holder_name: editForm.accountName,
            }
          : {
              method_type: 'promptpay' as const,
              promptpay_id: clampPromptPayDigits(editForm.promptPayId),
            };

      const response = await paymentMethodAPI.updatePaymentMethod(editingMethod.id, payload);
      if (response.success) {
        await fetchPaymentMethods();
        closeEdit();
        toast({
          title: 'Success',
          description: 'Withdrawal account updated',
        });
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error('Error updating withdrawal account:', error);
      toast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to update withdrawal account',
        variant: 'destructive',
      });
    }
  };

  const removeMethod = async (id: number) => {
    try {
      const response = await paymentMethodAPI.deletePaymentMethod(id);
      if (response.success) {
        if (editingMethod?.id === id) closeEdit();
        await fetchPaymentMethods(); // Refresh the list
        toast({
          title: 'Success',
          description: 'Withdrawal account removed'
        });
      }
    } catch (error: any) {
      console.error('Error removing withdrawal account:', error);
      toast({
        title: 'Error',
        description: error.response?.data?.message || 'Failed to remove withdrawal account',
        variant: 'destructive'
      });
    }
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-surface/80 backdrop-blur-lg border-b border-border pt-[env(safe-area-inset-top,0px)]">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold">Withdrawal accounts</h1>
          </div>
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-4xl mx-auto"
        >
          {/* Main content without duplicate heading */}

          <div className="bg-surface rounded-2xl p-6 lg:p-8 border border-border/50 mb-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold">Saved accounts</h2>
                <p className="text-sm text-text-muted">
                  {paymentMethods.length}/5 accounts — where we send THB when you withdraw
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingMethod(null);
                  setShowAddForm(true);
                }}
                disabled={paymentMethods.length >= 5}
                className="flex items-center gap-2 px-4 py-2 bg-brand text-white rounded-xl hover:bg-brand-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
                Add account
              </button>
            </div>

            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand mx-auto mb-4"></div>
                <p className="text-text-muted">Loading accounts…</p>
              </div>
            ) : paymentMethods.length === 0 ? (
              <div className="text-center py-12">
                <Building2 className="w-16 h-16 text-text-muted mx-auto mb-4" />
                <p className="text-text-muted mb-4">No withdrawal accounts yet</p>
                <button
                  onClick={() => {
                    setEditingMethod(null);
                    setShowAddForm(true);
                  }}
                  className="text-brand hover:text-brand-hover transition-colors"
                >
                  Add your first account
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {paymentMethods.map((method) => (
                  <motion.div
                    key={method.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center justify-between p-4 bg-bg rounded-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-brand/10 rounded-full flex items-center justify-center">
                        {method.method_type === 'bank_account' && <Building2 className="w-6 h-6 text-brand" />}
                        {method.method_type === 'promptpay' && <Smartphone className="w-6 h-6 text-brand" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {method.method_type === 'bank_account' ? method.bank_name : 'PromptPay'}
                          </span>
                          {method.is_default && (
                            <span className="text-xs bg-accent/10 text-accent px-2 py-1 rounded-full">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-text-muted">
                          {method.method_type === 'bank_account' 
                            ? `****${method.account_number?.slice(-4)} - ${method.account_holder_name}`
                            : method.promptpay_id
                          }
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!method.is_default && (
                        <button
                          type="button"
                          onClick={() => setDefaultMethod(method.id)}
                          className="text-sm text-text-muted hover:text-text transition-colors"
                        >
                          Set as default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(method)}
                        className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-hover hover:text-brand"
                        aria-label="Edit withdrawal account"
                      >
                        <Pencil className="h-5 w-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeMethod(method.id)}
                        className="rounded-lg p-1.5 text-error transition-colors hover:bg-red-500/10"
                        aria-label="Remove withdrawal account"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>

          {editingMethod && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-surface mb-6 rounded-2xl border border-border/50 p-6 lg:p-8"
            >
              <h3 className="mb-6 text-lg font-semibold">Edit withdrawal account</h3>
              <p className="mb-4 text-sm text-text-muted">
                Type:{' '}
                <span className="font-medium text-text">
                  {editingMethod.method_type === 'bank_account' ? 'Bank account' : 'PromptPay'}
                </span>{' '}
                (to use a different type, add a new account)
              </p>

              <div className="space-y-4">
                {editingMethod.method_type === 'bank_account' ? (
                  <>
                    <div>
                      <label className="mb-2 block text-sm font-medium">Bank name</label>
                      <select
                        value={editForm.bankName}
                        onChange={(e) => setEditForm({ ...editForm, bankName: e.target.value })}
                        className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                      >
                        <option value="">Select bank</option>
                        {editForm.bankName && !PRESET_BANK_NAMES.has(editForm.bankName) && (
                          <option value={editForm.bankName}>{editForm.bankName}</option>
                        )}
                        <option value="Bangkok Bank">Bangkok Bank</option>
                        <option value="Kasikorn Bank">Kasikorn Bank</option>
                        <option value="Siam Commercial Bank">Siam Commercial Bank</option>
                        <option value="Krung Thai Bank">Krung Thai Bank</option>
                        <option value="Bank of Ayudhya">Bank of Ayudhya</option>
                        <option value="TMB Bank">TMB Bank</option>
                        <option value="Kiatnakin Bank">Kiatnakin Bank</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium">Bank code (optional)</label>
                      <input
                        type="text"
                        value={editForm.bankCode}
                        onChange={(e) => setEditForm({ ...editForm, bankCode: e.target.value })}
                        placeholder="e.g. SCB, KBNK"
                        maxLength={32}
                        className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium">Account number</label>
                      <input
                        type="text"
                        value={editForm.accountNumber}
                        onChange={(e) => setEditForm({ ...editForm, accountNumber: e.target.value })}
                        className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm font-medium">Account holder name</label>
                      <input
                        type="text"
                        value={editForm.accountName}
                        onChange={(e) => setEditForm({ ...editForm, accountName: e.target.value })}
                        className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="mb-2 block text-sm font-medium">PromptPay ID</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={PROMPTPAY_MAX_DIGITS}
                      value={editForm.promptPayId}
                      onChange={(e) =>
                        setEditForm({ ...editForm, promptPayId: clampPromptPayDigits(e.target.value) })
                      }
                      className="w-full rounded-xl border border-border bg-bg px-4 py-3 outline-none transition-colors focus:border-brand"
                    />
                    <p className="mt-2 text-xs text-text-muted">Up to {PROMPTPAY_MAX_DIGITS} digits.</p>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleUpdatePaymentMethod}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-white transition-colors hover:bg-brand-hover"
                  >
                    <Check className="h-4 w-4" />
                    Save changes
                  </button>
                  <button
                    type="button"
                    onClick={closeEdit}
                    className="flex-1 rounded-xl border border-border bg-bg px-4 py-3 transition-colors hover:bg-surface-hover"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {showAddForm && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-surface rounded-2xl p-6 lg:p-8 border border-border/50"
            >
              <h3 className="text-lg font-semibold mb-6">Add withdrawal account</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Method Type</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      disabled={ADD_BANK_ACCOUNT_DISABLED}
                      title={
                        ADD_BANK_ACCOUNT_DISABLED
                          ? 'Adding a bank account is not available right now'
                          : undefined
                      }
                      aria-disabled={ADD_BANK_ACCOUNT_DISABLED}
                      onClick={() => {
                        if (!ADD_BANK_ACCOUNT_DISABLED) {
                          setFormData({ ...formData, type: 'bank_account' });
                        }
                      }}
                      className={`p-3 rounded-xl border transition-colors ${
                        ADD_BANK_ACCOUNT_DISABLED
                          ? 'cursor-not-allowed border-border bg-bg/40 opacity-55'
                          : formData.type === 'bank_account'
                            ? 'border-brand bg-brand/10'
                            : 'border-border hover:border-brand/50'
                      }`}
                    >
                      <Building2 className="mx-auto mb-1 h-5 w-5" />
                      <span className="text-sm">Bank Account</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, type: 'promptpay' })}
                      className={`p-3 rounded-xl border transition-colors ${
                        formData.type === 'promptpay' 
                          ? 'border-brand bg-brand/10' 
                          : 'border-border hover:border-brand/50'
                      }`}
                    >
                      <Smartphone className="w-5 h-5 mx-auto mb-1" />
                      <span className="text-sm">PromptPay</span>
                    </button>
                  </div>
                </div>

                {formData.type === 'bank_account' ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-2">Bank Name</label>
                      <select
                        value={formData.bankName}
                        onChange={(e) => setFormData({...formData, bankName: e.target.value})}
                        className="w-full px-4 py-3 bg-bg rounded-xl border border-border focus:border-brand outline-none transition-colors"
                      >
                        <option value="">Select Bank</option>
                        <option value="Bangkok Bank">Bangkok Bank</option>
                        <option value="Kasikorn Bank">Kasikorn Bank</option>
                        <option value="Siam Commercial Bank">Siam Commercial Bank</option>
                        <option value="Krung Thai Bank">Krung Thai Bank</option>
                        <option value="Bank of Ayudhya">Bank of Ayudhya</option>
                        <option value="TMB Bank">TMB Bank</option>
                        <option value="Kiatnakin Bank">Kiatnakin Bank</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Account Number</label>
                      <input
                        type="text"
                        value={formData.accountNumber}
                        onChange={(e) => setFormData({...formData, accountNumber: e.target.value})}
                        placeholder="Enter account number"
                        className="w-full px-4 py-3 bg-bg rounded-xl border border-border focus:border-brand outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Account Name</label>
                      <input
                        type="text"
                        value={formData.accountName}
                        onChange={(e) => setFormData({...formData, accountName: e.target.value})}
                        placeholder="Enter account holder name"
                        className="w-full px-4 py-3 bg-bg rounded-xl border border-border focus:border-brand outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Bank code (optional)</label>
                      <input
                        type="text"
                        value={formData.bankCode}
                        onChange={(e) => setFormData({ ...formData, bankCode: e.target.value })}
                        placeholder="e.g. SCB — for payouts"
                        maxLength={32}
                        className="w-full px-4 py-3 bg-bg rounded-xl border border-border focus:border-brand outline-none transition-colors"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-sm font-medium mb-2">PromptPay ID</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={PROMPTPAY_MAX_DIGITS}
                      value={formData.promptPayId}
                      onChange={(e) =>
                        setFormData({ ...formData, promptPayId: clampPromptPayDigits(e.target.value) })
                      }
                      placeholder="Phone number or National ID"
                      className="w-full px-4 py-3 bg-bg rounded-xl border border-border focus:border-brand outline-none transition-colors"
                    />
                    <p className="text-xs text-text-muted mt-2">Up to {PROMPTPAY_MAX_DIGITS} digits.</p>
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleAddPaymentMethod}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-white transition-colors hover:bg-brand-hover"
                  >
                    <Check className="h-4 w-4" />
                    Add account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddForm(false);
                      setFormData({
                        type: 'promptpay',
                        bankName: '',
                        bankCode: '',
                        accountNumber: '',
                        accountName: '',
                        promptPayId: '',
                      });
                    }}
                    className="flex-1 rounded-xl border border-border bg-bg px-4 py-3 transition-colors hover:bg-surface-hover"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>
      </main>
      
      {/* Bottom Navigation for Mobile */}
      {isMobile && <BottomNavigation />}
    </div>
    </AuthGuard>
  );
};

export default Bank;