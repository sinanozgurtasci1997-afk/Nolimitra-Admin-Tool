"use client";

import { startTransition, useActionState, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, Select } from "@/components/fields";
import { idleState, type ActionState } from "@/lib/action-state";
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_STATUS_LABEL,
  COLUMN_LABEL,
  COLUMNS,
  COMPANY_STATUSES,
  COMPANY_STATUS_LABEL,
  CONTRACT_STATUSES,
  CONTRACT_STATUS_LABEL,
  CREDENTIAL_KINDS,
  CREDENTIAL_KIND_LABEL,
  CURRENCIES,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABEL,
  EXPENSE_STATUSES,
  EXPENSE_STATUS_LABEL,
  JOB_KINDS,
  JOB_KIND_LABEL,
  PLATFORMS,
  PLATFORM_LABEL,
  PRIORITIES,
  PRIORITY_LABEL,
  PROVIDERS,
  PROVIDER_LABEL,
  ROLES,
  ROLE_LABEL,
  SERVICES,
  SERVICE_LABEL,
} from "@/lib/labels";
import { cn } from "@/lib/utils";
import { bindPerson, clearSample, deleteBrand, deleteCredential, deleteExpense, deleteTask, loadSample, openMonth, renewContract, revealSecret, saveBrand, saveCampaign, saveCompany, saveContract, saveCredential, saveExpense, savePerson, saveRevenue, saveTask, createJob, createPerson, syncGa4, syncMeta, syncShopify } from "@/app/actions";

export type Choice = { id: string; name: string; companyId?: string };

