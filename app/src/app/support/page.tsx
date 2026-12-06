import type { Metadata } from "next";
import { SUPPORT } from "@/lib/support";
import { Support } from "@/components/Support";

export const metadata: Metadata = { title: "Support · enkrateia" };

/** Always reachable, whether or not the check triggered. */
export default function SupportPage() {
  return <Support regions={SUPPORT} />;
}
