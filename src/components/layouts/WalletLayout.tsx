import { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BottomNavigation } from '@/components/shared/BottomNavigation';
import { useIsMobile } from '@/hooks/use-mobile';

type WalletLayoutProps = {
  title: string;
  children: ReactNode;
  /** Where the back button navigates (default: browser history back) */
  backTo?: string;
  /** Optional action(s) on the right side of the top bar (e.g. link button) */
  headerRight?: ReactNode;
  /** Short subtitle below the title row */
  description?: ReactNode;
};

/**
 * Single top bar (back + title), same pattern as Bank — no duplicate global Header.
 */
export function WalletLayout({ title, children, backTo, headerRight, description }: WalletLayoutProps) {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const goBack = () => {
    if (backTo) navigate(backTo);
    else navigate(-1);
  };

  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/80 backdrop-blur-lg pt-[env(safe-area-inset-top,0px)]">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={goBack}
                className="shrink-0"
                aria-label="Go back"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
            </div>
            {headerRight ? <div className="shrink-0">{headerRight}</div> : null}
          </div>
          {description ? (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">{description}</p>
          ) : null}
        </div>
      </header>
      {children}
      {isMobile && <BottomNavigation />}
    </div>
  );
}
