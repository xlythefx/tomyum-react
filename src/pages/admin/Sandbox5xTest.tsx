import { useState, useCallback } from 'react';
import {
  Server,
  RefreshCw,
  Wallet,
  ArrowDownRight,
  Search,
  Radio,
  Landmark,
  Smartphone,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AdminGuard } from '@/components/guards/AdminGuard';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { adminApi } from '@/lib/adminAPI';

interface JsonResult {
  loading: boolean;
  status: number | null;
  data: unknown;
  error: string | null;
}

const emptyResult: JsonResult = { loading: false, status: null, data: null, error: null };

function JsonBlock({ result }: { result: JsonResult }) {
  if (result.loading) {
    return <pre className="mt-3 rounded-lg bg-black/40 p-3 text-xs text-text-muted overflow-auto max-h-72">Loading…</pre>;
  }
  if (result.error) {
    return <pre className="mt-3 rounded-lg bg-red-950/30 border border-red-900/40 p-3 text-xs text-red-400 overflow-auto max-h-72">{result.error}</pre>;
  }
  if (result.data === null) {
    return <pre className="mt-3 rounded-lg bg-black/40 p-3 text-xs text-text-muted overflow-auto max-h-72">—</pre>;
  }
  return (
    <pre className="mt-3 rounded-lg bg-black/40 p-3 text-xs text-text overflow-auto max-h-72">
      {result.status && <span className="text-text-muted">{result.status} </span>}
      {JSON.stringify(result.data, null, 2)}
    </pre>
  );
}

type PayType = 'promptpay' | 'bank';

