import type { Metadata } from "next";
import { Title } from "@/components/admin/ui";
import { VehicleForm } from "@/components/admin/VehicleForm";
import { requireStaff } from "@/lib/staff";

export const metadata: Metadata = { title: "Add a car" };
export default async function NewVehicle() {
  await requireStaff();
  return <><Title back={["/admin/vehicles", "Cars"]}>Add a car</Title><VehicleForm /></>;
}
