import type { Metadata } from "next";
import { ServiceForm } from "@/components/admin/ServiceForm";
import { Title } from "@/components/admin/ui";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Add a service" };
export default async function NewService() {
  await requireStaff();
  return <><Title back={["/admin/services", "Services"]}>Add a service</Title><ServiceForm /></>;
}
