import { useEffect, useState, useCallback } from 'react';
import { TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { api } from '@/lib/api';

const cardShell =
  'rounded-2xl border border-border bg-surface p-6 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_40px_-12px_rgba(0,0,0,0.65)]';

interface SpotData {
  customer_thb_per_usd: number;
  mid_market_thb_per_usd: number;
  spread_thb: number;
}

interface HistoryPoint {
  date: string;
  customer_thb_per_usd: number;
}

/** Chart history window (matches API query). */
const HISTORY_DAYS = 7;

const CustomTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-medium text-text-muted">{label}</p>
      <p className="text-base font-semibold text-text">
        ฿{Number(payload[0].value).toFixed(2)}
      </p>
    </div>
  );
};

export const RatesCard = () => {
  const [spot, setSpot] = useState<SpotData | null>(null);
  const [series, setSeries] = useState<HistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [spotRes, histRes] = await Promise.all([
        api.get('/fx/usd-thb'),
        api.get(`/fx/usd-thb/history?days=${HISTORY_DAYS}`),
      ]);
      setSpot(spotRes.data);
      setSeries(histRes.data?.series ?? []);
    } catch {
      setError('Unable to load exchange rate.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const chartData = series.map((p) => ({
    date: p.date.slice(5), // "MM-DD"
    rate: p.customer_thb_per_usd,
  }));

  const first = chartData[0]?.rate ?? null;
  const current = spot?.customer_thb_per_usd ?? null;
  const weekChange =
    first && current && first > 0
      ? (((current - first) / first) * 100).toFixed(2)
      : null;
  const isPositive = weekChange !== null ? parseFloat(weekChange) >= 0 : true;

  const minRate = chartData.length
    ? Math.min(...chartData.map((d) => d.rate))
    : 0;
  const maxRate = chartData.length
    ? Math.max(...chartData.map((d) => d.rate))
    : 0;
  const yPadding = (maxRate - minRate) * 0.2 || 0.5;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className={cardShell}
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-text">Exchange Rates</h3>
        <button
          onClick={fetchData}
          disabled={loading}
          className="text-text-muted transition-colors hover:text-text"
          aria-label="Refresh"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />
        </button>
      </div>

      {/* Error */}
      {error && (
        <p className="mb-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Rate row */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3, delay: 0.2 }}
        className="flex items-center justify-between rounded-xl border border-border/50 bg-bg p-4 transition-colors hover:bg-surface-hover"
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-full ${
              isPositive ? 'bg-green-500/15' : 'bg-red-500/15'
            }`}
          >
            {isPositive ? (
              <TrendingUp className="h-5 w-5 text-green-500 dark:text-green-400" />
            ) : (
              <TrendingDown className="h-5 w-5 text-red-500 dark:text-red-400" />
            )}
          </div>
          <div>
            <div className="font-medium text-text">THB/USD</div>
            <div className="text-sm text-text-muted">US Dollar / Thai Baht</div>
          </div>
        </div>

        <div className="text-right">
          {loading ? (
            <div className="h-6 w-20 animate-pulse rounded-md bg-border" />
          ) : (
            <>
              <div className="text-lg font-semibold text-text">
                {current !== null ? `฿${current.toFixed(2)}` : '—'}
              </div>
              {weekChange !== null && (
                <div
                  className={`text-sm font-medium ${
                    isPositive ? 'text-green-400' : 'text-red-400'
                  }`}
                >
                  {isPositive ? '+' : ''}
                  {weekChange}%{' '}
                  <span className="text-text-muted">vs 7d</span>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>

      {/* Line chart — last 7 days */}
      <div className="mt-4 h-44">
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin text-text-muted" />
          </div>
        ) : chartData.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="rateGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={isPositive ? '#22c55e' : '#ef4444'}
                    stopOpacity={0.25}
                  />
                  <stop
                    offset="95%"
                    stopColor={isPositive ? '#22c55e' : '#ef4444'}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.06)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: 'var(--color-text-muted, #6b7280)' }}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={[minRate - yPadding, maxRate + yPadding]}
                tick={{ fontSize: 10, fill: 'var(--color-text-muted, #6b7280)' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `฿${v.toFixed(1)}`}
                width={46}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="rate"
                stroke={isPositive ? '#22c55e' : '#ef4444'}
                strokeWidth={2}
                fill="url(#rateGrad)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          !error && (
            <p className="flex h-full items-center justify-center text-sm text-text-muted">
              Not enough data for chart.
            </p>
          )
        )}
      </div>
    </motion.div>
  );
};
