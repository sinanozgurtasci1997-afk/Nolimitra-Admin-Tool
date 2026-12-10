"use client";

import { useState } from "react";
import { Check, Copy, Send } from "lucide-react";
import { Modal } from "@/components/portal/detail";
import { cn } from "@/lib/utils";

// Bağlantı akışı. Faz 2'de her düğme ilgili sağlayıcının OAuth ekranını açar (Google, Meta) ya da
// WordPress / Shopify için eklenti / uygulama kurulumuna götürür. Şifre hiçbir zaman istenmez.

const PROVIDER: Record<string, { who: string; steps: string[] }> = {
  gsc: { who: "Google", steps: ["Google hesabınızla giriş yapın", "Search Console mülkünü seçin", "Nolimitra'ya okuma izni verin"] },
  ga4: { who: "Google", steps: ["Google hesabınızla giriş yapın", "GA4 mülkünü seçin", "Nolimitra'ya görüntüleme izni verin"] },
  google_ads: { who: "Google", steps: ["Google hesabınızla giriş yapın", "Reklam hesabını seçin", "Nolimitra yönetici hesabının bağlantı isteğini kabul edin"] },
  instagram: { who: "Meta", steps: ["Facebook hesabınızla giriş yapın", "Instagram profesyonel hesabını seçin", "İçerik ve istatistik izinlerini onaylayın"] },
  facebook: { who: "Meta", steps: ["Facebook hesabınızla giriş yapın", "Sayfanızı seçin", "Gönderi ve istatistik izinlerini onaylayın"] },
  meta_ads: { who: "Meta", steps: ["Facebook hesabınızla giriş yapın", "Reklam hesabını seçin", "Nolimitra'yı iş ortağı olarak ekleyin"] },
  wordpress: { who: "WordPress", steps: ["Nolimitra Connector eklentisini kurun", "Eklentide \"Bağlan\" düğmesine basın", "Siteniz otomatik eşleşir"] },
  shopify: { who: "Shopify", steps: ["Shopify'da Nolimitra uygulamasını kurun", "İzinleri onaylayın"] },
  custom: { who: "Yazılımcınız", steps: ["Değişiklikler CSV / iş emri olarak iletilir"] },
};

export function ConnectButton({ provider, label, initial, admin = false }: { provider: string; label: string; initial: "connected" | "expiring" | "error" | "off"; admin?: boolean }) {
  const [state, setState] = useState(initial);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const p = PROVIDER[provider] ?? { who: "Sağlayıcı", steps: ["Bağlanın"] };
  const action = state === "connected" ? "Yönet" : state === "off" ? "Bağla" : "Yeniden bağla";
  const done = step >= p.steps.length;
  return (
    <>
      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
        {admin && state !== "connected" ? (
          <button
            type="button"
            onClick={() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            title="Müşteriye kendi panelinden bağlaması için e-posta gönderilir"
          >
            {copied ? <Check className="size-3.5 text-good" /> : <Send className="size-3.5" />}
            {copied ? "İstek gönderildi (örnek)" : "Müşteriden iste"}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => {
            setStep(0);
            setOpen(true);
          }}
          className={cn("h-8 rounded-lg px-3 text-sm font-medium", state === "connected" ? "border hover:bg-muted" : "bg-primary text-primary-foreground hover:bg-primary/90")}
        >
          {action}
        </button>
      </div>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="drawer"
        title={`${label} bağlantısı`}
        subtitle={`${p.who} üzerinden, şifre paylaşmadan.`}
        footer={
          done ? (
            <button type="button" onClick={() => setOpen(false)} className="h-9 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground">
              Tamam
            </button>
          ) : (
            <>
              {state === "connected" ? (
                <button type="button" onClick={() => { setState("off"); setOpen(false); }} className="mr-auto h-9 rounded-xl border border-bad/40 px-3 text-sm font-medium text-bad hover:bg-bad/5">
                  Bağlantıyı kaldır
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  const next = step + 1;
                  setStep(next);
                  if (next >= p.steps.length) setState("connected");
                }}
                className="h-9 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
              >
                {step === 0 ? `${p.who} ile devam et` : "Sonraki adım"}
              </button>
            </>
          )
        }
      >
        <div className="grid gap-5 p-6">
          <ol className="grid gap-3">
            {p.steps.map((s, i) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold", i < step ? "bg-good text-white" : i === step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  {i < step ? <Check className="size-4" /> : i + 1}
                </span>
                <span className={i <= step ? "font-medium" : "text-muted-foreground"}>{s}</span>
              </li>
            ))}
          </ol>
          {done ? <p className="rounded-xl bg-good/10 p-4 text-sm font-medium text-good">Bağlandı. İlk veriler bu gece eşitlenir. (Örnek akış: gerçek bağlantı Faz 2&apos;de.)</p> : null}
          {admin ? (
            <div className="rounded-xl border p-4 text-sm">
              <p className="font-medium">Müşteri kendisi de bağlayabilir</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Aynı akış müşteri portalında Bağlantılar sayfasında var. İsterseniz bağlantı linkini kopyalayıp gönderin.</p>
              <button type="button" onClick={() => setCopied(true)} className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium hover:bg-muted">
                <Copy className="size-3.5" /> {copied ? "Kopyalandı" : "Bağlantı linkini kopyala"}
              </button>
            </div>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
