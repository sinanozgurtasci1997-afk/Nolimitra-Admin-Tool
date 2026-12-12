import { Clock, Mail, Phone } from "lucide-react";
import { SupportDesk } from "@/components/portal/support";
import { Card, PageHead } from "@/components/portal/ui";
import { loadBrand, type BrandParams } from "@/lib/portal/route";
import { REPRESENTATIVE, supportTickets } from "@/lib/portal/sample";

export const instant = false;

export default async function Support({ params }: { params: BrandParams }) {
  await loadBrand(params);
  const rep = REPRESENTATIVE;
  return (
    <div className="grid gap-6">
      <PageHead title="Destek" lead="Sorunuzu ya da isteğinizi yazın, temsilciniz yanıtlasın." />
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <SupportDesk initial={supportTickets()} />
        <Card title="Temsilciniz" className="h-fit">
          <div className="flex items-center gap-3">
            <span className="grid size-12 place-items-center rounded-full bg-primary/10 font-semibold text-primary">
              {rep.name.split(" ").map((p) => p[0]).join("")}
            </span>
            <div>
              <p className="font-semibold">{rep.name}</p>
              <p className="text-sm text-muted-foreground">{rep.title}</p>
            </div>
          </div>
          <ul className="mt-4 grid gap-2 text-sm">
            <li>
              <a href={`mailto:${rep.email}`} className="inline-flex items-center gap-2 hover:underline">
                <Mail className="size-4 text-muted-foreground" aria-hidden="true" /> {rep.email}
              </a>
            </li>
            <li className="inline-flex items-center gap-2">
              <Phone className="size-4 text-muted-foreground" aria-hidden="true" /> {rep.phone}
            </li>
            <li className="inline-flex items-center gap-2 text-muted-foreground">
              <Clock className="size-4" aria-hidden="true" /> {rep.hours}
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
