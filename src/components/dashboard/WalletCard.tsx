import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ledgerEntryAPI, api } from '@/lib/api';
import { BalanceCardV2 } from '@/components/ui/balanceCardV2';

export const WalletCard = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [totalCredits, setTotalCredits] = useState(0);
  const [totalDebits, setTotalDebits] = useState(0);
  const [isLoadingBalance, setIsLoadingBalance] = useState(true);
  const [thbPerUsd, setThbPerUsd] = useState<number | null>(null);

  const totalValue = totalCredits - totalDebits;
  const scanRouteActive = location.pathname === '/scan-to-pay';

  useEffect(() => {
    const calculateBalance = async () => {
      if (!user?.uni_id) return;

      try {
        setIsLoadingBalance(true);
        const response = await ledgerEntryAPI.getEntries();

        if (response.success && response.data?.data) {
          const transactions = response.data.data;

          const completedTransactions = transactions.filter((tx: any) => tx.status === 'completed');

          const credits = completedTransactions
            .filter((tx: any) => tx.type === 'CREDIT' || tx.type === 'CREDIT_HOLD')
            .reduce((sum: number, tx: any) => sum + parseFloat(tx.amount_thb), 0);

          const debits = completedTransactions
            .filter((tx: any) => tx.type === 'DEBIT' || tx.type === 'DEBIT_HOLD')
            .reduce((sum: number, tx: any) => sum + parseFloat(tx.amount_thb), 0);

          setTotalCredits(credits);
          setTotalDebits(debits);
        }
      } catch (error) {
        console.error('Failed to calculate balance:', error);
        setTotalCredits(parseFloat(user?.balance_thb || '0'));
        setTotalDebits(0);
      } finally {
        setIsLoadingBalance(false);
      }
    };

    calculateBalance();
  }, [user?.uni_id, user?.balance_thb]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await api.get<{ customer_thb_per_usd?: number }>('/fx/usd-thb');
        if (cancelled) return;
        const r = data?.customer_thb_per_usd;
        setThbPerUsd(typeof r === 'number' && r > 0 ? r : null);
      } catch {
        if (!cancelled) setThbPerUsd(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <BalanceCardV2
        title="Portfolio"
        balanceBaht={totalValue}
        thbPerUsd={thbPerUsd}
        loading={isLoadingBalance}
        scanActive={scanRouteActive}
        onReceive={() => navigate('/deposit')}
        onSend={() => navigate('/withdraw')}
        onScan={() => navigate('/scan-to-pay')}
      />
    </motion.div>
  );
};
