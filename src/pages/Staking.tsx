import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Coins, Lock, TrendingUp, Info, Droplets } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { AuthGuard } from '@/components/guards/AuthGuard';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { useIsMobile } from '@/hooks/use-mobile';

const stakingPeriods = [
  {
    id: 'week',
    name: '1 Week',
    days: 7,
    apr: 35,
    bonus: 0,
    minAmount: 100,
  },
  {
    id: 'month',
    name: '1 Month',
    days: 30,
    apr: 40,
    bonus: 5,
    minAmount: 500,
  },
  {
    id: 'year',
    name: '1 Year',
    days: 365,
    apr: 50,
    bonus: 15,
    minAmount: 1000,
  },
];

const Staking = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [selectedPeriod, setSelectedPeriod] = useState(stakingPeriods[0]);
  const [amount, setAmount] = useState('');
  const [estimatedRewards, setEstimatedRewards] = useState(0);
  const [isStaking, setIsStaking] = useState(false);
  const [activeTab, setActiveTab] = useState('stake');
  const [showTestnetModal, setShowTestnetModal] = useState(false);
  
  // Mock data - in production this would come from API
  const [walletBalance, setWalletBalance] = useState(() => {
    // Load from localStorage on component mount
    const savedBalance = localStorage.getItem('soupBalance');
    return savedBalance ? parseInt(savedBalance) : 10000;
  }); // $SOUP balance
  const totalStaked = 5000; // Currently staked
  const totalEarned = 164.38; // Total rewards earned
  const totalValueLocked = 12500000; // TVL in protocol
  
  const [activeStakes, setActiveStakes] = useState([
    {
      id: 1,
      amount: 5000,
      period: '1 Month',
      apr: 40,
      startDate: '2025-01-15',
      endDate: '2025-02-15',
      earned: 164.38,
      status: 'active',
    },
  ]);


  useEffect(() => {
    if (amount && !isNaN(Number(amount))) {
      const principal = Number(amount);
      const rate = selectedPeriod.apr / 100;
      const time = selectedPeriod.days / 365;
      const rewards = principal * rate * time;
      setEstimatedRewards(rewards);
    } else {
      setEstimatedRewards(0);
    }
  }, [amount, selectedPeriod]);

  // Show testnet modal on component load
  useEffect(() => {
    const hasSeenTestnetWarning = localStorage.getItem('hasSeenTestnetWarning');
    if (!hasSeenTestnetWarning) {
      setShowTestnetModal(true);
    }
  }, []);

  const handleTestnetConfirm = () => {
    localStorage.setItem('hasSeenTestnetWarning', 'true');
    setShowTestnetModal(false);
  };

  const handleFaucet = () => {
    const faucetAmount = 5000;
    const newBalance = walletBalance + faucetAmount;
    setWalletBalance(newBalance);
    
    // Store in localStorage
    localStorage.setItem('soupBalance', newBalance.toString());
    
    toast.success(`Added ${faucetAmount} $SOUP to your wallet!`);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Allow empty string for clearing
    if (value === '') {
      setAmount('');
      return;
    }
    
    // Convert to number and validate
    const numValue = parseFloat(value);
    
    // Security: Prevent entering more than available balance
    if (numValue > walletBalance) {
      toast.error(`Amount cannot exceed your balance of ${formatCurrency(walletBalance)} $SOUP`);
      setAmount(walletBalance.toString()); // Set to max balance
      return;
    }
    
    // Security: Prevent negative amounts
    if (numValue < 0) {
      toast.error('Amount cannot be negative');
      setAmount('0');
      return;
    }
    
    setAmount(value);
  };

  const handleStake = () => {
    if (!amount || Number(amount) < selectedPeriod.minAmount) {
      toast.error(`Minimum stake amount is ${selectedPeriod.minAmount} $SOUP`);
      return;
    }

    // Security: Double-check amount doesn't exceed balance
    const amountValue = Number(amount);
    if (amountValue > walletBalance) {
      toast.error(`Amount cannot exceed your balance of ${formatCurrency(walletBalance)} $SOUP`);
      return;
    }

    setIsStaking(true);
    setTimeout(() => {
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + selectedPeriod.days);
      
      const newStake = {
        id: activeStakes.length + 1,
        amount: Number(amount),
        period: selectedPeriod.name,
        apr: selectedPeriod.apr,
        startDate: new Date().toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        earned: 0,
        status: 'active',
      };
      
      // Update wallet balance after staking
      const newBalance = walletBalance - Number(amount);
      setWalletBalance(newBalance);
      localStorage.setItem('soupBalance', newBalance.toString());
      
      setActiveStakes([...activeStakes, newStake]);
      setAmount('');
      setIsStaking(false);
      toast.success(`Successfully staked ${amount} $SOUP for ${selectedPeriod.name}`);
    }, 2000);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-bg">
      {/* Testnet Modal */}
      <Dialog open={showTestnetModal} onOpenChange={setShowTestnetModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center">⚠️ Testnet Environment</DialogTitle>
            <DialogDescription className="text-center">
              This is for <strong>Test Purposes Only</strong> - like a testnet environment.
              <br /><br />
              All transactions and staking activities are simulated and do not involve real funds.
              Use the faucet to get test tokens and explore the staking features safely.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2">
            <Button onClick={handleTestnetConfirm} className="w-full bg-brand hover:bg-brand-hover">
              I Understand - Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Header */}
      <header className="sticky top-0 z-10 bg-surface/80 backdrop-blur-lg border-b border-border pt-[env(safe-area-inset-top,0px)]">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="container mx-auto px-4 py-4 flex items-center justify-between"
        >
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div>
              <h1 className="text-xl font-bold">$SOUP Staking</h1>
              <p className="text-text-muted text-xs">Earn up to 50% APR</p>
            </div>
          </div>
        </motion.div>
      </header>

      <div className="container max-w-6xl mx-auto p-4">

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
        >
          <Card className="p-6 bg-surface border-border/50">
            {/* Balance Info */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 pb-6 border-b border-border/50"
            >
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.3 }}
              >
                <p className="text-text-muted text-sm mb-1">Available Balance</p>
                <p className="text-xl font-bold">{formatCurrency(walletBalance)} $SOUP</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.4 }}
              >
                <p className="text-text-muted text-sm mb-1">Currently Staked</p>
                <p className="text-xl font-bold text-brand">{formatCurrency(totalStaked)} $SOUP</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.5 }}
              >
                <p className="text-text-muted text-sm mb-1">Total Earned</p>
                <p className="text-xl font-bold text-green-500">+{formatCurrency(totalEarned)} $SOUP</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.6 }}
              >
                <p className="text-text-muted text-sm mb-1">Total Value Locked</p>
                <p className="text-xl font-bold">฿{formatCurrency(totalValueLocked)}</p>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid grid-cols-3 w-full mb-6">
              <TabsTrigger 
                value="stake" 
                className="data-[state=active]:bg-brand data-[state=active]:text-white"
              >
                Stake $SOUP
              </TabsTrigger>
              <TabsTrigger 
                value="my-stakes"
                className="data-[state=active]:bg-brand data-[state=active]:text-white"
              >
                My Stakes
              </TabsTrigger>
              <TabsTrigger 
                value="faucet"
                className="data-[state=active]:bg-brand data-[state=active]:text-white"
              >
                Faucet
              </TabsTrigger>
            </TabsList>

            <TabsContent value="stake" className="space-y-6">
              {/* Staking Period Selection */}
              <div>
                <Label className="text-base font-semibold mb-3 block">Select Staking Period</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {stakingPeriods.map((period) => (
                    <motion.div
                      key={period.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <Card 
                        className={`p-4 cursor-pointer transition-all ${
                          selectedPeriod.id === period.id 
                            ? 'border-brand bg-brand/5' 
                            : 'border-border/50 hover:border-border'
                        }`}
                        onClick={() => setSelectedPeriod(period)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium">{period.name}</span>
                          {period.bonus > 0 && (
                            <Badge variant="secondary" className="bg-brand/10 text-brand text-xs">
                              +{period.bonus}% Bonus
                            </Badge>
                          )}
                        </div>
                        <div className="text-2xl font-bold text-brand mb-2">
                          {period.apr}% APR
                        </div>
                        <div className="text-sm text-text-muted">
                          Min: {period.minAmount} $SOUP
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Amount Input */}
              <div>
                <Label htmlFor="amount" className="text-base font-semibold mb-3 block">
                  Amount to Stake
                </Label>
                <div className="relative">
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0"
                    value={amount}
                    onChange={handleAmountChange}
                    min="0"
                    max={walletBalance}
                    step="0.01"
                    className="pr-20 h-12 text-lg bg-bg"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted">
                    $SOUP
                  </div>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <p className="text-sm text-text-muted">
                    Min: {selectedPeriod.minAmount} $SOUP
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setAmount(walletBalance.toString())}
                    className="text-brand hover:text-brand hover:bg-brand/10"
                  >
                    Max
                  </Button>
                </div>
              </div>

              {/* Staking Summary */}
              {amount && Number(amount) > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 bg-bg rounded-lg border border-border/50"
                >
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-text-muted">Lock Period</span>
                      <span className="font-medium">{selectedPeriod.days} days</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">APR</span>
                      <span className="font-medium text-brand">{selectedPeriod.apr}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-text-muted">Estimated Rewards</span>
                      <span className="font-medium text-green-500">
                        +{formatCurrency(estimatedRewards)} $SOUP
                      </span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-border/50">
                      <span className="text-text-muted">Total Return</span>
                      <span className="font-bold text-lg">
                        {formatCurrency(Number(amount) + estimatedRewards)} $SOUP
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Stake Button */}
              <Button 
                onClick={handleStake}
                disabled={!amount || Number(amount) < selectedPeriod.minAmount || isStaking}
                className="w-full h-12 bg-gradient-to-r from-brand to-brand-dark hover:opacity-90 text-white font-semibold"
                size="lg"
              >
                {isStaking ? (
                  <span className="flex items-center gap-2">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    >
                      <Coins className="w-5 h-5" />
                    </motion.div>
                    Staking...
                  </span>
                ) : (
                  `Stake ${amount || '0'} $SOUP`
                )}
              </Button>

              {/* Info Note */}
              <div className="flex items-start gap-2 p-3 bg-brand/5 rounded-lg">
                <Info className="w-4 h-4 text-brand mt-0.5" />
                <p className="text-sm text-text-muted">
                  Your tokens will be locked for {selectedPeriod.days} days. 
                  Early unstaking will result in a 10% penalty fee.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="my-stakes" className="space-y-4">
              {activeStakes.length > 0 ? (
                <div className="space-y-3">
                  {activeStakes.map((stake) => (
                    <motion.div
                      key={stake.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 bg-bg rounded-lg border border-border/50"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-brand/10 rounded-full flex items-center justify-center">
                            <Coins className="w-5 h-5 text-brand" />
                          </div>
                          <div>
                            <p className="font-semibold">{formatCurrency(stake.amount)} $SOUP</p>
                            <p className="text-sm text-text-muted">{stake.period} • {stake.apr}% APR</p>
                          </div>
                        </div>
                        <Badge variant={stake.status === 'active' ? 'default' : 'secondary'}>
                          {stake.status}
                        </Badge>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-4 text-sm">
                        <div>
                          <p className="text-text-muted">Start Date</p>
                          <p className="font-medium">{stake.startDate}</p>
                        </div>
                        <div>
                          <p className="text-text-muted">End Date</p>
                          <p className="font-medium">{stake.endDate}</p>
                        </div>
                        <div>
                          <p className="text-text-muted">Earned</p>
                          <p className="font-medium text-green-500">+{formatCurrency(stake.earned)} $SOUP</p>
                        </div>
                      </div>
                      
                      <div className="mt-4 flex gap-2">
                        <Button variant="outline" size="sm" className="flex-1">
                          Claim Rewards
                        </Button>
                        <Button variant="outline" size="sm" className="flex-1">
                          Unstake Early (-10%)
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Coins className="w-12 h-12 text-text-muted mx-auto mb-4" />
                  <p className="text-text-muted">No active stakes</p>
                  <p className="text-sm text-text-muted mt-2">
                    Start staking to earn rewards
                  </p>
                </div>
              )}
              </TabsContent>

              <TabsContent value="faucet" className="space-y-6">
                <div className="text-center py-8">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                    className="w-20 h-20 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-6"
                  >
                    <Droplets className="w-10 h-10 text-blue-500" />
                  </motion.div>
                  
                  <h3 className="text-2xl font-bold mb-4">$SOUP Faucet</h3>
                  <p className="text-text-muted mb-6">
                    Get free $SOUP tokens for testing the staking platform
                  </p>
                  
                  <div className="bg-bg rounded-lg p-6 border border-border/50 mb-6">
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-text-muted">Current Balance</span>
                        <span className="text-2xl font-bold text-brand">
                          {formatCurrency(walletBalance)} $SOUP
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-text-muted">Faucet Amount</span>
                        <span className="text-lg font-semibold text-blue-500">
                          +5,000 $SOUP
                        </span>
                      </div>
                      <div className="h-px bg-border/50" />
                      <div className="flex justify-between items-center">
                        <span className="text-text-muted">New Balance</span>
                        <span className="text-2xl font-bold text-green-500">
                          {formatCurrency(walletBalance + 5000)} $SOUP
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <Button
                    onClick={handleFaucet}
                    className="w-full h-12 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold"
                    size="lg"
                  >
                    <Droplets className="w-5 h-5 mr-2" />
                    Get $SOUP
                  </Button>
                  
                  <p className="text-sm text-text-muted mt-4">
                    This is for testing purposes only. Tokens are stored locally.
                  </p>
                </div>
              </TabsContent>
              </Tabs>
            </motion.div>
          </Card>
        </motion.div>
      </div>
      
      {/* Bottom Navigation for Mobile */}
      {isMobile && <BottomNavigation />}
    </div>
    </AuthGuard>
  );
};

export default Staking;