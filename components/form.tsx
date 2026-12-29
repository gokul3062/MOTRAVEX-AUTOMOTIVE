"use client";
import { createContext, Fragment, type ReactNode, startTransition, useActionState, useContext, useEffect, useId, useRef, useState } from "react";
import { Select as Picker } from "@/components/ui/select";
import { cn } from "@/lib/cn";

export type FormState = { errors?: Record<string, string>; message?: string; saved?: string };
export type FormAction = (prev: FormState, form: FormData) => Promise<FormState>;

const Ctx = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });
export const useFormState = () => useContext(Ctx);

/** Runs a server action, keeps what was typed when something needs fixing, and takes the person to the first problem. */
export function ActionForm({ action, children, className, resetOnSave }: { action: FormAction; children: ReactNode; className?: string; resetOnSave?: boolean }) {
  const [state, dispatch, pending] = useActionState(action, {});
  const form = useRef<HTMLFormElement>(null);
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    if (state.errors) form.current?.querySelector<HTMLElement>("[aria-invalid=true]:not([type=hidden])")?.focus();
    else if (state.saved && resetOnSave) setFresh((n) => n + 1);
  }, [state, resetOnSave]);
  return (
    <form
      ref={form} action={dispatch} noValidate className={cn("grid gap-5", className)}
      onSubmit={(e) => {
        // Submitting this way stops React clearing the fields after an error.
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => dispatch(data));
      }}
    >
      <Ctx value={{ state, pending }}><Fragment key={fresh}>{children}</Fragment></Ctx>
      <div role="status" className="empty:hidden">{!pending && state.saved && <p className="border-l-2 border-accent py-1 pl-4 font-medium">{state.saved}</p>}</div>
      <div role="alert" className="empty:hidden">
        {!pending && (state.message || state.errors) && <p className="border-l-2 border-danger py-1 pl-4 font-medium text-danger">{state.message ?? "Some details need fixing. They're marked above."}</p>}
      </div>
    </form>
  );
}

/** `link` makes it look like a text link, for a quieter second action. */
export function Submit({ children, className, confirm, link, pendingText = "Sending…", ...rest }: { confirm?: string; link?: boolean; pendingText?: string } & React.ComponentProps<"button">) {
  const { pending } = useFormState();
  return (
    <button {...rest} className={cn(link ? "link disabled:opacity-55" : "button", className)} disabled={pending} onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>
      {pending ? pendingText : children}
    </button>
  );
}

type Common = { name: string; label: string; hint?: string; optional?: boolean; wide?: boolean };

export function Problem({ name, id }: { name: string; id?: string }) {
  const error = useFormState().state.errors?.[name];
  return error ? <p className="mt-1.5 text-[0.9375rem] font-medium text-danger" id={id}>{error}</p> : null;
}

function useField({ name, label, hint, optional, wide }: Common) {
  const id = useId();
  const error = useFormState().state.errors?.[name];
  const props = { id, name, required: !optional, "aria-invalid": !!error || undefined, "aria-describedby": [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined };
  const wrap = (control: ReactNode) => (
    <div className={cn("field min-w-0", wide && "sm:col-span-full")}>
      <label htmlFor={id}>{label}{optional && <span className="font-normal opacity-70"> (optional)</span>}</label>
      {control}
      {hint && <p className="mt-1.5 text-[0.9375rem] text-muted" id={`${id}-h`}>{hint}</p>}
      <Problem name={name} id={`${id}-e`} />
    </div>
  );
  return { props, wrap };
}

export function Input({ label, hint, optional, wide, ...rest }: Common & React.ComponentProps<"input">) {
  const { props, wrap } = useField({ name: rest.name, label, hint, optional, wide });
  return wrap(<input className="input" {...rest} {...props} />);
}
export function Textarea({ label, hint, optional, wide, ...rest }: Common & React.ComponentProps<"textarea">) {
  const { props, wrap } = useField({ name: rest.name, label, hint, optional, wide });
  return wrap(<textarea rows={4} className="input" {...rest} {...props} />);
}
export function Select({ label, hint, optional, wide, ...rest }: Common & Omit<React.ComponentProps<typeof Picker>, "name" | "id">) {
  const { props: { required: _, ...props }, wrap } = useField({ name: rest.name, label, hint, optional, wide });
  return wrap(<Picker {...rest} {...props} />);
}
export function Check({ name, label, defaultChecked }: { name: string; label: ReactNode; defaultChecked?: boolean }) {
  return (
    <label className="flex items-start gap-3.5">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="check" />
      <span>{label}</span>
    </label>
  );
}

/** Fills in what a signed-in customer has on file, leaving anything already typed alone. */
function useOwnDetails() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch("/api/me", { signal: stop.signal }).then((r) => r.json()).then((me: Record<string, string | boolean>) => {
      for (const [name, value] of Object.entries(me)) {
        const field = box.current?.querySelector<HTMLInputElement>(`[name="${name}"]`);
        if (!field || !value) continue;
        if (field.type === "checkbox") field.checked ||= value === true;
        else if (!field.value && typeof value === "string") field.value = value;
      }
    }).catch(() => { /* Signed out or offline: the fields stay empty. */ });
    return () => stop.abort();
  }, []);
  return box;
}

export function ContactFields() {
  const box = useOwnDetails();
  return (
    <div ref={box} className="grid gap-5 sm:grid-cols-2">
      <Input name="name" label="Your name" autoComplete="name" wide />
      <Input name="phone" label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" hint="We'll use this to reply, and you'll need it to check progress." />
      <Input name="email" label="Email" type="email" autoComplete="email" optional />
      <div className="sm:col-span-2"><Check name="whatsapp" label="Send me updates and service reminders on WhatsApp" /></div>
      {/* Hidden from people; automated spam fills it in. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[999rem]" />
    </div>
  );
}
