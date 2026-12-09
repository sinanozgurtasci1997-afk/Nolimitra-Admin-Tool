# Atölye — Claude handoff

Bu dosyayı Claude’a (Claude Code veya Claude’lu Cursor chat) ilk mesaj olarak ver. Amaç: bu projeyi Cursor Project dışında uçtan uca devam ettirmek.

---

## Senin yapman gerekenler (Sinan)

1. Origin reposunu Claude’un göreceği yere aç: `sinan-ozgur-ta/tmp-5f962d84ba351e3a` (`main`).
2. Bu dosyanın tamamını Claude’a yapıştır veya repoya koyup “bu handoff’a göre çalış” de.
3. Çalıştır: `npm install` → `npm run dev` → `http://127.0.0.1:3847`
4. Kalıcı DB istiyorsan Postgres açıp `DATABASE_URL` ver. Yoksa bellek içi PGlite kullanılır; süreç kapanınca veri gider.
5. Bu Cursor Project sohbeti, tracker ve Library otomatik Claude’a geçmez. Sadece repo + bu not gider.
6. Bağlayıcı API anahtarlarını Claude’dan isteme / sohbete yapıştırma. Örnek veri yeterli.

---

## Claude’un yapması gerekenler

- Repoyu oku, `npm install`, `npm run dev` ile ayağa kaldır.
- Next.js sürümü bu repo içindeki `node_modules/next/dist/docs/` ile doğrula; eski Next bilgisine güvenme. `AGENTS.md` bunu zorunlu kılar.
- Workspace / pano / yetki havuzu tamamlandı sayılır. Yeni iş istemeden orayı yeniden yazma.
- Finans (`/aylik`) ve bağlayıcılar (`/baglantilar`) ekranlarına dokunma; anahtar istememe.
- UI temiz kalsın; Trello benzeri panoda kart taşması, yatay overflow, yetki menüsü bozulmasın.
- Değişiklikleri commit et; publish / domain / secret bağlama kullanıcı istemeden yapma.

---

## Ürün nedir

**Atölye** — ajans masası. Firmalar, markalar, sözleşmeler, panolar (Trello benzeri), takvim, haftalık plan, ekip, aylık defter, bağlantılar (örnek veri).

Türkçe UI. Marka: Atölye / ajans masası. Yan menü: Özet, Projeler, Takvim, Plan, Firmalar, Sözleşmeler, Aylık, Ekip, Bağlantılar.

---

## Repo ve stack

| | |
|---|---|
| Repo | Origin `sinan-ozgur-ta/tmp-5f962d84ba351e3a` |
| Branch | `main` (son bilinen: `b0f318a` — workspace + üye havuzu) |
| App | Next.js **16.4.6**, React 19, TypeScript, Tailwind 4, shadcn/ui |
| DB | Postgres (`pg`) veya yerelde **PGlite** |
| Port | `3847` (`next dev -p 3847 -H 0.0.0.0`) |
| Test | `npm test` — `tests/*.test.ts` |
| Migrate (build) | `next build && node scripts/migrate.mjs` |

### Önemli klasörler

- `src/app/` — rotalar
- `src/components/` — UI (özellikle `project-board.tsx`, `workspace-pool.tsx`, `nav.tsx`)
- `src/lib/` — `db.ts`, `queries.ts`, `access.ts`, `gate.ts`, `board-access.ts`, `seed.ts`
- `migrations/` — `001_init.sql` … `011_workspaces.sql`
- `cursor/identity.ts` — yayın kimliği; `cursor/identity.dev.ts` — yerel
- `AGENTS.md` — Next agent kuralları (silme; `next` yeniden yazar)

---

## Veritabanı

- Şema: `migrations/*.sql` sırayla.
- Yerel: `DATABASE_URL` yoksa `src/lib/db.ts` PGlite açar, migration’ları uygular. Bellek içi; restart = sıfır.
- `sql()` çağrıları `withDesk` / `runInStage` içinde olmalı; production’da stage yoksa hata atar.
- Seed: `src/lib/seed.ts` — örnek stüdyo (Nora, ajans panosu vb.). Özetten silinebilir.
- Workspace migration (`011`):
  - `workspaces`, `workspace_members` (roller: `admin` | `member` | `guest`), `workspace_invites` (e-posta kaydı; posta yok)
  - `projects.workspace_id`, `projects.visibility` = `private` | `workspace`

### Pano yetkisi (özet)

