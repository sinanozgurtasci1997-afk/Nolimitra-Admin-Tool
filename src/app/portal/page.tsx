import { redirect } from "next/navigation";
import { BRANDS } from "@/lib/portal/sample";

export default function PortalIndex() {
  redirect(`/portal/${BRANDS[0].slug}`);
}
