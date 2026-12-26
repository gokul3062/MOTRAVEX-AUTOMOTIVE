import { noticeIsGenuine, received } from "@/lib/mail";
import { fileReceived } from "@/lib/messages";

/** Resend calls this when a customer replies. An error answer makes it try again later. */
export async function POST(req: Request) {
  const body = await req.text();
  if (!noticeIsGenuine(req.headers, body)) return new Response("Not signed", { status: 401 });
  const notice = JSON.parse(body);
  if (notice.type === "email.received") await fileReceived(await received(String(notice.data.email_id)));
  return new Response(null, { status: 204 });
}