- Workspace rolleri: admin, member, guest
- Pano üyeleri: admin, edit, read (`project_members`)
- Mantık: `src/lib/board-access.ts` — workspace admin → pano admin; workspace görünür + member → en az read; private panoda üyelik gerekir
- E-posta davet: kayıt tutulur, SMTP / mail gönderimi yok (bilinçli)

---

## Kimlik ve erişim

- `src/lib/gate.ts` → `withDesk(fn)` — viewer
- `src/lib/access.ts` → `resolveActor` — kişiye bağlar
- Para / kasa: lead veya finance (`canSeeMoney`)
- Yayın: Cursor hesabı ile giriş (private/team app). Yerel: `identity.dev.ts`

---

## Rotalar (özet)

| Yol | Ne |
|---|---|
| `/` | Özet |
| `/projeler` | Çalışma alanları + panolar listesi |
| `/projeler/[id]` | Pano (board) |
| `/calisma/[id]` | Çalışma alanı detayı + üye havuzu |
| `/takvim` | Takvim (kart terminleri, fatura, plan) |
| `/plan` | Haftalık plan |
| `/firmalar`, `/sozlesmeler` | Firma / sözleşme |
| `/aylik` | Aylık defter — **dokunma** |
| `/ekip` | Ekip |
| `/baglantilar` | Bağlantılar — **dokunma** (örnek veri) |
| `/gorevler` | `/projeler`’e yönlendirir |

---

## Workspace / pano — bitmiş kabul edilen davranış

- Panolar bir workspace altında
- Yeni workspace: ad, açıklama, firma/marka, ilk üyeler
- Yeni pano: workspace seç, visibility private|workspace, üyeler havuzdan
- Üye havuzu UI: `/calisma/[id]` + title menüleri
- Kart: etiket, atama, start/end tarih, checklist, yorum, bold/renk/madde işaretleri, bağlı panolar
- Takvim: günün kartları / atama
- E-posta invite kaydı var; mail gitmiyor

Son push notu: masaüstü + telefonda alan açma, özel pano, havuz/yetki menüsü, yatay taşma yok diye doğrulandı.

---

## Bilinçli kısıtlar (kullanıcı kararları)

- Connector secret’ları **isteme / bağlama**:  
  `ANTHROPIC_API_KEY`, `GA4_ACCESS_TOKEN`, `META_ACCESS_TOKEN`, `SHOPIFY_ORGANIZATION_ID`, `SHOPIFY_PARTNER_TOKEN`, `XAI_API_KEY`  
  Örnek veri fallback kalsın. Kullanıcı bunları reddetti.
- Yeniden publish etme (kullanıcı istemedikçe).
- Mail altyapısı kurma; invite sadece DB kaydı.
- Workspace panosunu bitirmeden başka büyük işe geçme — o dilim bitti; yeni dilim kullanıcıdan gelsin.

---

## Claude’a ilk prompt örneği

```
Atölye ajans masası reposundayız (sinan-ozgur-ta/tmp-5f962d84ba351e3a, main).
Handoff: claude-handoff.md (veya aşağıdaki metin).

Kurallar:
- Next 16 docs’a bak (node_modules/next/dist/docs/)
- DATABASE_URL yoksa PGlite OK
- /aylik ve /baglantilar dokunma; API key isteme
- Workspace/pano/yetki havuzu bitti; bozma
- UI temiz, Trello benzeri

Şimdi: npm install, npm run dev, uygulamayı doğrula.
Sonra şu işi yap: [KULLANICI BURAYA YENİ İŞİ YAZAR]
```

---

## Bilinen sonraki boşluklar (isteğe bağlı; kullanıcı seçer)

Bunlar zorunlu backlog değil; kullanıcı ne isterse onu yap:

- Canlı publish + kalıcı Postgres + domain
- Gerçek mail ile invite (şimdilik kapalı)
- Connector key’leri kullanıcı bağlarsa canlı Shopify/GA4/Meta
- Workspace guest rolünün panoda daha ince UX’i
- Performans / board büyük veri

---

## Kontrol listesi (Claude işe başlamadan)

- [ ] `main` güncel
- [ ] `npm install` OK
- [ ] `npm run dev` → 3847
- [ ] Örnek seed görünüyor
- [ ] `/projeler` → workspace → pano açılıyor
- [ ] `/calisma/[id]` üye havuzu görünüyor
- [ ] Migration’lar 001–011 mevcut
- [ ] Kullanıcı yeni işi net yazdı

---

*Son güncelleme: 2026-12-09 (Europe/Istanbul). Kaynak: Cursor Project “İş takip platformu” handoff.*
