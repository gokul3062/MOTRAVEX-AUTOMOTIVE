"use client";
/* Based on shadcn/ui's Dialog (Radix), stripped back to MOTRAVEX's own look. */
import { Dialog as D } from "radix-ui";
import { cn } from "@/lib/cn";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = D.Title;

export function DialogContent({ className, title, children, ...rest }: React.ComponentProps<typeof D.Content> & { title: string }) {
  return (
    <D.Portal>
      <D.Overlay className="fixed inset-0 z-50 bg-black/70 transition-opacity duration-300 starting:opacity-0" />
      <D.Content aria-describedby={undefined} className={cn("fixed inset-0 z-50 overflow-y-auto transition duration-300 ease-glide starting:opacity-0", className)} {...rest}>
        <D.Title className="sr-only">{title}</D.Title>
        {children}
      </D.Content>
    </D.Portal>
  );
}
