import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/authStore';
import { ledgerEntryAPI } from '@/lib/api';
import { toast } from '@/hooks/use-toast';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { WalletLayout } from '@/components/layouts/WalletLayout';

export default function DepositSandbox() {
  const { user } = useAuthStore();
  const [isCreatingTestEntry, setIsCreatingTestEntry] = useState(false);

  const handleTestLedgerCredit = async () => {
    if (!user?.uni_id) {
      toast({
        title: 'Error',
        description: 'User not authenticated',
        variant: 'destructive',
      });
      return;
    }

    setIsCreatingTestEntry(true);

    try {
      const testEntryData = {
        type: 'CREDIT' as const,
        amount_thb: 1000,
        amount_crypto: undefined,
        crypto_asset: 'TEST',
        ref_id: 'TEST_' + Date.now(),
        idempotency_key: 'TEST_' + Date.now() + '_entry',
        status: 'completed' as const,
        notes: 'Test deposit (ledger)',
      };

      const response = await ledgerEntryAPI.createEntry(testEntryData);

      if (response.success) {
        toast({
          title: 'Test entry created',
          description: 'Ledger credit recorded successfully.',
        });
      } else {
        toast({
          title: 'Error',
          description: response.message || 'Failed to create ledger entry',
          variant: 'destructive',
        });
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error('Test deposit error:', error);
      toast({
        title: 'Error',
        description: err.response?.data?.message || 'Failed to create ledger entry',
        variant: 'destructive',
      });
    } finally {
      setIsCreatingTestEntry(false);
    }
  };

  return (
    <AuthGuard>
      <WalletLayout title="Deposit sandbox" backTo="/deposit">
        <main className="container mx-auto px-4 py-8 max-w-lg pb-24 md:pb-8">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-border bg-surface p-6 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-semibold text-text">Development ledger credit</h2>
                <p className="mt-1 text-sm text-text-muted">
                  Creates a completed <span className="font-mono text-xs">CREDIT</span> ledger entry (1000 THB) against
                  your API. Use only in development.
                </p>
              </div>
            </div>

            <Button
              type="button"
              className="w-full bg-warning text-warning-foreground hover:bg-warning/90"
              onClick={handleTestLedgerCredit}
              disabled={isCreatingTestEntry}
            >
              {isCreatingTestEntry ? 'Creating…' : 'Create test ledger credit (1000 THB)'}
            </Button>

            <Button variant="outline" className="w-full gap-2" asChild>
              <Link to="/deposit">
                <ArrowLeft className="h-4 w-4" />
                Back to deposit
              </Link>
            </Button>
          </motion.div>
        </main>
      </WalletLayout>
    </AuthGuard>
  );
}
