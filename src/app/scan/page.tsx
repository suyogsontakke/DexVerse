import type { Metadata } from "next";
import { Scanner } from "@/components/scanner";

export const metadata: Metadata = { title: "Scan", description: "Take or upload a photo of one object and find out what it is and what to do next." };

export default function ScanPage() {
  return <Scanner />;
}