export function BoundForm({
  action,
  children,
  submitLabel,
  danger = false,
  onDone,
}: {
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  children: ReactNode;
  submitLabel: string;
  danger?: boolean;
  onDone?: () => void;
}) {
  const [state, formAction, pending] = useActionState(action, idleState);
  const router = useRouter();
  const wasPending = useRef(false);
  useEffect(() => {
    if (pending) {
      wasPending.current = true;
      return;
    }
    if (!wasPending.current || !state.done) return;
    wasPending.current = false;
    onDone?.();
    startTransition(() => {
      if (state.go) router.push(state.go);
      else if (state.refresh !== false) router.refresh();
    });
  }, [onDone, pending, router, state]);

  return (
    <form action={formAction} className="grid gap-3">
      {children}
      {state.error ? (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      {state.note ? <p className="text-sm text-muted-foreground">{state.note}</p> : null}
      <Button type="submit" variant={danger ? "destructive" : "default"} disabled={pending}>
        {pending ? "Kaydediliyor…" : submitLabel}
      </Button>
    </form>
  );
}

function FormDialog({
  label,
  title,
  description,
  action,
  submitLabel,
  variant = "default",
  children,
}: {
  label: string;
  title: string;
  description?: string;
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
  submitLabel: string;
  variant?: "default" | "outline" | "secondary";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState(0);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setSession((value) => value + 1);
      }}
    >
      <DialogTrigger className={cn(buttonVariants({ variant }))}>{label}</DialogTrigger>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        {open ? (
          <BoundForm key={session} action={action} submitLabel={submitLabel} onDone={() => setOpen(false)}>
            {children}
          </BoundForm>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function Binder({ people }: { people: { id: string; name: string; role: string }[] }) {
  return (
    <div className="rounded-2xl border border-copper/40 bg-card px-4 py-4">
      <p className="text-sm leading-6">Bu oturum bir kişiye bağlı değil. Bağlayınca panonuz, planınız ve yetkiniz o kişi olur.</p>
      <div className="mt-3 max-w-sm">
        <BoundForm action={bindPerson} submitLabel="Oturumu bağla">
          <Select name="person_id" defaultValue={people[0]?.id ?? ""}>
            {people.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name} · {ROLE_LABEL[person.role as keyof typeof ROLE_LABEL] ?? person.role}
              </option>
            ))}
          </Select>
        </BoundForm>
      </div>
    </div>
  );
}

export function CompanyDialog() {
  return (
    <FormDialog label="Firma ekle" title="Yeni firma" action={saveCompany} submitLabel="Firmayı kaydet">
      <CompanyFields />
    </FormDialog>
  );
}

const COMPANY_TABS = [
  { id: "kimlik", name: "Kimlik" },
  { id: "iletisim", name: "İletişim" },
  { id: "not", name: "Not" },
] as const;

export function CompanyFields({
  company,
}: {
  company?: {
    id: string;
    name: string;
    legalName: string;
    taxNo: string;
    taxOffice: string;
    sector: string;
    status: string;
    contactName: string;
    email: string;
    phone: string;
    city: string;
    address: string;
    website: string;
    notes: string;
  };
}) {
  const [tab, setTab] = useState<(typeof COMPANY_TABS)[number]["id"]>("kimlik");
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    function onInvalid(event: Event) {
      const name = (event.target as HTMLInputElement | null)?.name;
      if (!name) return;
      if (["name", "legal_name", "tax_no", "tax_office", "sector", "status"].includes(name)) setTab("kimlik");
      else if (["contact_name", "email", "phone", "city", "website", "address"].includes(name)) setTab("iletisim");
      else setTab("not");
    }
    form.addEventListener("invalid", onInvalid, true);
    return () => form.removeEventListener("invalid", onInvalid, true);
  }, []);
  return (
    <div ref={root} className="grid gap-3">
      {company ? <input type="hidden" name="id" value={company.id} /> : null}
      <div role="tablist" className="flex gap-1 rounded-full bg-muted p-1">
        {COMPANY_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={tab === item.id ? "flex-1 rounded-full bg-card px-3 py-1.5 text-sm font-medium" : "flex-1 rounded-full px-3 py-1.5 text-sm text-muted-foreground"}
          >
            {item.name}
          </button>
        ))}
      </div>
      <div className={tab === "kimlik" ? "grid gap-3" : "sr-only"}>
        <Field label="Firma adı">
          <Input name="name" required defaultValue={company?.name} maxLength={120} />
        </Field>
        <Field label="Ünvan">
          <Input name="legal_name" defaultValue={company?.legalName} maxLength={160} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Vergi no">
            <Input name="tax_no" defaultValue={company?.taxNo} maxLength={20} />
          </Field>
          <Field label="Vergi dairesi">
            <Input name="tax_office" defaultValue={company?.taxOffice} maxLength={80} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Sektör">
            <Input name="sector" defaultValue={company?.sector} maxLength={80} />
          </Field>
          <Field label="Durum">
            <Select name="status" defaultValue={company?.status ?? "active"}>
              {COMPANY_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {COMPANY_STATUS_LABEL[status]}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
      <div className={tab === "iletisim" ? "grid gap-3" : "sr-only"}>
        <Field label="İlgili kişi">
          <Input name="contact_name" defaultValue={company?.contactName} maxLength={120} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="E-posta">
            <Input name="email" type="email" defaultValue={company?.email} maxLength={160} />
          </Field>
          <Field label="Telefon">
            <Input name="phone" defaultValue={company?.phone} maxLength={40} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Şehir">
            <Input name="city" defaultValue={company?.city} maxLength={80} />
          </Field>
          <Field label="Site">
            <Input name="website" placeholder="https://" defaultValue={company?.website} />
          </Field>
        </div>
        <Field label="Adres">
          <Input name="address" defaultValue={company?.address} maxLength={240} />
        </Field>
      </div>
      <div className={tab === "not" ? "grid gap-3" : "sr-only"}>
        <Field label="Not">
          <Textarea name="notes" defaultValue={company?.notes} />
        </Field>
      </div>
    </div>
  );
}

export function CompanyEdit({ company }: { company: Parameters<typeof CompanyFields>[0]["company"] }) {
  return (
    <BoundForm action={saveCompany} submitLabel="Firmayı güncelle">
      <CompanyFields company={company} />
    </BoundForm>
  );
}

export function BrandDialog({ companyId }: { companyId: string }) {
  return (
    <FormDialog label="Marka ekle" title="Yeni marka" action={saveBrand} submitLabel="Markayı kaydet" variant="outline">
      <BrandFields companyId={companyId} />
    </FormDialog>
  );
}

