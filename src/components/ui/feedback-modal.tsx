import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlertCircle, CheckCircle2 } from "lucide-react";

export type FeedbackModalVariant = "success" | "error";

export interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: FeedbackModalVariant;
  title: string;
  description?: string;
  /** Primary button label (default: Continue) */
  actionLabel?: string;
  /** Called when the user clicks the primary button; runs before close */
  onAction?: () => void;
}

export function FeedbackModal({
  open,
  onOpenChange,
  variant,
  title,
  description,
  actionLabel = "Continue",
  onAction,
}: FeedbackModalProps) {
  const isSuccess = variant === "success";

  const handleAction = () => {
    onAction?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-w-md rounded-2xl border p-0 shadow-xl sm:rounded-2xl",
          "bg-surface border-border text-text",
          "[&>button]:hidden",
          isSuccess ? "border-emerald-500/30" : "border-red-500/35"
        )}
      >
        <div className="p-6 sm:p-8">
          <DialogHeader className="space-y-4 text-left">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-full",
                isSuccess
                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                  : "bg-red-500/15 text-red-600 dark:text-red-400"
              )}
            >
              {isSuccess ? (
                <CheckCircle2 className="h-6 w-6" strokeWidth={2} aria-hidden />
              ) : (
                <AlertCircle className="h-6 w-6" strokeWidth={2} aria-hidden />
              )}
            </div>
            <div className="space-y-2">
              <DialogTitle className="text-xl font-semibold tracking-tight text-text">
                {title}
              </DialogTitle>
              {description ? (
                <DialogDescription className="text-base leading-relaxed text-text-muted">
                  {description}
                </DialogDescription>
              ) : null}
            </div>
          </DialogHeader>
        </div>
        <DialogFooter className="border-t border-border bg-bg/60 px-6 py-4 sm:px-8 sm:py-5">
          <Button
            type="button"
            className={cn(
              "w-full rounded-xl font-semibold sm:w-auto sm:min-w-[140px]",
              isSuccess
                ? "bg-brand text-white hover:bg-brand-hover"
                : "bg-red-600 text-white hover:bg-red-700"
            )}
            onClick={handleAction}
          >
            {actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
