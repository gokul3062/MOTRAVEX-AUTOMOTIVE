import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm, Input, Submit } from "@/components/form";
import { Wordmark } from "@/components/site/Logo";
import { currentStaff } from "@/lib/staff";
import { logIn } from "../actions";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default async function Login() {
  if (await currentStaff()) redirect("/admin");
  return (
    <main className="on-dark grid min-h-svh place-items-center bg-obsidian px-5 py-16"><div className="w-full max-w-sm">
      <Wordmark animate className="mb-12 h-5 w-auto" />
      <h1 className="heading mb-7 text-2xl">Staff sign in</h1>
      <ActionForm action={logIn}><Input name="username" label="Username" autoComplete="username" autoCapitalize="none" /><Input name="password" label="Password" type="password" autoComplete="current-password" /><Submit pendingText="Signing in…">Sign in</Submit></ActionForm>
    </div></main>
  );
}
