import { headers } from "next/headers";
import { connection } from "next/server";
import { getIdentity } from "../../cursor/identity";

export async function TopBar() {
  await connection();
  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return (
      <header className="flex h-14 items-center border-b px-4 text-sm text-muted-foreground md:px-8">
        Oturum yok
      </header>
    );
  }
  const name = identity.kind === "key" ? `Anahtar · ${identity.name || "adsız"}` : identity.name || "Ekip";
  const note =
    identity.stage === "preview"
      ? "Önizleme kum havuzu. Değişiklikler canlı masaya yazılmaz."
      : identity.simulated
        ? "Yerel örnek oturum. Bu kişi gerçek giriş değil."
        : identity.email;
  return (
    <header className="flex h-14 items-center justify-between gap-4 border-b px-4 md:px-8">
      <p className="truncate text-sm text-muted-foreground">Firma, sözleşme, görev ve ay.</p>
      <div className="min-w-0 text-right">
        <p className="truncate text-sm font-medium">{name}</p>
        <p className="truncate text-xs text-muted-foreground">{note}</p>
      </div>
    </header>
  );
}