function TypeToggle({ value, onChange }: { value: PayType; onChange: (v: PayType) => void }) {
  return (
    <div className="flex rounded-lg border border-border overflow-hidden text-xs font-medium w-fit">
      <button
        type="button"
        onClick={() => onChange('promptpay')}
        className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors ${
          value === 'promptpay'
            ? 'bg-primary text-primary-foreground'
            : 'bg-transparent text-text-muted hover:text-text'
        }`}
      >
        <Smartphone className="h-3 w-3" />
        PromptPay
      </button>
      <button
        type="button"
        onClick={() => onChange('bank')}
        className={`flex items-center gap-1.5 px-3 py-1.5 transition-colors border-l border-border ${
          value === 'bank'
            ? 'bg-primary text-primary-foreground'
            : 'bg-transparent text-text-muted hover:text-text'
        }`}
      >
        <Landmark className="h-3 w-3" />
        Bank Account
      </button>
    </div>
  );
}

export default function Sandbox5xTest() {
  const [tokenResult, setTokenResult] = useState<JsonResult>(emptyResult);
  const [balCurrency, setBalCurrency] = useState('THB');
  const [balResult, setBalResult] = useState<JsonResult>(emptyResult);
  const [chType, setChType] = useState('WITHDRAWAL');
  const [chResult, setChResult] = useState<JsonResult>(emptyResult);
  const [banksResult, setBanksResult] = useState<JsonResult>(emptyResult);
  const [statusOrderId, setStatusOrderId] = useState('');
  const [statusResult, setStatusResult] = useState<JsonResult>(emptyResult);

  // Withdrawal form
  const [wdPayType, setWdPayType] = useState<PayType>('promptpay');
  const [wdChannel, setWdChannel] = useState('P2C');
  const [wdCurrency, setWdCurrency] = useState('THB');
  const [wdAmount, setWdAmount] = useState('100');
  const [wdTitle, setWdTitle] = useState('Test User');
  const [wdAccNum, setWdAccNum] = useState('0939025653');
  const [wdBankCode, setWdBankCode] = useState('BB-TH');
  const [wdBankName, setWdBankName] = useState('Bangkok Bank');
  const [wdOrderId, setWdOrderId] = useState('');
  const [wdResult, setWdResult] = useState<JsonResult>(emptyResult);

  const apiCall = useCallback(async (
    path: string,
    setter: (r: JsonResult) => void,
    opts?: { method?: string; body?: Record<string, unknown> },
  ) => {
    setter({ loading: true, status: null, data: null, error: null });
    try {
      const method = opts?.method ?? 'get';
      const res = method === 'post'
        ? await adminApi.post(path, opts?.body ?? {})
        : await adminApi.get(path);
      setter({ loading: false, status: res.status, data: res.data, error: null });
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axErr = err as { response?: { status?: number; data?: unknown } };
        setter({ loading: false, status: axErr.response?.status ?? 0, data: axErr.response?.data ?? null, error: null });
      } else {
        setter({ loading: false, status: null, data: null, error: String(err) });
      }
    }
  }, []);

  const handlePayTypeChange = (t: PayType) => {
    setWdPayType(t);
    if (t === 'promptpay') {
      setWdAccNum('0939025653');
      setWdBankCode('BB-TH');
      setWdBankName('Bangkok Bank');
    } else {
      setWdAccNum('');
      setWdBankCode('');
      setWdBankName('');
    }
  };

  const handleSubmitWithdrawal = () => {
    const body: Record<string, unknown> = {
      amount_thb: parseFloat(wdAmount) || 0,
      channel_override: wdChannel,
      currency_override: wdCurrency,
      receiver_account_title: wdTitle,
      receiver_account_number: wdAccNum,
      bank_code: wdBankCode,
      receiver_bank_name: wdBankName,
    };
    if (wdOrderId) body.merchant_order_id = wdOrderId;
    apiCall('/admin/sandbox5x/test-withdrawal', setWdResult, { method: 'post', body });
  };

  return (
    <AdminGuard>
      <AdminLayout
        title="Sandbox5X Test Console"
        subtitle="Direct Sandbox5X API calls — no app ledger. For testing only."
        headerRight={
          <Badge variant="outline" className="text-yellow-400 border-yellow-600">
            SANDBOX
          </Badge>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">

          {/* TOKEN */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Server className="h-4 w-4 text-primary" />
                1 — Generate Token
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-xs text-text-muted">Clears cached token and fetches a fresh access token.</p>
              <Button size="sm" onClick={() => apiCall('/admin/sandbox5x/token', setTokenResult, { method: 'post' })} disabled={tokenResult.loading}>
                {tokenResult.loading ? <RefreshCw className="mr-1 h-3 w-3 animate-spin" /> : <Server className="mr-1 h-3 w-3" />}
                Generate Token
              </Button>
              <JsonBlock result={tokenResult} />
            </CardContent>
          </Card>

          {/* BALANCE */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Wallet className="h-4 w-4 text-primary" />
                2 — Merchant Balance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-xs text-text-muted">Currency</label>
                  <Input value={balCurrency} onChange={(e) => setBalCurrency(e.target.value.toUpperCase())} placeholder="THB" className="h-8 text-sm" />
                </div>
                <Button size="sm" onClick={() => apiCall(`/admin/sandbox5x/balance?currency=${balCurrency}`, setBalResult)} disabled={balResult.loading}>
                  {balResult.loading ? <RefreshCw className="h-3 w-3 animate-spin" /> : 'Fetch'}
                </Button>
              </div>
              <JsonBlock result={balResult} />
            </CardContent>
          </Card>

          {/* CHANNELS */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Radio className="h-4 w-4 text-primary" />
                3 — Channel Discovery
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-xs text-text-muted">Type</label>
                  <Select value={chType} onValueChange={setChType}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="WITHDRAWAL">WITHDRAWAL</SelectItem>
                      <SelectItem value="DEPOSIT">DEPOSIT</SelectItem>
                      <SelectItem value="all">All</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button size="sm" onClick={() => apiCall(`/admin/sandbox5x/channels?type=${chType}`, setChResult)} disabled={chResult.loading}>
                  {chResult.loading ? <RefreshCw className="h-3 w-3 animate-spin" /> : 'Fetch'}
                </Button>
              </div>
              <JsonBlock result={chResult} />
            </CardContent>
          </Card>

          {/* BANK LIST */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Landmark className="h-4 w-4 text-primary" />
                4 — Bank List
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-3 text-xs text-text-muted">
                Available <code className="rounded bg-black/30 px-1">bank_code</code> values for your merchant (use P2C / INTENT channels).
              </p>
              <Button size="sm" onClick={() => apiCall('/admin/sandbox5x/banks', setBanksResult)} disabled={banksResult.loading}>
                {banksResult.loading ? <RefreshCw className="h-3 w-3 animate-spin" /> : 'Fetch Banks'}
              </Button>
              <JsonBlock result={banksResult} />
            </CardContent>
          </Card>

          {/* STATUS */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <Search className="h-4 w-4 text-primary" />
                5 — Transaction Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-xs text-text-muted">merchant_order_id</label>
                  <Input value={statusOrderId} onChange={(e) => setStatusOrderId(e.target.value)} placeholder="WDR-… or SBOX-…" className="h-8 text-sm" />
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!statusOrderId.trim()) return;
                    apiCall(`/admin/sandbox5x/status?merchant_order_id=${encodeURIComponent(statusOrderId.trim())}`, setStatusResult);
                  }}
                  disabled={statusResult.loading || !statusOrderId.trim()}
                >
                  {statusResult.loading ? <RefreshCw className="h-3 w-3 animate-spin" /> : 'Check'}
                </Button>
              </div>
              <JsonBlock result={statusResult} />
            </CardContent>
          </Card>

          {/* WITHDRAWAL TEST - full width */}
          <Card className="md:col-span-2">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <ArrowDownRight className="h-4 w-4 text-primary" />
                6 — Test Withdrawal (raw Sandbox5X — no ledger)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-4 text-xs text-yellow-400">
                Sends a raw payout to Sandbox5X. No user balance is debited. For API testing only.
              </p>

              {/* Pay type toggle */}
              <div className="mb-4 flex items-center gap-3">
                <span className="text-xs text-text-muted">Payout type:</span>
                <TypeToggle value={wdPayType} onChange={handlePayTypeChange} />
              </div>

              {/* Channel / currency / amount */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-text-muted">Channel</label>
                  <Input value={wdChannel} onChange={(e) => setWdChannel(e.target.value.toUpperCase())} className="h-8 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-text-muted">Currency</label>
                  <Input value={wdCurrency} onChange={(e) => setWdCurrency(e.target.value.toUpperCase())} className="h-8 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-text-muted">Amount (THB)</label>
                  <Input type="number" step="0.01" value={wdAmount} onChange={(e) => setWdAmount(e.target.value)} className="h-8 text-sm" />
                </div>
              </div>

              {/* receiver_account_title always shown */}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-text-muted">receiver_account_title (full name)</label>
                  <Input value={wdTitle} onChange={(e) => setWdTitle(e.target.value)} placeholder="Full name" className="h-8 text-sm" />
                </div>

                {wdPayType === 'promptpay' ? (
                  <div>
                    <label className="mb-1 block text-xs text-text-muted">
                      receiver_account_number
                      <span className="ml-1 text-primary">(PromptPay phone / national ID)</span>
                    </label>
                    <Input
                      value={wdAccNum}
                      onChange={(e) => setWdAccNum(e.target.value.replace(/\D/g, ''))}
                      placeholder="0812345678 (10 digits)"
                      maxLength={13}
                      className="h-8 text-sm"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="mb-1 block text-xs text-text-muted">
                      receiver_account_number
                      <span className="ml-1 text-primary">(bank account number)</span>
                    </label>
                    <Input value={wdAccNum} onChange={(e) => setWdAccNum(e.target.value)} placeholder="Bank account number" className="h-8 text-sm" />
                  </div>
                )}
              </div>

              {/* bank_code + receiver_bank_name — required by P2C for ALL payout types */}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-text-muted">
                    bank_code <span className="text-red-400">*required</span>
                    {wdPayType === 'promptpay' && (
                      <span className="ml-1 text-text-muted">(check Bank List for exact code)</span>
                    )}
                  </label>
                  <Input
                    value={wdBankCode}
                    onChange={(e) => setWdBankCode(e.target.value)}
                    placeholder={wdPayType === 'promptpay' ? 'e.g. PROMPTPAY — verify via Bank List' : 'e.g. SCB — check Bank List above'}
                    className="h-8 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-text-muted">
                    receiver_bank_name <span className="text-red-400">*required</span>
                  </label>
                  <Input
                    value={wdBankName}
                    onChange={(e) => setWdBankName(e.target.value)}
                    placeholder={wdPayType === 'promptpay' ? 'e.g. PromptPay' : 'e.g. Siam Commercial Bank'}
                    className="h-8 text-sm"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1 block text-xs text-text-muted">Order ID (auto if empty)</label>
                <Input value={wdOrderId} onChange={(e) => setWdOrderId(e.target.value)} placeholder="auto-generated" className="h-8 text-sm max-w-sm" />
              </div>

              <Button
                className="mt-4"
                size="sm"
                onClick={handleSubmitWithdrawal}
                disabled={wdResult.loading || !wdAccNum || !wdBankCode || !wdBankName}
              >
                {wdResult.loading
                  ? <RefreshCw className="mr-1 h-3 w-3 animate-spin" />
                  : wdPayType === 'promptpay'
                    ? <Smartphone className="mr-1 h-3 w-3" />
                    : <Landmark className="mr-1 h-3 w-3" />
                }
                {wdPayType === 'promptpay' ? 'Submit PromptPay Payout' : 'Submit Bank Transfer'}
              </Button>
              <JsonBlock result={wdResult} />
            </CardContent>
          </Card>

        </div>
      </AdminLayout>
    </AdminGuard>
  );
}
