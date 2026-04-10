import { useTheme } from "@/contexts/ThemeContext";
import { Toaster as Sonner, toast } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedDark } = useTheme();

  return (
    <Sonner
      theme={resolvedDark ? "dark" : "light"}
      className="toaster group"
      toastOptions={{
        duration: 4500,
        classNames: {
          toast:
            "group toast group-[.toaster]:border-border group-[.toaster]:bg-surface group-[.toaster]:text-text group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-text-muted",
          actionButton: "group-[.toast]:bg-brand group-[.toast]:text-white",
          cancelButton: "group-[.toast]:bg-surface-hover group-[.toast]:text-text-muted",
          error:
            "group-[.toaster]:!border-red-800 group-[.toaster]:!bg-red-600 group-[.toaster]:!text-white dark:group-[.toaster]:!border-red-900 dark:group-[.toaster]:!bg-red-700 group-[.toaster]:!shadow-xl",
        },
      }}
      {...props}
    />
  );
};

export { Toaster, toast };
