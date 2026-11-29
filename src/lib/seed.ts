import "server-only";

import { isProductionDatabase, sql } from "@/lib/db";

const TABLES = new Set([
  "people",
  "companies",
  "brands",
  "contracts",
  "revenue_entries",
  "expenses",
  "campaigns",
  "tasks",
  "task_events",
  "credentials",
  "agent_jobs",
  "shopify_stores",
  "boards",
  "checklist_items",
  "checklist_notes",
  "task_comments",
  "plan_items",
  "plan_comments",
  "recurring_rules",
  "projects",
  "project_lists",
  "labels",
  "workspaces",
]);

type Value = string | number | boolean | null;

let readyPg: Promise<void> | null = null;
let readyLocal: Promise<void> | null = null;

export function ensureReady(): Promise<void> {
  if (isProductionDatabase()) {
    readyPg ??= seedIfNeeded().catch((error: unknown) => {
      readyPg = null;
      throw error;
    });
    return readyPg;
  }
  readyLocal ??= seedIfNeeded().catch((error: unknown) => {
    readyLocal = null;
    throw error;
  });
  return readyLocal;
}

async function seedIfNeeded() {
  const rows = await sql<{ value: string }>("select value from app_meta where key = 'seeded'");
  if (rows.length > 0) return;
  await insertSample();
  await sql("insert into app_meta (key, value) values ('seeded', '1') on conflict (key) do nothing");
}

async function put(table: string, row: Record<string, Value>) {
  if (!TABLES.has(table)) throw new Error("Beklenmeyen tablo.");
  const keys = Object.keys(row);
  if (keys.some((key) => !/^[a-z_]+$/.test(key))) throw new Error("Beklenmeyen kolon.");
  const placeholders = keys.map((_, index) => `$${index + 1}`).join(", ");
  await sql(
    `insert into ${table} (${keys.join(", ")}) values (${placeholders}) on conflict (id) do nothing`,
    keys.map((key) => row[key]),
  );
}

