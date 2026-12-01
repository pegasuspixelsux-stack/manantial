import type { Metadata } from "next";
import { DriversPage } from "@/components/admin/DriversPage";

export const metadata: Metadata = { title: "Repartidores" };

export default function Page() {
  return <DriversPage />;
}