export function BrandFields({
  companyId,
  brand,
}: {
  companyId: string;
  brand?: { id: string; name: string; website: string; notes: string };
}) {
  return (
    <>
      <input type="hidden" name="company_id" value={companyId} />
      {brand ? <input type="hidden" name="id" value={brand.id} /> : null}
      <Field label="Marka adı">
        <Input name="name" required maxLength={120} defaultValue={brand?.name} />
      </Field>
      <Field label="Site">
        <Input name="website" placeholder="https://" maxLength={300} defaultValue={brand?.website} />
      </Field>
      <Field label="Not">
        <Textarea name="notes" defaultValue={brand?.notes} />
      </Field>
    </>
  );
}

export function BrandEdit({
  companyId,
  brand,
}: {
  companyId: string;
  brand: { id: string; name: string; website: string; notes: string };
}) {
  return (
    <div className="grid gap-4">
      <BoundForm action={saveBrand} submitLabel="Markayı güncelle">
        <BrandFields companyId={companyId} brand={brand} />
      </BoundForm>
      <BoundForm action={deleteBrand} submitLabel="Markayı sil" danger>
        <input type="hidden" name="id" value={brand.id} />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="confirm" value="1" required />
          Silmeyi onaylıyorum
        </label>
      </BoundForm>
    </div>
  );
}

export function ContractDialog({
  companies,
  brands,
  companyId,
}: {
  companies: Choice[];
  brands: Choice[];
  companyId?: string;
}) {
  return (
    <FormDialog label="Sözleşme ekle" title="Yeni sözleşme" description="Aylık ücret, hizmet hattına göre deftere düşer." action={saveContract} submitLabel="Sözleşmeyi kaydet">
      <ContractFields companies={companies} brands={brands} companyId={companyId} />
    </FormDialog>
  );
}

export type ContractDraft = {
  id: string;
  companyId: string;
  brandId: string;
  title: string;
  service: string;
  status: string;
  startDate: string;
  endDate: string;
  monthlyFee: number;
  currency: string;
  billingDay: number;
  autoRenew: boolean;
  notes: string;
};

export function ContractEditor({
  companies,
  brands,
  contract,
}: {
  companies: Choice[];
  brands: Choice[];
  contract: ContractDraft;
}) {
  return (
    <BoundForm action={saveContract} submitLabel="Sözleşmeyi güncelle">
      <ContractFields companies={companies} brands={brands} companyId={contract.companyId} contract={contract} />
    </BoundForm>
  );
}

export function RenewForm({ contractId, fee }: { contractId: string; fee: number }) {
  return (
    <BoundForm action={renewContract} submitLabel="Süreyi uzat">
      <input type="hidden" name="id" value={contractId} />
      <Field label="Kaç ay">
        <Input name="months" type="number" min={1} max={36} defaultValue={12} required />
      </Field>
      <Field label="Yeni aylık ücret">
        <Input name="monthly_fee" inputMode="decimal" placeholder={String(fee)} />
      </Field>
      <p className="text-xs text-muted-foreground">Ücreti boş bırakırsanız mevcut aylık tutar durur. Bitiş, yürürlükteki bitişin üstüne eklenir.</p>
    </BoundForm>
  );
}

