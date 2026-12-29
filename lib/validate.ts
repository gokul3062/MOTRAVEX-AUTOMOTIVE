/** Collects field errors while reading a submitted form. */
export class FormReader {
  errors: Record<string, string> = {};
  private form: FormData;
  constructor(form: FormData) { this.form = form; }

  raw(name: string) {
    const v = this.form.get(name);
    return typeof v === "string" ? v.trim() : "";
  }
  text(name: string, message: string, max = 120) {
    const v = this.raw(name);
    if (!v) this.errors[name] = message;
    else if (v.length > max) this.errors[name] = `Keep this under ${max} characters.`;
    return v;
  }
  optional(name: string, max = 120) {
    const v = this.raw(name);
    if (v.length > max) this.errors[name] = `Keep this under ${max} characters.`;
    return v;
  }
  oneOf<T extends string>(name: string, options: readonly T[], message: string): T {
    const v = this.raw(name) as T;
    if (!options.includes(v)) this.errors[name] = message;
    return v;
  }
  int(name: string, min: number, max: number, message: string) {
    const v = this.raw(name).replace(/[,\s₹]/g, "");
    const n = Number(v);
    if (!/^\d+$/.test(v) || n < min || n > max) this.errors[name] = message;
    return n;
  }
  /** Like `int`, but blank is allowed and means "not recorded". */
  optionalInt(name: string, min: number, max: number, message: string) {
    return this.raw(name) ? this.int(name, min, max, message) : null;
  }
  date(name: string, message: string) {
    const v = this.raw(name);
    const real = /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
    if (!real) this.errors[name] = message;
    return v;
  }
  checked(name: string) { return this.form.get(name) === "on"; }
  /** A shared location, or undefined when none was given or it doesn't make sense. */
  pin(lat = "lat", lng = "lng") {
    const [a, b] = [this.raw(lat), this.raw(lng)].map((v) => (/^-?\d{1,3}(\.\d{1,8})?$/.test(v) ? Number(v) : NaN));
    return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: Math.round(a * 1e5) / 1e5, lng: Math.round(b * 1e5) / 1e5 } : undefined;
  }
  phone(name = "phone") {
    const p = normalizePhone(this.raw(name));
    if (!p) this.errors[name] = "Enter a 10-digit mobile number, or an international number starting with +.";
    return p ?? "";
  }
  email(name = "email") {
    const v = this.raw(name);
    if (v && (v.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))) this.errors[name] = "Check this email address.";
    return v;
  }
  get ok() { return Object.keys(this.errors).length === 0; }
}

/** One stored form per number, so "098765 43210" and "+91 98765 43210" match. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local = digits.replace(/^(?:91|0)(?=\d{10}$)/, "");
  if (/^[6-9]\d{9}$/.test(local)) return `+91${local}`;
  if (input.trim().startsWith("+") && !digits.startsWith("91") && /^\d{8,15}$/.test(digits)) return `+${digits}`;
  return null;
}
