import type { Metadata } from "next";
import { InventoryPage } from "@/components/admin/pages";

export const metadata: Metadata = { title: "Productos" };

export default function Page() {
  return <InventoryPage />;
}
