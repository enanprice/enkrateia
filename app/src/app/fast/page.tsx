import type { Metadata } from "next";
import { supportFor } from "@/lib/support";
import { guessRegion } from "@/server/identity";
import { FastFlow } from "@/components/FastFlow";

export const metadata: Metadata = { title: "Fast · enkrateia" };
export const dynamic = "force-dynamic";

export default async function FastPage() {
  return <FastFlow supportRegions={supportFor(await guessRegion())} />;
}
