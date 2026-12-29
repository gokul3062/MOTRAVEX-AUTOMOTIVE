import { currentCustomer } from "@/lib/account";

/** The signed-in customer's contact details, so forms can fill them in. Empty when signed out. */
export async function GET() {
  const me = await currentCustomer();
  return Response.json(me ? { name: me.name, phone: me.phone.replace(/^\+91(\d{5})(\d{5})$/, "$1 $2"), email: me.email, whatsapp: me.whatsapp_opt_in } : {}, { headers: { "Cache-Control": "private, no-store" } });
}
