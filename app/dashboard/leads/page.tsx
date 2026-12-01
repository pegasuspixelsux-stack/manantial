import type { Metadata } from "next";
import { LeadsPipeline } from "@/components/admin/LeadsPipeline";

export const metadata: Metadata = { title: "Pedidos" };

export default function Page() {
  return <LeadsPipeline />;
}