function ContractFields({
  companies,
  brands,
  companyId,
  contract,
}: {
  companies: Choice[];
  brands: Choice[];
  companyId?: string;
  contract?: ContractDraft;
}) {
  const [company, setCompany] = useState(contract?.companyId ?? companyId ?? companies[0]?.id ?? "");
  const visible = brands.filter((brand) => !company || brand.companyId === company);
  return (
    <>
      {contract ? <input type="hidden" name="id" value={contract.id} /> : null}
      {companyId || contract ? <input type="hidden" name="company_id" value={contract?.companyId ?? companyId} /> : (
        <Field label="Firma">
          <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)} required>
            {companies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Marka">
        <Select name="brand_id" defaultValue={contract?.brandId ?? ""}>
          <option value="">Firma geneli</option>
          {visible.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Ad">
        <Input name="title" required maxLength={160} defaultValue={contract?.title} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Hizmet">
          <ServiceSelect value={contract?.service} />
        </Field>
        <Field label="Durum">
          <Select name="status" defaultValue={contract?.status ?? "active"}>
            {CONTRACT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {CONTRACT_STATUS_LABEL[status]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Başlangıç">
          <Input name="start_date" type="date" required defaultValue={contract?.startDate} />
        </Field>
        <Field label="Bitiş">
          <Input name="end_date" type="date" required defaultValue={contract?.endDate} />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Aylık ücret">
          <Input name="monthly_fee" inputMode="decimal" required defaultValue={contract ? String(contract.monthlyFee) : "0"} />
        </Field>
        <Field label="Para birimi">
          <Select name="currency" defaultValue={contract?.currency ?? "TRY"}>
            {CURRENCIES.map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </Select>
        </Field>
        <Field label="Fatura günü">
          <Input name="billing_day" type="number" min={1} max={28} defaultValue={contract?.billingDay ?? 1} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="auto_renew" value="1" defaultChecked={contract?.autoRenew} />
        Bitişte yenilemeyi hatırlat
      </label>
      <Field label="Not">
        <Textarea name="notes" defaultValue={contract?.notes} />
      </Field>
    </>
  );
}

export function TaskDialog({
  companies,
  brands,
  people,
  campaigns,
  companyId,
  service,
}: {
  companies: Choice[];
  brands: Choice[];
  people: Choice[];
  campaigns: Choice[];
  companyId?: string;
  service?: string;
}) {
  return (
    <FormDialog label="Görev aç" title="Yeni görev" action={saveTask} submitLabel="Görevi aç">
      <TaskFields
        companies={companies}
        brands={brands}
        people={people}
        campaigns={campaigns}
        companyId={companyId}
        service={service}
      />
    </FormDialog>
  );
}

export function TaskFields({
  companies,
  brands,
  people,
  campaigns,
  companyId,
  service,
  task,
}: {
  companies: Choice[];
  brands: Choice[];
  people: Choice[];
  campaigns: Choice[];
  companyId?: string;
  service?: string;
  task?: {
    id: string;
    title: string;
    description: string;
    companyId: string;
    brandId: string;
    service: string;
    column: string;
    priority: string;
    assigneeId: string;
    reporterId: string;
    due: string;
    campaignId: string;
  };
}) {
  const [company, setCompany] = useState(task?.companyId || companyId || "");
  const visibleBrands = brands.filter((brand) => !company || brand.companyId === company);
  const visibleCampaigns = campaigns.filter((item) => !company || item.companyId === company);
  return (
    <>
      {task ? <input type="hidden" name="id" value={task.id} /> : null}
      {companyId && !task ? <input type="hidden" name="company_id" value={companyId} /> : null}
      <Field label="Görev">
        <Input name="title" required defaultValue={task?.title} maxLength={180} />
      </Field>
      <Field label="Açıklama">
        <Textarea name="description" defaultValue={task?.description} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Sütun">
          <Select name="column_key" defaultValue={task?.column ?? "todo"}>
            {COLUMNS.map((column) => (
              <option key={column} value={column}>
                {COLUMN_LABEL[column]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Öncelik">
          <Select name="priority" defaultValue={task?.priority ?? "normal"}>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABEL[priority]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      {!companyId || task ? (
        <Field label="Firma">
          <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)}>
            <option value="">Bağsız</option>
            {companies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Marka">
          <Select name="brand_id" defaultValue={task?.brandId ?? ""}>
            <option value="">Seçilmedi</option>
            {visibleBrands.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Hizmet">
          <ServiceSelect value={task?.service || service || ""} allowEmpty />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Atanan">
          <Select name="assignee_id" defaultValue={task?.assigneeId ?? ""}>
            <option value="">Kimse</option>
            {people.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Atayan">
          <Select name="reporter_id" defaultValue={task?.reporterId ?? ""}>
            <option value="">Kimse</option>
            {people.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Termin">
          <Input name="due_date" type="date" defaultValue={task?.due ?? ""} />
        </Field>
        <Field label="Bağlı kampanya">
          <Select name="campaign_id" defaultValue={task?.campaignId ?? ""}>
            <option value="">Yok</option>
            {visibleCampaigns.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
    </>
  );
}

function ServiceSelect({ value, allowEmpty = false }: { value?: string; allowEmpty?: boolean }) {
  return (
    <Select name="service" defaultValue={value ?? (allowEmpty ? "" : "seo")}>
      {allowEmpty ? <option value="">Seçilmedi</option> : null}
      {SERVICES.map((service) => (
        <option key={service} value={service}>
          {SERVICE_LABEL[service]}
        </option>
      ))}
    </Select>
  );
}

export type ExpenseDraft = {
  id: string;
  category: string;
  vendor: string;
  amount: number;
  status: string;
  service: string;
  companyId: string;
  notes: string;
};

export function ExpenseFields({
  period,
  companies,
  expense,
}: {
  period: string;
  companies: Choice[];
  expense?: ExpenseDraft;
}) {
  return (
    <>
      <input type="hidden" name="period" value={period} />
      {expense ? <input type="hidden" name="id" value={expense.id} /> : null}
      <Field label="Kalem">
        <Select name="category" defaultValue={expense?.category ?? "diger"}>
          {EXPENSE_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {EXPENSE_CATEGORY_LABEL[category]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Kime">
        <Input name="vendor" maxLength={120} defaultValue={expense?.vendor} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tutar">
          <Input name="amount" inputMode="decimal" required defaultValue={String(expense?.amount ?? 0)} />
        </Field>
        <Field label="Durum">
          <Select name="status" defaultValue={expense?.status ?? "planned"}>
            {EXPENSE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {EXPENSE_STATUS_LABEL[status]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Hizmet">
        <ServiceSelect allowEmpty value={expense?.service ?? ""} />
      </Field>
      <Field label="Firma">
        <Select name="company_id" defaultValue={expense?.companyId ?? ""}>
          <option value="">Ajans geneli</option>
          {companies.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Not">
        <Textarea name="notes" defaultValue={expense?.notes} />
      </Field>
    </>
  );
}

export function ExpenseDialog({ companies, period }: { companies: Choice[]; period: string }) {
  return (
    <FormDialog label="Gider ekle" title="Yeni gider" action={saveExpense} submitLabel="Gideri kaydet">
      <ExpenseFields period={period} companies={companies} />
    </FormDialog>
  );
}

export function ExpenseEdit({
  period,
  companies,
  expense,
}: {
  period: string;
  companies: Choice[];
  expense: ExpenseDraft;
}) {
  return (
    <div className="grid gap-6">
      <BoundForm action={saveExpense} submitLabel="Gideri güncelle">
        <ExpenseFields period={period} companies={companies} expense={expense} />
      </BoundForm>
      <DeleteExpense id={expense.id} />
    </div>
  );
}

const REVENUE_STEPS = [
  { id: "planned", name: "Plan" },
  { id: "invoiced", name: "Faturalandı" },
  { id: "partial", name: "Kısmi" },
  { id: "collected", name: "Tahsil" },
] as const;

export function RevenueRecord({
  id,
  expected,
  invoiced,
  collected,
  status,
  notes,
}: {
  id: string;
  expected: number;
  invoiced: number;
  collected: number;
  status: string;
  notes: string;
}) {
  const [step, setStep] = useState(status);
  const [fee, setFee] = useState(String(expected));
  const [bill, setBill] = useState(String(invoiced));
  const [paid, setPaid] = useState(String(collected));
  const billNow = useRef(bill);

  function writeBill(value: string) {
    billNow.current = value;
    setBill(value);
  }

  function go(next: (typeof REVENUE_STEPS)[number]["id"]) {
    const due = Number(fee) || 0;
    const invoicedNow = Number(billNow.current) || 0;
    setStep(next);
    if (next === "planned") {
      writeBill("0");
      setPaid("0");
    } else if (next === "invoiced") {
      writeBill(String(due));
    } else if (next === "collected") {
      const amount = invoicedNow || due;
      writeBill(String(amount));
      setPaid(String(amount));
    }
  }

  return (
    <BoundForm action={saveRevenue} submitLabel="Satırı kaydet">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={step} />
      <div className="flex flex-wrap gap-1" role="group" aria-label="Kayıt adımı">
        {REVENUE_STEPS.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={step === item.id}
            onClick={() => go(item.id)}
            className={step === item.id ? "rounded-full bg-foreground px-3 py-1 text-xs text-background" : "rounded-full bg-muted px-3 py-1 text-xs"}
          >
            {index + 1}. {item.name}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="Kesilecek">
          <Input name="expected_amount" inputMode="decimal" value={fee} onChange={(event) => setFee(event.target.value)} />
        </Field>
        <Field label="Faturalanan">
          <Input name="invoiced_amount" inputMode="decimal" value={bill} onChange={(event) => writeBill(event.target.value)} />
        </Field>
        <Field label="Tahsil">
          <Input name="collected_amount" inputMode="decimal" value={paid} onChange={(event) => setPaid(event.target.value)} />
        </Field>
      </div>
      <Field label="Not">
        <Input name="notes" defaultValue={notes} maxLength={400} />
      </Field>
    </BoundForm>
  );
}

export type CredentialDraft = {
  id: string;
  kind: string;
  label: string;
  brandId: string;
  url: string;
  username: string;
  externalRef: string;
  notes: string;
  renewsOn: string;
  hasSecret: boolean;
};

export function CredentialDialog({ companyId, brands }: { companyId: string; brands: Choice[] }) {
  return (
    <FormDialog label="Bilgi ekle" title="Panel kaydı" description="Alan adı ve hosting için yenileme tarihi girin. Şifre sayfada açık durmaz." action={saveCredential} submitLabel="Kaydı sakla" variant="outline">
      <CredentialFields companyId={companyId} brands={brands} />
    </FormDialog>
  );
}

export function CredentialEdit({
  companyId,
  brands,
  record,
}: {
  companyId: string;
  brands: Choice[];
  record: CredentialDraft;
}) {
  return (
    <BoundForm action={saveCredential} submitLabel="Kaydı güncelle">
      <CredentialFields companyId={companyId} brands={brands} record={record} />
    </BoundForm>
  );
}

function CredentialFields({
  companyId,
  brands,
  record,
}: {
  companyId: string;
  brands: Choice[];
  record?: CredentialDraft;
}) {
  return (
    <>
      <input type="hidden" name="company_id" value={companyId} />
      {record ? <input type="hidden" name="id" value={record.id} /> : null}
      <Field label="Tür">
        <Select name="kind" defaultValue={record?.kind ?? "wordpress"}>
          {CREDENTIAL_KINDS.map((kind) => (
            <option key={kind} value={kind}>
              {CREDENTIAL_KIND_LABEL[kind]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Ad">
        <Input name="label" required maxLength={120} defaultValue={record?.label} />
      </Field>
      <Field label="Marka">
        <Select name="brand_id" defaultValue={record?.brandId ?? ""}>
          <option value="">Firma geneli</option>
          {brands.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Adres">
        <Input name="url" placeholder="https://" defaultValue={record?.url} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kullanıcı">
          <Input name="username" maxLength={120} defaultValue={record?.username} />
        </Field>
        <Field label="Yenileme tarihi">
          <Input name="renews_on" type="date" defaultValue={record?.renewsOn} />
        </Field>
      </div>
      <Field label={record?.hasSecret ? "Yeni gizli bilgi" : "Gizli bilgi"}>
        <Input name="secret" type="password" autoComplete="new-password" maxLength={2000} placeholder={record?.hasSecret ? "Boş bırakılırsa eskisi durur" : ""} />
      </Field>
      <Field label="Dış numara">
        <Input name="external_ref" placeholder="GA4 mülk no, act_ reklam hesabı, alan adı" maxLength={160} defaultValue={record?.externalRef} />
      </Field>
      <Field label="Not">
        <Textarea name="notes" defaultValue={record?.notes} />
      </Field>
    </>
  );
}

export function SecretReveal({ id, hasSecret }: { id: string; hasSecret: boolean }) {
  const [secret, setSecret] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (!hasSecret) return <span className="text-xs text-muted-foreground">Gizli alan boş</span>;
  return (
    <div className="grid gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await revealSecret(id);
            if (result.error) setError(result.error);
            else setSecret(result.secret || "Kayıtlı gizli bilgi yok.");
          })
        }
      >
        {pending ? "Açılıyor…" : secret ? "Gizli" : "Göster"}
      </Button>
      {secret ? <p className="font-mono text-xs break-all">{secret}</p> : null}
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export function DeleteCredential({ id }: { id: string }) {
  return (
    <BoundForm action={deleteCredential} submitLabel="Kaydı sil" danger>
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="confirm" value="1" required />
        Silmeyi onaylıyorum
      </label>
    </BoundForm>
  );
}

export function DeleteExpense({ id }: { id: string }) {
  return (
    <BoundForm action={deleteExpense} submitLabel="Sil">
      <input type="hidden" name="id" value={id} />
    </BoundForm>
  );
}

export function DeleteTask({ id }: { id: string }) {
  return (
    <BoundForm action={deleteTask} submitLabel="Görevi sil" danger>
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="confirm" value="1" required />
        Silmeyi onaylıyorum
      </label>
    </BoundForm>
  );
}

export function CampaignDialog({
  companies,
  brands,
  period,
  companyId,
  service,
}: {
  companies: Choice[];
  brands: Choice[];
  period: string;
  companyId?: string;
  service?: string;
}) {
  return (
    <FormDialog label="İş kaydı" title="Kampanya veya SEO işi" description="Reklam ya da SEO işi göreve bağlanabilir. Canlı çekim aynı tabloya yazılır." action={saveCampaign} submitLabel="Kaydı aç" variant="outline">
      <CampaignFields companies={companies} brands={brands} period={period} companyId={companyId} service={service} />
    </FormDialog>
  );
}

function CampaignFields({
  companies,
  brands,
  period,
  companyId,
  service,
}: {
  companies: Choice[];
  brands: Choice[];
  period: string;
  companyId?: string;
  service?: string;
}) {
  const [company, setCompany] = useState(companyId ?? companies[0]?.id ?? "");
  const visible = brands.filter((brand) => brand.companyId === company);
  return (
    <>
      <input type="hidden" name="period" value={period} />
      {companyId ? (
        <input type="hidden" name="company_id" value={companyId} />
      ) : (
        <Field label="Firma">
          <Select name="company_id" value={company} onChange={(event) => setCompany(event.target.value)}>
            {companies.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Marka">
        <Select name="brand_id" defaultValue="">
          <option value="">Firma geneli</option>
          {visible.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Ad">
        <Input name="name" required maxLength={160} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Hizmet">
          <ServiceSelect value={service || "performance"} />
        </Field>
        <Field label="Platform">
          <Select name="platform" defaultValue="manual">
            {PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {PLATFORM_LABEL[platform]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Bütçe">
          <Input name="budget" inputMode="decimal" defaultValue="0" />
        </Field>
        <Field label="Harcama">
          <Input name="spend" inputMode="decimal" defaultValue="0" />
        </Field>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Sonuç adı">
          <Input name="result_label" placeholder="Satış, lead, gösterim" maxLength={40} />
        </Field>
        <Field label="Sonuç">
          <Input name="result_value" maxLength={40} />
        </Field>
      </div>
      <Field label="Durum">
        <Select name="status" defaultValue="active">
          {CAMPAIGN_STATUSES.map((status) => (
            <option key={status} value={status}>
              {CAMPAIGN_STATUS_LABEL[status]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Not">
        <Textarea name="notes" />
      </Field>
    </>
  );
}

export function JobDialog({
  companies,
  brands,
  tasks,
}: {
  companies: Choice[];
  brands: Choice[];
  tasks: Choice[];
}) {
  return (
    <FormDialog
      label="Taslak iste"
      title="Modelden taslak"
      description="Metin seçtiğiniz modele gider. Şifre ve panel bilgisi yazmayın. Çıktı reklam hesabına gönderilmez."
      action={createJob}
      submitLabel="Taslak üret"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Model">
          <Select name="provider" defaultValue="claude">
            {PROVIDERS.map((provider) => (
              <option key={provider} value={provider}>
                {PROVIDER_LABEL[provider]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tür">
          <Select name="kind" defaultValue="seo_brief">
            {JOB_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {JOB_KIND_LABEL[kind]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Hizmet">
        <ServiceSelect value="seo" />
      </Field>
      <Field label="Firma">
        <Select name="company_id" defaultValue="">
          <option value="">Seçilmedi</option>
          {companies.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Marka">
        <Select name="brand_id" defaultValue="">
          <option value="">Seçilmedi</option>
          {brands.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Göreve bağla">
        <Select name="task_id" defaultValue="">
          <option value="">Bağlama</option>
          {tasks.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="İstek">
        <Textarea name="prompt" required placeholder="Kasım yenilemesi için kısa bir SEO briefi yaz." />
      </Field>
    </FormDialog>
  );
}

export function PersonDialog() {
  return (
    <FormDialog label="Kişi ekle" title="Ekibe kişi" action={createPerson} submitLabel="Kişiyi kaydet">
      <PersonFields />
    </FormDialog>
  );
}

export function PersonFields({
  person,
}: {
  person?: { id: string; name: string; email: string; role: string; title: string; active: boolean };
}) {
  return (
    <>
      {person ? <input type="hidden" name="id" value={person.id} /> : null}
      <Field label="Ad">
        <Input name="name" required defaultValue={person?.name} maxLength={120} />
      </Field>
      <Field label="E-posta">
        <Input name="email" type="email" defaultValue={person?.email} maxLength={160} />
      </Field>
      <p className="text-xs text-muted-foreground">
        E-posta Cursor hesabıyla aynıysa özet, o kişinin işlerini öne alır.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Rol">
          <Select name="role" defaultValue={person?.role ?? "seo"}>
            {ROLES.map((role) => (
              <option key={role} value={role}>
                {ROLE_LABEL[role]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ünvan">
          <Input name="title" defaultValue={person?.title} maxLength={120} />
        </Field>
      </div>
      {person ? (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="active" value="1" defaultChecked={person.active} />
          Aktif
        </label>
      ) : null}
    </>
  );
}

export function PersonEdit({ person }: { person: NonNullable<Parameters<typeof PersonFields>[0]["person"]> }) {
  return (
    <BoundForm action={savePerson} submitLabel="Kişiyi güncelle">
      <PersonFields person={person} />
    </BoundForm>
  );
}

export function SampleTools({ count }: { count: number }) {
  if (count > 0) {
    return (
      <div className="rounded-2xl border border-copper/30 bg-card px-4 py-4">
        <p className="text-sm leading-6">
          Masada örnek bir stüdyo duruyor: Kuzey Fırın, Lumen, Nora ve diğerleri. Kendi kayıtlarınız kalır. Örnek
          satırlar silinir.
        </p>
        <div className="mt-3">
          <BoundForm action={clearSample} submitLabel="Örnek kayıtları sil" danger>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="confirm" value="1" required />
              Örnek kaydı silmeyi onaylıyorum
            </label>
          </BoundForm>
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-dashed bg-card px-4 py-4">
      <p className="text-sm leading-6">Masa sizin kayıtlarınızla duruyor. Örnek stüdyoyu yeniden yükleyebilirsiniz.</p>
      <div className="mt-3">
        <SampleLoad />
      </div>
    </div>
  );
}

function SampleLoad() {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await loadSample();
            if (result.error) setError(result.error);
            else startTransition(() => router.refresh());
          })
        }
      >
        {pending ? "Yükleniyor…" : "Örnek stüdyoyu yükle"}
      </Button>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

export function OpenMonthButton({ period }: { period: string }) {
  return (
    <BoundForm action={openMonth} submitLabel="Eksik satırları sözleşmelerden üret">
      <input type="hidden" name="period" value={period} />
      <p className="text-sm text-muted-foreground">
        Yürürlükteki sözleşmelerden bu aya kesilecek satırlar açılır. Olan satırlar değişmez.
      </p>
    </BoundForm>
  );
}

export function SyncLive({ period }: { period: string }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await syncShopify();
            if (result.error) setError(result.error);
            else {
              setError("");
              startTransition(() => router.refresh());
            }
          })
        }
      >
        Partner uygulamalarını çek
      </Button>
      <BoundForm action={syncGa4} submitLabel="GA4 oturumlarını çek">
        <input type="hidden" name="period" value={period} />
      </BoundForm>
      <BoundForm action={syncMeta} submitLabel="Meta kampanyalarını çek">
        <input type="hidden" name="period" value={period} />
      </BoundForm>
      {error ? <p className="w-full text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