export async function insertSample() {
  const people = [
    ["p_deniz", "Deniz Aksoy", "deniz@ornek.atolye", "lead", "Stüdyo yürütücüsü"],
    ["p_ece", "Ece Yılmaz", "ece@ornek.atolye", "performance", "Performans pazarlama"],
    ["p_kerem", "Kerem Usta", "kerem@ornek.atolye", "software", "Shopify ve yazılım"],
    ["p_selin", "Selin Karaca", "selin@ornek.atolye", "account", "Müşteri ilişkileri"],
    ["p_emre", "Emre Tan", "emre@ornek.atolye", "seo", "SEO uzmanı"],
  ];
  for (const [id, name, email, role, title] of people) {
    await put("people", { id, name, email, role, title, active: true, is_sample: true });
  }

  const boards = [
    ["b_ajans", "Ajans", "agency", null],
    ["b_seo", "SEO", "service", "seo"],
    ["b_software", "Yazılım", "service", "software"],
    ["b_performance", "Performans", "service", "performance"],
  ] as const;
  for (const [id, name, kind, service] of boards) {
    await put("boards", { id, name, kind, service, company_id: null, is_sample: true });
  }

  const companies = [
    ["c_kuzey", "Kuzey Fırın", "Kuzey Unlu Mamuller A.Ş.", "Fırın ve kahve", "Ayşe Kuzey", "merhaba@kuzey-ekmek.example", "Ekmek SEO, kahve performans. İki marka ayrı takip edilir."],
    ["c_lumen", "Lumen Optik", "Lumen Optik Ltd. Şti.", "Gözlük", "Mert Lumen", "studio@lumen-optik.example", "Shopify mağaza ve SEO aynı markada. SEO sözleşmesi bu ay bitiyor."],
    ["c_mavi", "Mavi Hat", "Mavi Hat Lojistik A.Ş.", "Lojistik", "Deniz Mavi", "pazarlama@mavi-hat.example", "Lead odaklı performans. GA4 dönüşümleri henüz tam değil."],
    ["c_nora", "Nora Kozmetik", "Nora Kozmetik A.Ş.", "Kozmetik", "Nora Akın", "ekip@nora-kozmetik.example", "SEO, performans ve Nora Men sitesi aynı anda yürür."],
    ["c_terra", "Terra Çizim", "Terra Çizim Ltd. Şti.", "Mimarlık", "Ela Terra", "arsiv@terra-cizim.example", "İş kapandı. Arşiv olarak duruyor."],
  ];
  for (const [id, name, legal, sector, contact, email, notes] of companies) {
    await put("companies", {
      id,
      name,
      legal_name: legal,
      tax_no: "",
      sector,
      status: id === "c_terra" ? "ended" : "active",
      contact_name: contact,
      email,
      phone: "",
      notes,
      is_sample: true,
    });
    await put("boards", {
      id: `b_${id}`,
      name,
      kind: "company",
      service: null,
      company_id: id,
      is_sample: true,
    });
  }

  const brands = [
    ["b_ekmek", "c_kuzey", "Kuzey Ekmek", "https://kuzey-ekmek.example"],
    ["b_kahve", "c_kuzey", "Kuzey Kahve", "https://kuzey-kahve.example"],
    ["b_lumen", "c_lumen", "Lumen", "https://lumen-optik.example"],
    ["b_mavi", "c_mavi", "Mavi Hat", "https://mavi-hat.example"],
    ["b_nora", "c_nora", "Nora", "https://nora-kozmetik.example"],
    ["b_noramen", "c_nora", "Nora Men", "https://nora-men.example"],
    ["b_terra", "c_terra", "Terra", "https://terra-cizim.example"],
  ];
  for (const [id, companyId, name, website] of brands) {
    await put("brands", {
      id,
      company_id: companyId,
      name,
      website,
      status: "active",
      notes: "",
      is_sample: true,
    });
  }

  const contracts = [
    ["k_kuzey_seo", "c_kuzey", "b_ekmek", "seo", "Kuzey Ekmek SEO", "2026-01-01", "2027-03-01", 45000, 5, true, "active"],
    ["k_kahve_perf", "c_kuzey", "b_kahve", "performance", "Kuzey Kahve performans", "2026-02-01", "2026-12-15", 62000, 1, false, "active"],
    ["k_lumen_soft", "c_lumen", "b_lumen", "software", "Lumen Shopify geliştirme", "2026-03-01", "2027-06-01", 38000, 10, true, "active"],
    ["k_lumen_seo", "c_lumen", "b_lumen", "seo", "Lumen SEO", "2026-03-01", "2026-11-28", 28000, 10, false, "active"],
    ["k_mavi_perf", "c_mavi", "b_mavi", "performance", "Mavi Hat performans", "2026-04-01", "2027-01-20", 54000, 3, true, "active"],
    ["k_nora_seo", "c_nora", "b_nora", "seo", "Nora SEO", "2026-01-15", "2027-04-01", 36000, 15, true, "active"],
    ["k_nora_perf", "c_nora", "b_nora", "performance", "Nora performans", "2026-01-15", "2027-02-01", 71000, 15, true, "active"],
    ["k_nora_soft", "c_nora", "b_noramen", "software", "Nora Men site", "2026-06-01", "2026-12-01", 22000, 20, false, "active"],
    ["k_terra", "c_terra", "b_terra", "seo", "Terra SEO", "2026-01-01", "2026-09-30", 18000, 1, false, "cancelled"],
  ] as const;

  for (const [id, companyId, brandId, service, title, start, end, fee, day, renew, status] of contracts) {
    await put("contracts", {
      id,
      company_id: companyId,
      brand_id: brandId,
      service,
      title,
      start_date: start,
      end_date: end,
      monthly_fee: fee,
      currency: "TRY",
      billing_day: day,
      status,
      auto_renew: renew,
      notes: "",
      is_sample: true,
    });
  }

  const november: Record<string, [string, number, number, string]> = {
    k_kuzey_seo: ["collected", 45000, 45000, "Ayın 5'inde tahsil edildi."],
    k_kahve_perf: ["invoiced", 62000, 0, "Fatura kesildi, tahsilat bekleniyor."],
    k_lumen_soft: ["collected", 38000, 38000, ""],
    k_lumen_seo: ["planned", 0, 0, "Sözleşme bu ay bitiyor, yenileme konuşulacak."],
    k_mavi_perf: ["partial", 54000, 20000, "Kısmi ödeme geldi."],
    k_nora_seo: ["invoiced", 36000, 0, ""],
    k_nora_perf: ["planned", 0, 0, ""],
    k_nora_soft: ["planned", 0, 0, "Teslim ayı."],
  };

  for (const contract of contracts) {
    if (contract[10] !== "active") continue;
    const [id, companyId, brandId, service, , , , fee] = contract;
    await put("revenue_entries", {
      id: `r_2026-10_${id}`,
      contract_id: id,
      company_id: companyId,
      brand_id: brandId,
      service,
      period: "2026-10",
      expected_amount: fee,
      invoiced_amount: fee,
      collected_amount: fee,
      currency: "TRY",
      status: "collected",
      notes: "Ekim kapandı.",
      is_sample: true,
    });
    const special = november[id] ?? ["planned", 0, 0, ""];
    await put("revenue_entries", {
      id: `r_2026-11_${id}`,
      contract_id: id,
      company_id: companyId,
      brand_id: brandId,
      service,
      period: "2026-11",
      expected_amount: fee,
      invoiced_amount: special[1],
      collected_amount: special[2],
      currency: "TRY",
      status: special[0],
      notes: special[3],
      is_sample: true,
    });
  }
  await sql(
    `insert into ledger_moves (id, revenue_id, kind, amount, entry_date, reference, notes)
     select 'mv_inv_' || id, id, 'invoice', invoiced_amount, period || '-01', '', notes
     from revenue_entries where is_sample = true and invoiced_amount > 0
     on conflict (id) do nothing`,
  );
  await sql(
    `insert into ledger_moves (id, revenue_id, kind, amount, entry_date, reference, notes)
     select 'mv_col_' || id, id, 'collection', collected_amount, period || '-01', '', notes
     from revenue_entries where is_sample = true and collected_amount > 0
     on conflict (id) do nothing`,
  );

  const expenses = [
    ["e_oct_maas", "2026-10", "maas", "Ekip maaşları", null, null, 186000, "paid"],
    ["e_oct_arac", "2026-10", "arac", "Ahrefs ve Semrush", "seo", null, 12400, "paid"],
    ["e_oct_ofis", "2026-10", "ofis", "Stüdyo", null, null, 28000, "paid"],
    ["e_nov_maas", "2026-11", "maas", "Ekip maaşları", null, null, 186000, "paid"],
    ["e_nov_arac", "2026-11", "arac", "Ahrefs ve Semrush", "seo", null, 12400, "paid"],
    ["e_nov_host", "2026-11", "hosting", "Ajans hosting", "software", null, 3200, "paid"],
    ["e_nov_ofis", "2026-11", "ofis", "Stüdyo", null, null, 28000, "planned"],
    ["e_nov_free", "2026-11", "freelancer", "Ürün videosu", "performance", "c_nora", 15000, "planned"],
    ["e_nov_ads_nora", "2026-11", "reklam_aktarma", "Nora Meta bakiyesi", "performance", "c_nora", 40000, "paid"],
    ["e_nov_ads_kahve", "2026-11", "reklam_aktarma", "Kuzey Kahve arama bakiyesi", "performance", "c_kuzey", 18000, "paid"],
  ] as const;
  for (const [id, period, category, vendor, service, companyId, amount, status] of expenses) {
    await put("expenses", {
      id,
      period,
      category,
      vendor,
      service,
      company_id: companyId,
      amount,
      currency: "TRY",
      status,
      notes: category === "reklam_aktarma" ? "Müşteri adına geçen harcama. Ajans gideri sayılmaz." : "",
      is_sample: true,
    });
  }
  await sql(
    `insert into ledger_moves (id, expense_id, kind, amount, entry_date, reference, notes)
     select 'mv_pay_' || id, id, 'payment', amount, period || '-01', '', notes
     from expenses where is_sample = true and status = 'paid'
     on conflict (id) do nothing`,
  );

  const campaigns = [
    ["camp_nora_meta", "c_nora", "b_nora", "performance", "meta_ads", "Nora Kasım lansman", "2026-11", 40000, 18640, "Satış", "128"],
    ["camp_kahve_ads", "c_kuzey", "b_kahve", "performance", "google_ads", "Kuzey Kahve arama", "2026-11", 18000, 6400, "ROAS", "3,4"],
    ["camp_mavi", "c_mavi", "b_mavi", "performance", "meta_ads", "Mavi Hat remarketing", "2026-11", 22000, 4100, "Lead", "36"],
    ["camp_lumen_seo", "c_lumen", "b_lumen", "seo", "search_console", "Lumen içerik kümesi", "2026-11", 0, 0, "Gösterim", "84200"],
    ["camp_nora_seo", "c_nora", "b_nora", "seo", "search_console", "Nora teknik SEO", "2026-11", 0, 0, "Açık hata", "14"],
  ] as const;
  for (const [id, companyId, brandId, service, platform, name, period, budget, spend, resultLabel, resultValue] of campaigns) {
    await put("campaigns", {
      id,
      company_id: companyId,
      brand_id: brandId,
      service,
      platform,
      external_id: "",
      name,
      status: "active",
      period,
      budget,
      spend,
      result_label: resultLabel,
      result_value: resultValue,
      source: "sample",
      notes: "Örnek kayıt. Canlı hesap bağlanınca aynı karta yazılır.",
      is_sample: true,
    });
  }

  const tasks = [
    ["t_lumen_yenile", "Lumen SEO yenileme teklifi", "Bitmeden önce kapsam ve ücret netleşsin.", "c_lumen", "b_lumen", "seo", "todo", "high", "p_selin", "p_deniz", "2026-11-10", "k_lumen_seo", null, 1],
    ["t_nora_kreatif", "Nora Kasım kreatif onayı", "Lansman görselleri müşteri onayında.", "c_nora", "b_nora", "performance", "doing", "high", "p_ece", "p_selin", "2026-11-18", "k_nora_perf", "camp_nora_meta", 1],
    ["t_kahve_arama", "Kuzey Kahve arama terimleri", "Marka ve jenerik kümeyi ayır.", "c_kuzey", "b_kahve", "performance", "doing", "normal", "p_ece", "p_deniz", "2026-11-20", "k_kahve_perf", "camp_kahve_ads", 2],
    ["t_lumen_hiz", "Lumen tema hız düzeltmesi", "Koleksiyon sayfasında LCP.", "c_lumen", "b_lumen", "software", "doing", "high", "p_kerem", "p_selin", "2026-11-16", "k_lumen_soft", null, 2],
    ["t_nora_sema", "Nora ürün şeması", "Ürün şablonuna fiyat ve stok şeması.", "c_nora", "b_nora", "seo", "review", "normal", "p_emre", "p_deniz", "2026-11-21", "k_nora_seo", "camp_nora_seo", 1],
    ["t_mavi_donusum", "Mavi Hat dönüşüm izleme", "Form gönderimi GA4'te eksik.", "c_mavi", "b_mavi", "performance", "todo", "urgent", "p_ece", "p_deniz", "2026-11-15", "k_mavi_perf", "camp_mavi", 1],
    ["t_ekmek_blog", "Kuzey Ekmek blog takvimi", "Aralık için sekiz başlık.", "c_kuzey", "b_ekmek", "seo", "backlog", "normal", "p_emre", "p_deniz", "2026-11-30", "k_kuzey_seo", null, 1],
    ["t_nora_men", "Nora Men lansman sayfası", "Shopify'da yeni koleksiyon.", "c_nora", "b_noramen", "software", "todo", "normal", "p_kerem", "p_ece", "2026-11-25", "k_nora_soft", null, 2],
    ["t_seo_rapor", "Aylık SEO raporları", "Kuzey, Lumen ve Nora tek pakette.", null, null, "seo", "review", "normal", "p_deniz", "p_selin", "2026-11-17", null, null, 2],
    ["t_terra", "Terra arşiv devri", "Erişimler kapatıldı, not düşüldü.", "c_terra", "b_terra", "seo", "done", "low", "p_selin", "p_deniz", "2026-10-30", "k_terra", null, 1],
    ["t_hosting", "Hosting faturalarını işle", "Kasım barındırma gideri deftere geçti.", null, null, "software", "done", "low", "p_kerem", "p_deniz", "2026-11-05", null, null, 2],
    ["t_kuzey_ga", "Kuzey GA4 etkinlikleri", "Satın alma ve telefon tıklaması.", "c_kuzey", "b_ekmek", "seo", "todo", "normal", "p_deniz", "p_emre", "2026-11-19", "k_kuzey_seo", null, 3],
    ["t_mavi_metin", "Mavi Hat reklam metni", "Üç varyasyon, lead formuna uygun.", "c_mavi", "b_mavi", "performance", "backlog", "normal", "p_ece", "p_selin", "2026-11-27", "k_mavi_perf", "camp_mavi", 2],
    ["t_lumen_nav", "Lumen koleksiyon navigasyonu", "Mobil menüde marka filtresi.", "c_lumen", "b_lumen", "software", "review", "normal", "p_kerem", "p_ece", "2026-11-22", "k_lumen_soft", null, 3],
    ["t_nora_link", "Nora backlink listesi", "Yayın ve eczane dizinleri.", "c_nora", "b_nora", "seo", "doing", "normal", "p_emre", "p_deniz", "2026-11-24", "k_nora_seo", "camp_nora_seo", 3],
  ] as const;

  for (const [id, title, description, companyId, brandId, service, column, priority, assignee, reporter, due, contractId, campaignId, sort] of tasks) {
    await put("tasks", {
      id,
      title,
      description,
      company_id: companyId,
      brand_id: brandId,
      service,
      column_key: column,
      priority,
      assignee_id: assignee,
      reporter_id: reporter,
      due_date: due,
      contract_id: contractId,
      campaign_id: campaignId,
      board_id: service === "seo" ? "b_seo" : service === "software" ? "b_software" : service === "performance" ? "b_performance" : "b_ajans",
      sort_order: sort,
      is_sample: true,
    });
  }

  await put("task_events", {
    id: "ev_lumen",
    task_id: "t_lumen_yenile",
    actor_name: "Deniz Aksoy",
    body: "Selin Karaca atandı. Bitiş 28 Kasım.",
  });
  await put("task_events", {
    id: "ev_nora",
    task_id: "t_nora_kreatif",
    actor_name: "Selin Karaca",
    body: "Kampanyaya bağlandı: Nora Kasım lansman.",
  });

  await put("checklist_items", {
    id: "chk_nora_fiyat",
    task_id: "t_nora_sema",
    body: "Fiyat alanını işaretle",
    done: false,
    sort_order: 1,
    assignee_id: "p_emre",
  });
  await put("checklist_notes", {
    id: "cn_nora_fiyat",
    item_id: "chk_nora_fiyat",
    author_id: "p_emre",
    body: "Şablonda fiyat hazır, stok hâlâ eksik.",
  });
  await put("checklist_items", { id: "chk_1", task_id: "t_lumen_yenile", body: "Kapsamı yaz", done: true, sort_order: 1 });
  await put("checklist_items", { id: "chk_2", task_id: "t_lumen_yenile", body: "Ücreti Deniz ile netleştir", done: false, sort_order: 2 });
  await sql(
    "insert into task_members (task_id, person_id) values ($1, $2) on conflict do nothing",
    ["t_lumen_yenile", "p_selin"],
  );
  await sql(
    "insert into task_members (task_id, person_id) values ($1, $2) on conflict do nothing",
    ["t_lumen_yenile", "p_deniz"],
  );
  await put("task_comments", {
    id: "cmt_nora",
    task_id: "t_nora_kreatif",
    author_id: "p_selin",
    mentioned_id: "p_ece",
    body: "Kreatif onayı sende. Müşteri öğleden sonra bakar.",
  });
  await put("plan_items", {
    id: "plan_seo",
    week_start: "2026-11-09",
    day: "2026-11-12",
    title: "SEO raporlarını çıkar",
    body: "Kuzey, Lumen ve Nora.",
    owner_id: "p_deniz",
    assignee_id: "p_emre",
  });
  await put("plan_comments", {
    id: "pnote_1",
    plan_item_id: "plan_seo",
    author_id: "p_emre",
    body: "Lumen’i yenileme notuyla birlikte yazarım.",
  });
  await put("recurring_rules", {
    id: "rule_seo",
    title: "Aylık SEO raporu",
    board_id: "b_seo",
    service: "seo",
    company_id: null,
    assignee_id: "p_deniz",
    day_of_month: 5,
    is_sample: true,
  });
  await put("recurring_rules", {
    id: "rule_fatura",
    title: "Fatura kontrolü",
    board_id: "b_ajans",
    service: null,
    company_id: null,
    assignee_id: "p_selin",
    day_of_month: 3,
    is_sample: true,
  });
  await sql(
    "insert into recurring_runs (rule_id, period, task_id) values ('rule_seo', '2026-11', 't_seo_rapor') on conflict do nothing",
  );

  const credentials = [
    ["cred_lumen_shop", "c_lumen", "b_lumen", "shopify", "Lumen mağaza", "https://lumen-optik.example/admin", "atolye", "lumen-optik.example", "Örnek kayıt. Gizli alan boş bırakıldı."],
    ["cred_kuzey_wp", "c_kuzey", "b_ekmek", "wordpress", "Kuzey Ekmek yönetim", "https://kuzey-ekmek.example/wp-admin", "editor", "", ""],
    ["cred_kuzey_host", "c_kuzey", "b_ekmek", "hosting", "Kuzey hosting", "https://panel.example", "kuzey", "", ""],
    ["cred_kuzey_domain", "c_kuzey", "b_ekmek", "domain", "kuzey-ekmek.example", "https://registrar.example", "atolye", "kuzey-ekmek.example", "Yenileme tarihi sözleşmede değil, panelde."],
    ["cred_nora_ga", "c_nora", "b_nora", "ga4", "Nora GA4", "https://analytics.google.com", "atolye", "100000001", "Mülk numarası örnek. Canlı anahtar bağlanınca bu numarayla çekilir."],
    ["cred_nora_meta", "c_nora", "b_nora", "meta", "Nora reklam hesabı", "https://adsmanager.facebook.com", "atolye", "act_100000000000001", "Örnek hesap numarası."],
    ["cred_lumen_domain", "c_lumen", "b_lumen", "domain", "lumen-optik.example", "https://registrar.example", "atolye", "lumen-optik.example", ""],
    ["cred_mavi_gsc", "c_mavi", "b_mavi", "gsc", "Mavi Hat Search Console", "https://search.google.com/search-console", "atolye", "https://mavi-hat.example", ""],
  ] as const;
  for (const [id, companyId, brandId, kind, label, url, username, externalRef, notes] of credentials) {
    await put("credentials", {
      id,
      company_id: companyId,
      brand_id: brandId,
      kind,
      label,
      url,
      username,
      secret: "",
      external_ref: externalRef,
      notes,
      renews_on: id === "cred_lumen_domain" ? "2026-12-18" : id === "cred_kuzey_domain" ? "2027-01-20" : id === "cred_kuzey_host" ? "2027-03-04" : "",
      is_sample: true,
    });
  }

  await put("shopify_stores", {
    id: "shop_lumen",
    company_id: "c_lumen",
    name: "Lumen Optik",
    domain: "lumen-optik.example",
    plan_name: "Örnek mağaza",
    external_id: "sample-lumen",
    source: "sample",
    is_sample: true,
  });
  await put("shopify_stores", {
    id: "shop_nora",
    company_id: "c_nora",
    name: "Nora Kozmetik",
    domain: "nora-kozmetik.example",
    plan_name: "Örnek mağaza",
    external_id: "sample-nora",
    source: "sample",
    is_sample: true,
  });

  await put("agent_jobs", {
    id: "job_lumen_brief",
    provider: "claude",
    kind: "seo_brief",
    service: "seo",
    company_id: "c_lumen",
    brand_id: "b_lumen",
    task_id: "t_lumen_yenile",
    campaign_id: "camp_lumen_seo",
    prompt: "Lumen için kasım yenileme briefi.",
    result:
      "Örnek taslak. Model çağrılmadı.\n\nLumen SEO yenilemesinde üç iş kalsın: koleksiyon başlıkları, ürün şeması, hız. Aylık ücret konuşulurken tema geliştirmeyi yazılım sözleşmesinde tut.",
    status: "done",
    is_sample: true,
  });

  await put("projects", {
    id: "pr_nora",
    name: "Marka Çalışması",
    company_id: "c_nora",
    brand_id: null,
    is_sample: true,
  });
  const lists = [
    ["pl_nora_seo", "SEO", 1, "seo"],
    ["pl_nora_web", "Web Tasarım", 2, "software"],
    ["pl_nora_perf", "Performans Pazarlama", 3, "performance"],
    ["pl_nora_analiz", "Analiz", 4, null],
  ] as const;
  for (const [id, name, sort, service] of lists) {
    await put("project_lists", {
      id,
      project_id: "pr_nora",
      name,
      sort_order: sort,
      service,
    });
  }
  await put("labels", { id: "lb_onay", project_id: "pr_nora", name: "Onay", color: "gold" });
  await put("labels", { id: "lb_lansman", project_id: "pr_nora", name: "Lansman", color: "copper" });
  await put("labels", { id: "lb_teknik", project_id: "pr_nora", name: "Teknik", color: "ink" });
  await sql("update projects set description = 'Nora için SEO, site ve performans işleri.' where id = 'pr_nora'");
  await sql("update tasks set list_id = 'pl_nora_seo' where id in ('t_nora_sema', 't_nora_link')");
  await sql("update tasks set start_date = '2026-11-18' where id = 't_nora_sema'");
  await sql("update tasks set list_id = 'pl_nora_web' where id = 't_nora_men'");
  await sql("update tasks set list_id = 'pl_nora_perf' where id = 't_nora_kreatif'");
  const links = [
    ["t_nora_kreatif", "lb_onay"],
    ["t_nora_kreatif", "lb_lansman"],
    ["t_nora_men", "lb_lansman"],
    ["t_nora_sema", "lb_teknik"],
    ["t_nora_link", "lb_teknik"],
  ];
  for (const [taskId, labelId] of links) {
    await sql(
      "insert into task_labels (task_id, label_id) values ($1, $2) on conflict do nothing",
      [taskId, labelId],
    );
  }
  for (const personId of ["p_deniz", "p_ece", "p_kerem", "p_selin", "p_emre"]) {
    await sql(
      "insert into project_members (project_id, person_id, role) values ('pr_nora', $1, $2) on conflict (project_id, person_id) do nothing",
      [personId, personId === "p_deniz" ? "admin" : "edit"],
    );
  }
  await put("projects", { id: "pr_ajans", name: "Ajans içi", company_id: null, brand_id: null, is_sample: true });
  for (const [id, name, sort, service] of [
    ["pl_ajans_seo", "SEO", 1, "seo"],
    ["pl_ajans_web", "Web Tasarım", 2, "software"],
    ["pl_ajans_perf", "Performans Pazarlama", 3, "performance"],
    ["pl_ajans_analiz", "Analiz", 4, null],
  ] as const) {
    await put("project_lists", { id, project_id: "pr_ajans", name, sort_order: sort, service });
  }
  await sql(
    "insert into project_members (project_id, person_id, role) values ('pr_ajans', 'p_deniz', 'admin'), ('pr_ajans', 'p_ece', 'edit') on conflict (project_id, person_id) do nothing",
  );
  await put("tasks", {
    id: "t_ajans_toplanti",
    title: "Haftalık iç toplantı",
    description: "Pazartesi kısa tur.",
    company_id: null,
    brand_id: null,
    service: null,
    column_key: "todo",
    priority: "normal",
    assignee_id: "p_ece",
    reporter_id: "p_deniz",
    due_date: "2026-11-20",
    list_id: "pl_ajans_analiz",
    sort_order: 1,
    is_sample: true,
  });
  await sql("insert into task_members (task_id, person_id) values ('t_ajans_toplanti', 'p_ece') on conflict do nothing");
  await sql("update projects set description = 'Stüdyonun kendi iç işleri.' where id = 'pr_ajans'");
  await sql("insert into project_links (left_id, right_id) values ('pr_ajans', 'pr_nora') on conflict do nothing");
  await put("workspaces", {
    id: "ws_atolye",
    name: "Atölye",
    description: "Stüdyonun kendi işleri. Üyeler buradan panolara dağılır.",
    company_id: null,
    brand_id: null,
    is_sample: true,
  });
  await put("workspaces", {
    id: "ws_nora",
    name: "Nora Kozmetik",
    description: "Nora markasının panoları.",
    company_id: "c_nora",
    brand_id: null,
    is_sample: true,
  });
  await sql(
    `insert into workspace_members (workspace_id, person_id, role) values
      ('ws_atolye', 'p_deniz', 'admin'),
      ('ws_atolye', 'p_ece', 'member'),
      ('ws_atolye', 'p_kerem', 'member'),
      ('ws_atolye', 'p_emre', 'guest'),
      ('ws_nora', 'p_deniz', 'admin'),
      ('ws_nora', 'p_ece', 'member'),
      ('ws_nora', 'p_selin', 'member'),
      ('ws_nora', 'p_kerem', 'member')
     on conflict (workspace_id, person_id) do nothing`,
  );
  await sql("update projects set workspace_id = 'ws_nora', visibility = 'workspace' where id = 'pr_nora'");
  await sql("update projects set workspace_id = 'ws_atolye', visibility = 'private' where id = 'pr_ajans'");
  const cardPeople = [
    ["t_nora_kreatif", "p_ece"],
    ["t_nora_kreatif", "p_selin"],
    ["t_nora_sema", "p_emre"],
    ["t_nora_men", "p_kerem"],
    ["t_nora_men", "p_ece"],
    ["t_nora_link", "p_emre"],
    ["t_nora_link", "p_deniz"],
  ];
  for (const [taskId, personId] of cardPeople) {
    await sql(
      "insert into task_members (task_id, person_id) values ($1, $2) on conflict do nothing",
      [taskId, personId],
    );
  }
}

export async function clearSampleData() {
  await sql("delete from agent_jobs where is_sample = true");
  await sql("delete from tasks where is_sample = true");
  await sql("delete from projects where is_sample = true");
  await sql("delete from workspaces where is_sample = true");
  await sql("delete from credentials where is_sample = true");
  await sql("delete from revenue_entries where is_sample = true");
  await sql("delete from campaigns where is_sample = true");
  await sql("delete from contracts where is_sample = true");
  await sql("delete from expenses where is_sample = true");
  await sql("delete from shopify_stores where is_sample = true");
  await sql("delete from brands where is_sample = true");
  await sql("delete from companies where is_sample = true");
  await sql("delete from people where is_sample = true");
}
