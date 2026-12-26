"use client";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";

/** Draws each page over the last. Changing filters keeps the same path, so it doesn't trigger this. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <ViewTransition key={usePathname()} enter="page" exit="page" default="none"><div>{children}</div></ViewTransition>;
}
