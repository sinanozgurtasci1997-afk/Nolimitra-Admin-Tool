import { Pill, type Tone } from "@/components/portal/ui";
import type { ConnectionState } from "@/lib/portal/sample";

export const CONNECTION: Record<ConnectionState, { tone: Tone; label: string; action: string }> = {
  connected: { tone: "good", label: "Bağlı", action: "Ayrıntı" },
  expiring: { tone: "warn", label: "Süresi dolmak üzere", action: "Yenile" },
  error: { tone: "bad", label: "Hata", action: "Yeniden bağlan" },
  off: { tone: "muted", label: "Bağlı değil", action: "Bağla" },
};

export function ConnectionPill({ state }: { state: ConnectionState }) {
  return <Pill tone={CONNECTION[state].tone}>{CONNECTION[state].label}</Pill>;
}
