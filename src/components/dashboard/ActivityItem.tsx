import { ArrowUpRight, ArrowDownLeft, RefreshCw, Clock, CheckCircle, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface ActivityItemProps {
  activity: {
    id: string;
    type: 'send' | 'receive' | 'swap';
    token?: string;
    fromToken?: string;
    toToken?: string;
    amount?: number;
    fromAmount?: number;
    toAmount?: number;
    from?: string;
    to?: string;
    timestamp: string;
    status: 'pending' | 'completed' | 'failed';
  };
}

export const ActivityItem = ({ activity }: ActivityItemProps) => {
  const getIcon = () => {
    switch (activity.type) {
      case 'send':
        return <ArrowUpRight className="w-4 h-4 text-brand" />;
      case 'receive':
        return <ArrowDownLeft className="w-4 h-4 text-accent" />;
      case 'swap':
        return <RefreshCw className="w-4 h-4 text-accent" />;
    }
  };
  
  const getStatusIcon = () => {
    switch (activity.status) {
      case 'pending':
        return <Clock className="w-3 h-3 text-warning" />;
      case 'completed':
        return <CheckCircle className="w-3 h-3 text-accent" />;
      case 'failed':
        return <XCircle className="w-3 h-3 text-error" />;
    }
  };
  
  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    
    if (hours < 1) {
      const minutes = Math.floor(diff / (1000 * 60));
      return `${minutes}m ago`;
    } else if (hours < 24) {
      return `${hours}h ago`;
    } else {
      const days = Math.floor(hours / 24);
      return `${days}d ago`;
    }
  };
  
  const getDescription = () => {
    switch (activity.type) {
      case 'send':
        return `Sent ${activity.amount} ${activity.token} to ${activity.to}`;
      case 'receive':
        return `Received ${activity.amount} ${activity.token} from ${activity.from}`;
      case 'swap':
        return `Swapped ${activity.fromAmount} ${activity.fromToken} for ${activity.toAmount} ${activity.toToken}`;
    }
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center justify-between p-3 hover:bg-surface/50 rounded-lg transition-colors"
    >
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-surface rounded-full flex items-center justify-center">
          {getIcon()}
        </div>
        
        <div className="flex-1">
          <p className="text-sm font-medium">{getDescription()}</p>
          <div className="flex items-center gap-2 mt-1">
            {getStatusIcon()}
            <span className="text-xs text-text-muted">{formatTime(activity.timestamp)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};