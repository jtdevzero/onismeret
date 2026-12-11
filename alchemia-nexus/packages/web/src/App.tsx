import { useEffect, useMemo, useState } from "react";
import {
  checkInteractions, validateRules, createVault, openVault, seal, MIN_PASSPHRASE_LENGTH, HU_EMERGENCY, searchSymptoms, searchPlants, searchAll,
  resolveFlags, isEnabled, expiryStatus, FLAG_DEFS, validateEntry, timeline, series, rollingAverage, detectGaps, detectDuplicates, describe, UNITS,
  buildReminders, validateSchedule, occurrencesOn, stateOf, recordDose, countPeriod,
  type JournalEntry, type MeasurementType, type Point, type Schedule, type DoseEvent,
  type Entity, type InteractionRule, type RedFlagRule, type Plant, type ActiveIngredient, type SealedVault, type UnlockedVault, type InventoryItem, type FlagState, type Domain,
} from "@alchemia/core";
import entitiesJson from "../../../data/entities.seed.json";
import plantsJson from "../../../data/plants.seed.json";
import ingJson from "../../../data/ingredients.seed.json";
import flagsJson from "../../../data/redflags.seed.json";
import rulesJson from "../../../data/interactions.seed.json";
import registryJson from "../../../docs/state/MODULE_REGISTRY.json";
import { dict, type Lang } from "./i18n";
import { useLocal } from "./store";
import { demoInventory, demoJournal, demoSchedules } from "./demo";
import { listProfiles, saveProfiles, vaultKey, newProfileId, type ProfileMeta } from "./profiles";

const ENTITIES = entitiesJson as Entity[];
const RULES = rulesJson as InteractionRule[];
const PLANTS = plantsJson as Plant[];
const INGS = ingJson as ActiveIngredient[];
const FLAGS_DATA = flagsJson as RedFlagRule[];
const KB = { plants: PLANTS, ingredients: INGS, entities: ENTITIES };

interface UserData { inventory: InventoryItem[]; allergies: string; flags: Partial<FlagState>; journal: JournalEntry[]; visit?: { reason: string; questions: string; notes: string }; schedules?: Schedule[]; doseLog?: DoseEvent[] }
type Page = "command" | "schedule" | "visit" | "search" | "journal" | "pharmacy" | "shield" | "herbarium" | "pharmavault" | "symptoms" | "backup" | "admin" | "settings";

/** Régi (v0.1) formátum átemelése: shelf → inventory. */
function normalize(raw: unknown, profileId: string): UserData {
  const r = (raw ?? {}) as Partial<UserData> & { shelf?: string[] };
  let inv = r.inventory ?? [];
  if (inv.length === 0 && r.shelf?.length) inv = r.shelf.map((id) => itemFromEntity(id, profileId)).filter((x): x is InventoryItem => !!x);
  return { inventory: inv, allergies: r.allergies ?? "", flags: r.flags ?? {}, journal: r.journal ?? [], visit: r.visit, schedules: r.schedules ?? [], doseLog: r.doseLog ?? [] };
}
function itemFromEntity(entityId: string, profileId: string, synthetic = false): InventoryItem | null {
  const e = ENTITIES.find((x) => x.id === entityId);
  if (!e) return null;
  const kind = e.kind === "drug" ? "medication" : e.kind === "herb" ? "herb" : "supplement";
  return { id: newProfileId(), profileId, entityId, name: e.names.hu, kind, quantity: 1, unit: "db", synthetic };
}

const ICONS: Record<string, string> = { command: "☉", search: "⌕", journal: "☽", pharmacy: "⚗", visit: "✎", schedule: "◔", shield: "⛨", herbarium: "❦", pharmavault: "℞", symptoms: "✚", backup: "⇅", admin: "⚙", settings: "☰" };

function Sigil({ size = 44 }: { size?: number }) {
  return (
    <svg className="sigil" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F2D56B" /><stop offset="1" stopColor="#00E5C3" /></linearGradient></defs>
      <circle cx="32" cy="32" r="29" fill="none" stroke="url(#sg)" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="22" fill="none" stroke="url(#sg)" strokeWidth=".8" strokeDasharray="2 3" className="spin" />
      <path d="M32 9 L53 45 H11 Z" fill="none" stroke="url(#sg)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M32 55 L11 19 H53 Z" fill="none" stroke="url(#sg)" strokeWidth="1" strokeLinejoin="round" opacity=".55" />
      <circle cx="32" cy="32" r="3.2" fill="url(#sg)" />
    </svg>
  );
}

export function App() {
  const [lang, setLang] = useLocal<Lang>("an.lang", "hu");
  const [theme, setTheme] = useLocal("an.theme", "dark");
  const [motion, setMotion] = useLocal("an.motion", "on");
  const [vault, setVault] = useState<UnlockedVault<UserData> | null>(null);
  const [profile, setProfile] = useState<ProfileMeta | null>(null);
  const [page, setPage] = useState<Page>("command");
  const [jumpQ, setJumpQ] = useState("");
  const [idleMin, setIdleMin] = useLocal<number>("an.idleMin", 5);
  const [lockedNote, setLockedNote] = useState(false);
  const t = dict(lang);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = motion;
    document.documentElement.lang = lang;
  }, [theme, motion, lang]);
  const dataErrors = useMemo(() => validateRules(RULES, ENTITIES), []);

  // Automatikus időzár: tétlenség után a kulcs kikerül a memóriából. (A teszt-felülírás: localStorage "an.idleMs".)
  const unlocked = vault !== null;
  useEffect(() => {
    if (!unlocked) return;
    const override = Number(localStorage.getItem("an.idleMs"));
    const ms = override > 0 ? override : idleMin * 60_000;
    if (!(ms > 0)) return;
    let timer = window.setTimeout(lock, ms);
    function lock() { setVault(null); setProfile(null); setLockedNote(true); }
    const reset = () => { window.clearTimeout(timer); timer = window.setTimeout(lock, ms); };
    const evs = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    evs.forEach((e) => addEventListener(e, reset, { passive: true }));
    return () => { window.clearTimeout(timer); evs.forEach((e) => removeEventListener(e, reset)); };
  }, [unlocked, idleMin]);

  const update = (patch: Partial<UserData>) => {
    if (!vault || !profile) return;
    const next = { ...vault, data: { ...vault.data, ...patch } };
    setVault(next);
    void seal(next).then((s) => localStorage.setItem(vaultKey(profile.id), JSON.stringify(s)));
  };

  if (!vault || !profile) {
    return <Gate lang={lang} lockedNote={lockedNote} onUnlocked={(v, p) => { setLockedNote(false); setVault({ ...v, data: normalize(v.data, p.id) }); setProfile(p); setPage("command"); }} />;
  }
  const data = vault.data;
  const flags = resolveFlags(data.flags);
  const shelfEntities = [...new Set(data.inventory.map((i) => i.entityId).filter((x): x is string => !!x))]
    .map((id) => ENTITIES.find((e) => e.id === id)).filter((e): e is Entity => !!e);
  const addEntity = (entityId: string) => { const it = itemFromEntity(entityId, profile.id); if (it) update({ inventory: [...data.inventory, it] }); };
  const onShelf = (entityId?: string) => !!entityId && data.inventory.some((i) => i.entityId === entityId);
  const go = (p: Page, q = "") => { setJumpQ(q); setPage(p); };

  const nav: [Page, string][] = [["command", t.command], ["search", t.search], ["journal", t.journal], ["pharmacy", t.pharmacy], ["schedule", lang === "hu" ? "Ütemező" : "Schedule"], ["visit", lang === "hu" ? "Orvosi vizit" : "Doctor Visit"], ["shield", t.shield], ["herbarium", t.herbarium], ["pharmavault", t.pharmavault], ["symptoms", t.symptoms], ["backup", t.backup], ["admin", t.admin], ["settings", t.settings]];
  const restricted = (flag: string, body: JSX.Element) =>
    isEnabled(flags, flag) ? <><div className="warn" role="note">{t.eduOnly}</div>{body}</> : <div className="warn" role="alert">{t.restricted}</div>;

  return (
    <div className="app">
      <nav aria-label="Modules">
        <div className="brand"><Sigil size={40} /><div><h1>ALCHEMIA NEXUS</h1><p className="tag">{t.profile}: {profile.label}</p></div></div>
        {nav.map(([p, label]) => <button key={p} aria-current={page === p ? "page" : undefined} onClick={() => go(p)}><span className="ico" aria-hidden="true">{ICONS[p]}</span>{label}</button>)}
        <button className="lockbtn" onClick={() => { setVault(null); setProfile(null); }}><span className="ico" aria-hidden="true">🔒</span>{t.lock} / {t.switchProfile}</button>
      </nav>
      <main>
        {isEnabled(flags, "safety.emergencyBanner") && <div className="warn sos" role="alert"><strong>⚠ </strong>{t.emergency}</div>}
        {dataErrors.length > 0 && <div className="warn" role="alert">Adatvalidációs hiba: {dataErrors.join("; ")}</div>}

        {page === "command" && <CommandPage lang={lang} data={data} flags={flags} go={go} />}
        {page === "search" && <SearchPage lang={lang} initialQ={jumpQ} go={go} />}
        {page === "journal" && <JournalPage lang={lang} profileId={profile.id} data={data} update={update} />}
        {page === "pharmacy" && <PharmacyPage lang={lang} profileId={profile.id} data={data} update={update} />}
        {page === "shield" && restricted("clinical.interactionShield", (
          <section aria-labelledby="h-sh">
            <h2 id="h-sh">{t.shield}</h2>
            <label>{t.allergies}<br /><input value={data.allergies} onChange={(e) => update({ allergies: e.target.value })} style={{ width: "100%" }} /></label>
            {shelfEntities.length < 2 ? <p className="tag">{t.need2}</p> : <ShieldResult lang={lang} items={shelfEntities} allergyText={data.allergies} />}
          </section>))}
        {page === "herbarium" && <HerbariumPage lang={lang} initialQ={jumpQ} onShelf={onShelf} add={addEntity} />}
        {page === "pharmavault" && <PharmaPage lang={lang} initialQ={jumpQ} onShelf={onShelf} add={addEntity} />}
        {page === "symptoms" && restricted("clinical.symptomExplorer", <SymptomPage lang={lang} />)}
        {page === "schedule" && <SchedulePage lang={lang} profileId={profile.id} data={data} update={update} />}
        {page === "visit" && <VisitPage lang={lang} data={data} update={update} />}
        {page === "backup" && <BackupPage lang={lang} vault={vault} profile={profile} onVault={setVault} />}
        {page === "admin" && <AdminPage lang={lang} data={data} update={update} />}
        {page === "settings" && (
          <section aria-labelledby="h-set">
            <h2 id="h-set">{t.settings}</h2>
            <div className="card">
              <p><label>{t.lang}: <select value={lang} onChange={(e) => setLang(e.target.value as Lang)}><option value="hu">Magyar</option><option value="en">English</option></select></label></p>
              <p><label>{t.theme}: <select value={theme} onChange={(e) => setTheme(e.target.value)}><option value="dark">Dark</option><option value="light">Light</option><option value="contrast">High contrast</option></select></label></p>
              <p><label>{t.idleLock}: <select value={idleMin} onChange={(e) => setIdleMin(Number(e.target.value))}>
                <option value={1}>1 {t.idleMin}</option><option value={5}>5 {t.idleMin}</option><option value={15}>15 {t.idleMin}</option><option value={0}>{t.idleOff}</option></select></label></p>
              <p><label>{t.motion}: <select value={motion} onChange={(e) => setMotion(e.target.value)}><option value="on">On</option><option value="off">Off</option></select></label></p>
            </div>
            <div className="card"><button className="btn danger" onClick={() => {
              if (!confirm(t.wipeConfirm)) return;
              localStorage.removeItem(vaultKey(profile.id));
              saveProfiles(listProfiles().filter((p) => p.id !== profile.id));
              setVault(null); setProfile(null);
            }}>{t.wipe}</button></div>
          </section>
        )}
      </main>
    </div>
  );
}

function Gate({ lang, lockedNote, onUnlocked }: { lang: Lang; lockedNote: boolean; onUnlocked: (v: UnlockedVault<UserData>, p: ProfileMeta) => void }) {
  const t = dict(lang);
  const [profiles, setProfiles] = useState<ProfileMeta[]>(() => listProfiles());
  const [creating, setCreating] = useState(profiles.length === 0);
  const [sel, setSel] = useState(profiles[0]?.id ?? "");
  const [label, setLabel] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [withDemo, setWithDemo] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (creating && pw.length < MIN_PASSPHRASE_LENGTH) return setErr(t.tooShort!);
    if (creating && pw !== pw2) return setErr(t.mismatch!);
    setBusy(true);
    try {
      if (creating) {
        const meta = { id: newProfileId(), label: label.trim() || `Profil ${profiles.length + 1}` };
        const initial: UserData = withDemo
          ? { inventory: demoInventory(meta.id), allergies: "", flags: { "clinical.interactionShield": true, "clinical.symptomExplorer": true }, journal: demoJournal(meta.id), schedules: demoSchedules(meta.id), doseLog: [] }
          : { inventory: [], allergies: "", flags: {}, journal: [] };
        const v = await createVault<UserData>(pw, initial);
        localStorage.setItem(vaultKey(meta.id), JSON.stringify(await seal(v)));
        const list = [...profiles, meta]; saveProfiles(list); setProfiles(list);
        onUnlocked(v, meta);
      } else {
        const meta = profiles.find((p) => p.id === sel)!;
        const raw = localStorage.getItem(vaultKey(meta.id));
        if (!raw) throw new Error("missing");
        onUnlocked(await openVault<UserData>(pw, JSON.parse(raw) as SealedVault), meta);
      }
    } catch { setErr(t.wrong!); } finally { setBusy(false); }
  };
  return (
    <main className="gate">
      <div className="hero"><Sigil size={96} /><h1>ALCHEMIA NEXUS</h1><p className="tagline">{lang === "hu" ? "Személyes egészség-operációs rendszer · helyi, titkosított, bizonyíték-alapú" : "Personal health OS · local, encrypted, evidence-first"}</p></div>
      <form className="card gatecard" onSubmit={submit}>
        {lockedNote && <div className="warn" role="status">{t.locked}</div>}
        <p className="lead">{creating ? t.gateNew : t.gateOpen}</p>
        {!creating && (
          <p><label>{t.profiles}<br />
            <select value={sel} onChange={(e) => setSel(e.target.value)}>{profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label></p>
        )}
        {creating && <p><label>{t.label}<br /><input value={label} onChange={(e) => setLabel(e.target.value)} style={{ width: "100%" }} /></label></p>}
        <p><label>{t.pass}<br /><input type="password" autoComplete={creating ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} /></label></p>
        {creating && <p><label>{t.pass2}<br /><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label></p>}
        {creating && <label className="check"><input type="checkbox" checked={withDemo} onChange={(e) => setWithDemo(e.target.checked)} /> <span>{lang === "hu" ? "Indulás DEMO mintaadatokkal (szintetikus, törölhető; az oktatási funkciók bekapcsolva)" : "Start with DEMO sample data (synthetic, removable; educational features on)"}</span></label>}
        {err && <div className="warn" role="alert">{err}</div>}
        <button className="btn" type="submit" disabled={busy}>{busy ? t.busy : creating ? t.create : t.unlock}</button>{" "}
        {profiles.length > 0 && <button className="btn" type="button" onClick={() => { setCreating(!creating); setErr(""); setPw(""); setPw2(""); }}>{creating ? t.unlock : t.newProfile}</button>}
      </form>
    </main>
  );
}

function CommandPage({ lang, data, flags, go }: { lang: Lang; data: UserData; flags: FlagState; go: (p: Page) => void }) {
  const t = dict(lang);
  const now = new Date();
  const st = data.inventory.map((i) => expiryStatus(i, now));
  const bad = st.filter((s) => s === "expired" || s === "expiring_soon").length;
  const on = (f: string) => isEnabled(flags, f);
  const tiles: { k: string; label: string; to: Page }[] = [
    { k: "pharmacy", label: t.pharmacy, to: "pharmacy" }, { k: "herbarium", label: t.herbarium, to: "herbarium" },
    { k: "pharmavault", label: t.pharmavault, to: "pharmavault" }, { k: "journal", label: t.journal, to: "journal" },
    { k: "shield", label: t.shield, to: "shield" }, { k: "symptoms", label: t.symptoms, to: "symptoms" },
  ];
  return (
    <section aria-labelledby="h-cmd">
      <div className="herobar"><Sigil size={72} /><div><h2 id="h-cmd">{t.command}</h2><p className="tag">{lang === "hu" ? "Oktatási és tájékoztató eszköz – nem helyettesíti az orvost, gyógyszerészt." : "Educational tool – does not replace your doctor or pharmacist."}</p></div></div>
      <div className="stats">
        <div className="stat"><span className="num">{data.inventory.length}</span><span className="lbl">{t.items}</span></div>
        <div className="stat"><span className="num">{bad}</span><span className="lbl">{t.expiring}</span></div>
        <div className="stat"><span className="num">{PLANTS.length}</span><span className="lbl">{t.plant}</span></div>
        <div className="stat"><span className="num">{ENTITIES.length}</span><span className="lbl">{t.ents}</span></div>
        <div className="stat"><span className="num">{RULES.length}</span><span className="lbl">{t.rules}</span></div>
      </div>
      <Reminders lang={lang} data={data} />
      <div className="grid modules">
        {tiles.map((m) => (
          <button key={m.k} className="tile" onClick={() => go(m.to)}>
            <span className="tico" aria-hidden="true">{ICONS[m.k]}</span>
            <span className="tname">{m.label}</span>
            {(m.k === "shield" || m.k === "symptoms") && <span className={"pill " + (on(m.k === "shield" ? "clinical.interactionShield" : "clinical.symptomExplorer") ? "on" : "off")}>{on(m.k === "shield" ? "clinical.interactionShield" : "clinical.symptomExplorer") ? "EDU" : "OFF"}</span>}
          </button>
        ))}
      </div>
      <div className="card"><h3>{t.kb}</h3><p className="tag">{t.status}</p><button className="btn" onClick={() => go("search")}>{t.search}</button> <button className="btn" onClick={() => go("admin")}>{t.admin}</button></div>
    </section>
  );
}

function SearchPage({ lang, initialQ, go }: { lang: Lang; initialQ: string; go: (p: Page, q?: string) => void }) {
  const t = dict(lang);
  const [q, setQ] = useState(initialQ);
  const [domain, setDomain] = useState<"all" | Domain>("all");
  const hits = useMemo(() => searchAll(q, KB, domain === "all" ? {} : { domains: [domain] }), [q, domain]);
  const target = (d: Domain): Page => (d === "plant" ? "herbarium" : d === "ingredient" ? "pharmavault" : "pharmacy");
  return (
    <section aria-labelledby="h-sr">
      <h2 id="h-sr">{t.globalSearch}</h2>
      <label className="sr" htmlFor="gq">{t.gsHint}</label>
      <input id="gq" value={q} placeholder={t.gsHint} onChange={(e) => setQ(e.target.value)} style={{ width: "65%" }} />{" "}
      <label className="sr" htmlFor="gd">{t.domain}</label>
      <select id="gd" value={domain} onChange={(e) => setDomain(e.target.value as "all" | Domain)}>
        <option value="all">{t.all}</option><option value="plant">{t.plant}</option><option value="ingredient">{t.ingredient}</option><option value="entity">{t.entity}</option>
      </select>
      <div aria-live="polite">
        {q && hits.length === 0 && <p className="tag">{t.noData}</p>}
        {hits.map((h) => (
          <div className="card" key={`${h.domain}:${h.id}`}>
            <span className="tag">{h.domain}</span> <strong>{h.title}</strong> {h.subtitle && <span className="tag">{h.subtitle}</span>}
            <p className="tag">{h.matchedOn} · {h.match === "fuzzy" ? `⚠ ${t.matchFuzzy}` : h.match === "exact" ? t.matchExact : h.match}</p>
            <button className="btn" onClick={() => go(target(h.domain), h.title)}>{t.openIt}</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function PharmacyPage({ lang, profileId, data, update }: { lang: Lang; profileId: string; data: UserData; update: (p: Partial<UserData>) => void }) {
  const t = dict(lang);
  const now = new Date();
  const setItem = (id: string, patch: Partial<InventoryItem>) => update({ inventory: data.inventory.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const loadDemo = () => {
    const d = (id: string, expiry?: string): InventoryItem | null => { const it = itemFromEntity(id, profileId, true); return it ? { ...it, expiry, batch: "DEMO-001" } : null; };
    const demo = [d("paracetamol", "2024-01-31"), d("ibuprofen", "2027-06-30"), d("hypericum_perforatum")].filter((x): x is InventoryItem => x !== null);
    update({ inventory: [...data.inventory, ...demo] });
  };
  return (
    <section aria-labelledby="h-ph">
      <h2 id="h-ph">{t.pharmacy}</h2>
      <label className="sr" htmlFor="addsel">{t.add}</label>
      <select id="addsel" value="" onChange={(e) => { const v = e.target.value; const it = v && itemFromEntity(v, profileId); if (it) update({ inventory: [...data.inventory, it] }); }}>
        <option value="">{t.pick}</option>
        {ENTITIES.map((e) => <option key={e.id} value={e.id}>{e.names[lang]} ({e.kind})</option>)}
      </select>{" "}
      <button className="btn" onClick={loadDemo}>{t.demoLoad}</button>
      {data.inventory.length === 0 && <p className="tag">{t.empty}</p>}
      {data.inventory.map((i) => {
        const s = expiryStatus(i, now);
        const label = s === "expired" ? t.expired : s === "expiring_soon" ? t.soon : s === "not_expired" ? t.ok : t.unknownExp;
        return (
          <div className="card" key={i.id}>
            <strong>{i.name}</strong> {i.synthetic && <span className="sev minor">{t.demo}</span>} <span className="tag">{i.kind}</span>
            <p className={s === "expired" ? "warn" : "tag"} role={s === "expired" ? "alert" : undefined}>{label}</p>
            <div className="bar" style={{ justifyContent: "flex-start" }}>
              <label>{t.qty} <input type="number" min={0} value={i.quantity} style={{ width: 90 }} onChange={(e) => setItem(i.id, { quantity: Number(e.target.value) })} /></label>
              <label>{t.expiry} <input type="date" value={i.expiry ?? ""} onChange={(e) => setItem(i.id, { expiry: e.target.value || undefined })} /></label>
              <label>{t.batch} <input value={i.batch ?? ""} style={{ width: 120 }} onChange={(e) => setItem(i.id, { batch: e.target.value || undefined })} /></label>
              <label>{t.storageLoc} <input value={i.storage ?? ""} style={{ width: 140 }} onChange={(e) => setItem(i.id, { storage: e.target.value || undefined })} /></label>
              <button className="btn danger" onClick={() => update({ inventory: data.inventory.filter((x) => x.id !== i.id) })}>{t.remove}</button>
            </div>
          </div>
        );
      })}
      <p className="tag">{t.storage}</p>
    </section>
  );
}

function ShieldResult({ lang, items, allergyText }: { lang: Lang; items: Entity[]; allergyText: string }) {
  const t = dict(lang);
  const allergies = allergyText.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const res = useMemo(() => checkInteractions(items, RULES, { id: "me", allergies, conditions: [] }), [items, allergyText]);
  const nameOf = (id: string) => ENTITIES.find((e) => e.id === id)?.names[lang] ?? id;
  const unknowns = res.findings.filter((f) => f.severity === "unknown");
  return (
    <div aria-live="polite">
      {res.findings.filter((f) => f.severity !== "unknown").map((f, i) => (
        <div className="card" key={i}>
          <span className={`sev ${f.severity}`}>{f.severity}</span> <strong>{f.entities.map(nameOf).join(" + ")}</strong>
          <p>{lang === "hu" ? f.summaryHu : f.summaryEn}</p>
          <p className="tag">{t.ev}: {f.evidence}{f.mechanism ? ` · ${t.mech}: ${f.mechanism}` : ""}{f.verifiedAt ? ` · ${t.verifiedOn}: ${f.verifiedAt}` : ""}{f.jurisdiction ? ` · ${t.jur}: ${f.jurisdiction}` : ""}</p>
          {f.reviewStatus === "unreviewed" && <p className="tag">⚠ {t.unreviewed}</p>}
          {f.sources.length > 0 && <p className="tag">{t.sources}: {f.sources.map((s) => `${s.title}${s.verified ? "" : ` (${t.unverified})`}`).join("; ")}</p>}
          <p className="tag">{t.limits}: {f.limitations}</p>
          <p className="tag">{t.next}: {lang === "hu" ? f.nextStepsHu : f.nextStepsEn}</p>
        </div>
      ))}
      {unknowns.length > 0 && (
        <details className="card unk" open={unknowns.length <= 3}>
          <summary><span className="sev unknown">{t.unknownSev}</span> <strong>{unknowns.length} {lang === "hu" ? "pár: nincs adat az adatbázisban – ez NEM jelenti, hogy a kombináció biztonságos" : "pairs: no data in the database – this does NOT mean the combination is safe"}</strong></summary>
          <ul>{unknowns.map((f, i) => <li key={i}>{f.entities.map(nameOf).join(" + ")}</li>)}</ul>
          <p className="tag">{t.limits}: {unknowns[0]!.limitations}</p>
          <p className="tag">{t.next}: {lang === "hu" ? unknowns[0]!.nextStepsHu : unknowns[0]!.nextStepsEn}</p>
        </details>
      )}
      <div className="warn">{lang === "hu" ? res.disclaimerHu : res.disclaimerEn}</div>
    </div>
  );
}

function HerbariumPage({ lang, initialQ, onShelf, add }: { lang: Lang; initialQ: string; onShelf: (id?: string) => boolean; add: (id: string) => void }) {
  const t = dict(lang);
  const [q, setQ] = useState(initialQ);
  const list = useMemo(() => searchPlants(PLANTS, q), [q]);
  return (
    <section aria-labelledby="h-hb">
      <h2 id="h-hb">{t.herbarium}</h2>
      <div className="warn">{t.notId}</div>
      <label className="sr" htmlFor="pq">{t.plantSearch}</label>
      <input id="pq" value={q} placeholder={t.plantSearch} onChange={(e) => setQ(e.target.value)} style={{ width: "100%" }} />
      <p className="tag">{t.dataHu}</p>
      {list.map((p) => {
        const on = onShelf(p.interactionEntityId);
        return (
          <article className="card" key={p.id} aria-label={p.scientificName}>
            <h3><em>{p.scientificName}</em> <span className="tag">{p.family}</span></h3>
            <p>{(lang === "hu" ? p.names.hu : p.names.en).join(", ")}</p>
            {p.toxicity.level === "high" && <div className="warn" role="alert"><strong>☠ {t.toxHigh}.</strong> {p.toxicity.notes}</div>}
            <p className="tag">{t.parts}: {p.partsUsed.join(", ")} · {t.compounds}: {p.compounds.join(", ")}</p>
            {p.traditionalUses.length > 0 && <p><strong>{t.traditional}:</strong> {p.traditionalUses.join("; ")}</p>}
            {p.evidenceUses.length > 0 && <p><strong>{t.evidenceUses}:</strong> {p.evidenceUses.map((u) => `${u.text} [${u.evidence}]`).join("; ")}</p>}
            {p.toxicity.level !== "high" && <p><strong>{t.toxicity}:</strong> {p.toxicity.level} – {p.toxicity.notes}</p>}
            <p><strong>{t.contra}:</strong> {p.contraindications.join("; ")}</p>
            {p.allergies.length > 0 && <p><strong>{t.allergy}:</strong> {p.allergies.join("; ")}</p>}
            <p className="tag">{!p.taxon && t.taxonMissing} {p.reviewStatus === "unreviewed" && `⚠ ${t.unreviewed}`} · {t.sources}: {p.sources.map((s) => `${s.title}${s.verified ? "" : ` (${t.unverified})`}`).join("; ")}</p>
            {p.interactionEntityId && <button className="btn" disabled={on} onClick={() => add(p.interactionEntityId!)}>{on ? t.onShelf : t.toShelf}</button>}
          </article>
        );
      })}
    </section>
  );
}

function PharmaPage({ lang, initialQ, onShelf, add }: { lang: Lang; initialQ: string; onShelf: (id?: string) => boolean; add: (id: string) => void }) {
  const t = dict(lang);
  const q = initialQ.toLowerCase();
  const list = INGS.filter((i) => !q || [i.names.hu, i.names.en, i.names.inn, ...i.atc].some((s) => s.toLowerCase().includes(q)));
  return (
    <section aria-labelledby="h-pv">
      <h2 id="h-pv">{t.pharmavault}</h2>
      <div className="warn">{t.noProducts}</div>
      {list.map((i) => {
        const on = onShelf(i.interactionEntityId);
        return (
          <article className="card" key={i.id}>
            <strong>{i.names[lang]}</strong> <span className="tag">INN: {i.names.inn} · {t.atc}: {i.atc.join(", ")} · {i.drugClasses.join(", ")}</span>
            <p className="tag">{i.reviewStatus === "unreviewed" && `⚠ ${t.unreviewed}`}</p>
            {i.interactionEntityId && <button className="btn" disabled={on} onClick={() => add(i.interactionEntityId!)}>{on ? t.onShelf : t.toShelf}</button>}
          </article>
        );
      })}
    </section>
  );
}

function SymptomPage({ lang }: { lang: Lang }) {
  const t = dict(lang);
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");
  const res = useMemo(() => (asked ? searchSymptoms(asked, FLAGS_DATA, HU_EMERGENCY) : null), [asked]);
  const j = HU_EMERGENCY;
  return (
    <section aria-labelledby="h-sy">
      <h2 id="h-sy">{t.symptoms}</h2>
      <form onSubmit={(e) => { e.preventDefault(); setAsked(q); }}>
        <label className="sr" htmlFor="sq">{t.sympHint}</label>
        <input id="sq" value={q} placeholder={t.sympHint} onChange={(e) => setQ(e.target.value)} style={{ width: "70%" }} />{" "}
        <button className="btn" type="submit">{t.search}</button>
      </form>
      {res && (
        <div aria-live="assertive">
          {res.matches.length === 0 && <div className="card">{t.noMatch}</div>}
          {res.matches.map(({ rule }) => (
            <div key={rule.id} className={rule.urgency === "emergency" ? "warn" : "card"} role={rule.urgency === "emergency" ? "alert" : undefined}>
              <strong>{rule.urgency === "emergency" ? "🚨 " + t.emergencyTitle : t.urgentTitle}: {lang === "hu" ? rule.titleHu : rule.titleEn}</strong>
              <p>{lang === "hu" ? rule.adviceHu : rule.adviceEn}</p>
              {rule.urgency === "emergency" && <p><strong>{t.callNow}: {j.emergencyNumber}</strong>{j.ambulanceNumber ? ` · ${t.ambulance}: ${j.ambulanceNumber}` : ""}{j.crisisLineHu ? ` · ${t.crisis}: ${j.crisisLineHu}` : ""}</p>}
              {rule.reviewStatus === "unreviewed" && <p className="tag">⚠ {t.unreviewed}</p>}
            </div>
          ))}
          {!j.verified && <p className="tag">{t.numUnverified}</p>}
          <div className="warn">{lang === "hu" ? res.disclaimerHu : res.disclaimerEn}</div>
        </div>
      )}
    </section>
  );
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const localDate = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const localNow = (d: Date) => `${localDate(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

function Reminders({ lang, data }: { lang: Lang; data: UserData }) {
  const hu = lang === "hu";
  const list = useMemo(() => buildReminders(data.inventory, data.schedules ?? [], new Date()), [data.inventory, data.schedules]);
  return (
    <div className="card" aria-labelledby="h-rem">
      <h3 id="h-rem">{hu ? "Emlékeztetők (lejárat, készlet)" : "Reminders (expiry, stock)"}</h3>
      {list.length === 0 ? <p className="tag">{hu ? "Most nincs teendő. (A „nem járt le” nem jelenti, hogy a készítmény biztonságos.)" : "Nothing to do now. (“Not expired” does not mean a product is safe.)"}</p> : (
        <ul className="rem">{list.map((r) => <li key={r.id}><span className={"sev " + (r.kind === "expired" || r.kind === "stock_empty" ? "major" : "moderate")}>{r.kind === "expired" ? (hu ? "lejárt" : "expired") : r.kind === "expiring_soon" ? (hu ? "lejár" : "expiring") : r.kind === "stock_empty" ? (hu ? "elfogyott" : "empty") : (hu ? "fogy" : "low")}</span> {hu ? r.textHu : r.textEn}</li>)}</ul>
      )}
      <p className="tag">{hu ? "A készlet-becslés a megadott mennyiségből és az ütemezésből számolt, nem pontos érték; tartsd naprakészen a mennyiséget." : "Stock estimates come from the quantity and schedule you entered; keep the quantity up to date."}</p>
    </div>
  );
}

function SchedulePage({ lang, profileId, data, update }: { lang: Lang; profileId: string; data: UserData; update: (p: Partial<UserData>) => void }) {
  const hu = lang === "hu";
  const schedules = data.schedules ?? [];
  const log = data.doseLog ?? [];
  const now = new Date();
  const today = localDate(now);
  const nowL = localNow(now);
  const [itemId, setItemId] = useState(data.inventory[0]?.id ?? "");
  const [times, setTimes] = useState("08:00");
  const [days, setDays] = useState<number[]>([]);
  const [start, setStart] = useState(today);
  const [note, setNote] = useState("");
  const [upd, setUpd] = useState("");
  const [errs, setErrs] = useState<string[]>([]);
  const nameOfSch = (id: string) => schedules.find((x) => x.id === id)?.label ?? id;
  const dayNames = hu ? ["V", "H", "K", "Sze", "Cs", "P", "Szo"] : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const occ = occurrencesOn(schedules, today);
  const from = new Date(now); from.setDate(from.getDate() - 6);
  const week = countPeriod(schedules, log, localDate(from), today, nowL);
  const stLabel = (st: string) => ({ taken: hu ? "bevéve" : "taken", skipped: hu ? "kihagyva (általad rögzítve)" : "skipped (recorded by you)", unrecorded: hu ? "nincs rögzítve" : "not recorded", upcoming: hu ? "következik" : "upcoming" } as Record<string, string>)[st]!;

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const item = data.inventory.find((i) => i.id === itemId);
    const sch: Schedule = { id: newProfileId(), profileId, itemId, label: item?.name ?? "?", times: times.split(/[,;\s]+/).filter(Boolean), weekdays: days, startDate: start, active: true, ...(note.trim() ? { note: note.trim() } : {}), ...(upd.trim() ? { unitsPerDose: Number(upd.replace(",", ".")) } : {}) };
    const er = validateSchedule(sch, profileId);
    setErrs(er);
    if (er.length === 0) { update({ schedules: [...schedules, sch] }); setNote(""); }
  };
  const rec = (o: { scheduleId: string; date: string; time: string }, st: "taken" | "skipped") => update({ doseLog: recordDose(log, o, st, profileId, new Date().toISOString()) });

  return (
    <section aria-labelledby="h-sch">
      <h2 id="h-sch">{hu ? "Ütemező" : "Schedule"}</h2>
      <div className="warn" role="note">{hu
        ? "Ez a felhasználó által megadott rend követése. Az eszköz NEM javasol adagot vagy időzítést, és nem minősíti a betartást – az adagolást a kezelőorvos vagy a gyógyszerész határozza meg. Értesítést nem küld: csak megnyitott oldalon látod a teendőket."
        : "This tracks a routine you enter. The tool does NOT suggest doses or timing and does not judge adherence – dosing is set by your doctor or pharmacist. It sends no notifications: you see items only while the page is open."}</div>

      <Reminders lang={lang} data={data} />
      <h3>{hu ? "Mai teendők" : "Today"}</h3>
      {occ.length === 0 ? <p className="tag">{hu ? "Mára nincs beállított időpont." : "Nothing scheduled for today."}</p> : occ.map((o) => {
        const st = stateOf(o, log, nowL);
        return (
          <div className="card row" key={o.scheduleId + o.time}>
            <div><strong>{o.time}</strong> · {nameOfSch(o.scheduleId)} <span className={"sev " + (st === "taken" ? "minor" : st === "unrecorded" ? "moderate" : "unknown")}>{stLabel(st)}</span></div>
            <div className="bar">
              <button className="btn" type="button" onClick={() => rec(o, "taken")}>{hu ? "Bevettem" : "Taken"}</button>
              <button className="btn" type="button" onClick={() => rec(o, "skipped")}>{hu ? "Kihagytam" : "Skipped"}</button>
              {(st === "taken" || st === "skipped") && <button className="btn" type="button" onClick={() => update({ doseLog: log.filter((x) => !(x.scheduleId === o.scheduleId && x.date === o.date && x.time === o.time)) })}>{hu ? "Visszavonás" : "Undo"}</button>}
            </div>
          </div>
        );
      })}

      <h3>{hu ? "Elmúlt 7 nap (darabszám)" : "Last 7 days (counts)"}</h3>
      <div className="stats">
        <div className="stat"><span className="num">{week.planned}</span><span className="lbl">{hu ? "tervezett" : "planned"}</span></div>
        <div className="stat"><span className="num">{week.taken}</span><span className="lbl">{hu ? "bevéve" : "taken"}</span></div>
        <div className="stat"><span className="num">{week.skipped}</span><span className="lbl">{hu ? "kihagyva" : "skipped"}</span></div>
        <div className="stat"><span className="num">{week.unrecorded}</span><span className="lbl">{hu ? "nincs rögzítve" : "not recorded"}</span></div>
      </div>
      <p className="tag">{hu ? "Csak számlálás; nincs értékelés. Ha kérdésed van a rendről, kérdezd a gyógyszerészt vagy orvost." : "Counts only; no assessment. Ask your pharmacist or doctor about your routine."}</p>

      <h3>{hu ? "Új ütemezés" : "New schedule"}</h3>
      {data.inventory.length === 0 ? <p className="tag">{hu ? "Előbb vegyél fel tételt a gyógyszertárban." : "Add an item in the pharmacy first."}</p> : (
        <form className="card" onSubmit={add}>
          <label>{hu ? "Készítmény" : "Item"}<select value={itemId} onChange={(e) => setItemId(e.target.value)}>{data.inventory.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
          <label>{hu ? "Időpontok (HH:MM, vesszővel elválasztva)" : "Times (HH:MM, comma separated)"}<input value={times} onChange={(e) => setTimes(e.target.value)} /></label>
          <fieldset className="days"><legend>{hu ? "Napok (üres = minden nap)" : "Days (none = every day)"}</legend>
            {dayNames.map((n, i) => <label key={i} className="check"><input type="checkbox" checked={days.includes(i)} onChange={(e) => setDays(e.target.checked ? [...days, i] : days.filter((x) => x !== i))} /> <span>{n}</span></label>)}
          </fieldset>
          <label>{hu ? "Kezdődátum" : "Start date"}<input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
          <label>{hu ? "Egység/bevétel (opcionális, csak a készlet-számoláshoz – nem adag)" : "Units per intake (optional, only for stock counting – not a dose)"}<input inputMode="decimal" value={upd} onChange={(e) => setUpd(e.target.value)} /></label>
          <label>{hu ? "Megjegyzés (pl. az orvos utasítása szerint)" : "Note (e.g. as instructed by your doctor)"}<input value={note} onChange={(e) => setNote(e.target.value)} /></label>
          {errs.length > 0 && <div className="warn" role="alert">{errs.join("; ")}</div>}
          <button className="btn" type="submit">{hu ? "Ütemezés mentése" : "Save schedule"}</button>
        </form>
      )}

      {schedules.map((sc) => (
        <div className="card row" key={sc.id}>
          <div><strong>{sc.label}</strong> · {sc.times.join(", ")} · {sc.weekdays.length ? sc.weekdays.map((d) => dayNames[d]).join(" ") : (hu ? "minden nap" : "every day")} <span className="tag">{sc.startDate}{sc.endDate ? " → " + sc.endDate : ""}{sc.note ? " · " + sc.note : ""}</span></div>
          <div className="bar">
            <button className="btn" type="button" onClick={() => update({ schedules: schedules.map((x) => (x.id === sc.id ? { ...x, active: !x.active } : x)) })}>{sc.active ? (hu ? "Szüneteltet" : "Pause") : (hu ? "Újraindít" : "Resume")}</button>
            <button className="btn danger" type="button" onClick={() => update({ schedules: schedules.filter((x) => x.id !== sc.id), doseLog: log.filter((x) => x.scheduleId !== sc.id) })}>{hu ? "Törlés" : "Delete"}</button>
          </div>
        </div>
      ))}
    </section>
  );
}

function VisitPage({ lang, data, update }: { lang: Lang; data: UserData; update: (p: Partial<UserData>) => void }) {
  const hu = lang === "hu";
  const t = dict(lang);
  const v = data.visit ?? { reason: "", questions: "", notes: "" };
  const set = (patch: Partial<typeof v>) => update({ visit: { ...v, ...patch } });
  const src = (x: JournalEntry["source"]) => (x === "user_reported" ? t.srcUser : x === "imported" ? t.srcImp : t.srcAi);
  const latest = useMemo(() => {
    const seen = new Set<string>();
    return [...data.journal].filter((e) => e.kind === "measurement" && e.measurement).sort((a, b) => b.at.localeCompare(a.at))
      .filter((e) => { const k = e.measurement!.type; if (seen.has(k)) return false; seen.add(k); return true; });
  }, [data.journal]);
  const symptoms = [...data.journal].filter((e) => e.kind === "symptom").sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);
  const now = new Date();
  const text = [
    `${hu ? "VIZIT-ÖSSZEFOGLALÓ" : "VISIT SUMMARY"} – ${now.toISOString().slice(0, 10)}`,
    `${hu ? "Vizit oka" : "Reason"}: ${v.reason || "–"}`,
    `${hu ? "Allergiák" : "Allergies"}: ${data.allergies || "–"}`,
    `${hu ? "Szedett készítmények" : "Medications / products"}:`,
    ...data.inventory.map((i) => `- ${i.name} (${i.kind}, ${i.quantity} ${i.unit}${i.synthetic ? ", DEMO" : ""})`),
    `${hu ? "Legutóbbi mérések" : "Latest measurements"}:`,
    ...latest.map((e) => `- ${describeEntry(e)} · ${e.at.slice(0, 10)} · ${src(e.source)}`),
    `${hu ? "Kérdéseim" : "My questions"}:\n${v.questions || "–"}`,
    `${hu ? "Megjegyzések" : "Notes"}:\n${v.notes || "–"}`,
    hu ? "A dokumentumot a felhasználó állította össze; nem orvosi dokumentum, nem diagnózis." : "Compiled by the user; not a medical document, not a diagnosis.",
  ].join("\n");
  const [copied, setCopied] = useState(false);
  return (
    <section aria-labelledby="h-visit" className="visit">
      <h2 id="h-visit">{hu ? "Orvosi vizit" : "Doctor Visit"}</h2>
      <p className="tag noprint">{hu ? "Állítsd össze, mit mutass az orvosnak vagy a gyógyszerésznek. Az adatok forrása jelölve; az eszköz nem értelmez és nem diagnosztizál." : "Prepare what to show your doctor or pharmacist. Sources are labelled; the tool does not interpret or diagnose."}</p>
      <div className="card noprint">
        <label>{hu ? "A vizit oka / fő panaszom" : "Reason for visit / main concern"}<input value={v.reason} onChange={(e) => set({ reason: e.target.value })} /></label>
        <label>{hu ? "Kérdéseim (soronként egy)" : "My questions (one per line)"}<textarea rows={4} value={v.questions} onChange={(e) => set({ questions: e.target.value })} /></label>
        <label>{hu ? "Egyéb megjegyzés" : "Other notes"}<textarea rows={3} value={v.notes} onChange={(e) => set({ notes: e.target.value })} /></label>
        <div className="bar" style={{ justifyContent: "flex-start", marginTop: ".8rem" }}>
          <button className="btn" type="button" onClick={() => window.print()}>{hu ? "Nyomtatás / PDF" : "Print / PDF"}</button>
          <button className="btn" type="button" onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true)); }}>{copied ? (hu ? "Másolva ✓" : "Copied ✓") : (hu ? "Másolás szövegként" : "Copy as text")}</button>
        </div>
      </div>
      <article className="card sheet" aria-label={hu ? "Vizit-összefoglaló" : "Visit summary"}>
        <h3>{hu ? "Vizit-összefoglaló" : "Visit summary"} · {now.toISOString().slice(0, 10)}</h3>
        <p><strong>{hu ? "Vizit oka" : "Reason"}:</strong> {v.reason || "–"}</p>
        <p><strong>{hu ? "Allergiák" : "Allergies"}:</strong> {data.allergies || "–"}</p>
        <h4>{hu ? "Szedett készítmények" : "Medications / products"}</h4>
        {data.inventory.length === 0 ? <p className="tag">{hu ? "Nincs tétel a gyógyszertárban." : "No items in pharmacy."}</p> : (
          <table><thead><tr><th>{hu ? "Név" : "Name"}</th><th>{hu ? "Típus" : "Type"}</th><th>{hu ? "Mennyiség" : "Qty"}</th></tr></thead>
            <tbody>{data.inventory.map((i) => <tr key={i.id}><td>{i.name}{i.synthetic ? " (DEMO)" : ""}</td><td>{i.kind}</td><td>{i.quantity} {i.unit}</td></tr>)}</tbody></table>
        )}
        <p className="tag">{hu ? "A lista a gyógyszertár-készlet; nem tartalmazza az adagolást, azt a kezelőorvos írja elő." : "This is the pharmacy inventory; dosing is not included and is set by your doctor."}</p>
        {(data.schedules ?? []).filter((x) => x.active).length > 0 && <><h4>{hu ? "Általam követett napi rend (saját bevitel)" : "Routine I follow (self-entered)"}</h4><ul>{(data.schedules ?? []).filter((x) => x.active).map((x) => <li key={x.id}>{x.label}: {x.times.join(", ")}{x.note ? ` (${x.note})` : ""}</li>)}</ul></>}
        <h4>{hu ? "Legutóbbi mérések" : "Latest measurements"}</h4>
        {latest.length === 0 ? <p className="tag">–</p> : <ul>{latest.map((e) => <li key={e.id}>{describeEntry(e)} <span className="tag">· {e.at.slice(0, 10)} · {src(e.source)}{e.measurement?.deviceEstimate ? (hu ? " · eszközbecslés" : " · device estimate") : ""}</span></li>)}</ul>}
        {symptoms.length > 0 && <><h4>{hu ? "Legutóbbi tünetjegyzeteim" : "My recent symptom notes"}</h4><ul>{symptoms.map((e) => <li key={e.id}>{e.text} <span className="tag">· {e.at.slice(0, 10)} · {src(e.source)}</span></li>)}</ul></>}
        <h4>{hu ? "Kérdéseim" : "My questions"}</h4>
        {v.questions.trim() ? <ol>{v.questions.split("\n").filter((x) => x.trim()).map((q, i) => <li key={i}>{q}</li>)}</ol> : <p className="tag">–</p>}
        {v.notes.trim() && <><h4>{hu ? "Megjegyzések" : "Notes"}</h4><p style={{ whiteSpace: "pre-wrap" }}>{v.notes}</p></>}
        <p className="tag">{hu ? "A dokumentumot a felhasználó állította össze; nem orvosi dokumentum, nem diagnózis, nem helyettesíti a szakmai értékelést." : "Compiled by the user; not a medical document, not a diagnosis, does not replace professional assessment."}</p>
      </article>
    </section>
  );
}

function describeEntry(e: JournalEntry): string {
  const m = e.measurement!;
  return `${m.type}: ${m.value}${m.value2 !== undefined ? "/" + m.value2 : ""} ${m.unit}`;
}

function BackupPage({ lang, vault, profile, onVault }: { lang: Lang; vault: UnlockedVault<UserData>; profile: ProfileMeta; onVault: (v: UnlockedVault<UserData>) => void }) {
  const t = dict(lang);
  const [msg, setMsg] = useState("");
  const [impPw, setImpPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const download = async () => {
    const blob = new Blob([JSON.stringify(await seal(vault))], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "alchemia-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const restore = async (f: File | undefined) => {
    if (!f) return;
    try {
      const v = await openVault<UserData>(impPw, JSON.parse(await f.text()) as SealedVault);
      const fixed = { ...v, data: normalize(v.data, profile.id) };
      localStorage.setItem(vaultKey(profile.id), JSON.stringify(await seal(fixed)));
      onVault(fixed);
      setMsg(t.done);
    } catch { setMsg(t.wrong); }
  };
  const change = async () => {
    try {
      const v = await createVault<UserData>(newPw, vault.data);
      localStorage.setItem(vaultKey(profile.id), JSON.stringify(await seal(v)));
      onVault(v); setNewPw(""); setMsg(t.done);
    } catch { setMsg(t.tooShort); }
  };
  return (
    <section aria-labelledby="h-bk">
      <h2 id="h-bk">{t.backup}</h2>
      <p className="tag">{t.profile}: {profile.label}</p>
      <div className="card"><button className="btn" onClick={() => void download()}>{t.export}</button></div>
      <div className="card">
        <label>{t.impPass}<br /><input type="password" value={impPw} onChange={(e) => setImpPw(e.target.value)} /></label>{" "}
        <label>{t.import}<br /><input type="file" accept="application/json" onChange={(e) => void restore(e.target.files?.[0])} /></label>
      </div>
      <div className="card">
        <label>{t.newPw}<br /><input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></label>{" "}
        <button className="btn" onClick={() => void change()}>{t.changePw}</button>
      </div>
      {msg && <div className="warn" role="status">{msg}</div>}
    </section>
  );
}

function AdminPage({ lang, data, update }: { lang: Lang; data: UserData; update: (p: Partial<UserData>) => void }) {
  const t = dict(lang);
  const flags = resolveFlags(data.flags);
  return (
    <section aria-labelledby="h-ad">
      <h2 id="h-ad">{t.admin}</h2>
      <div className="card">
        <h3>{t.flagsTitle}</h3>
        {FLAG_DEFS.map((d) => (
          <p key={d.key}>
            <label>
              <input type="checkbox" checked={isEnabled(flags, d.key)} disabled={!!d.mandatory}
                onChange={(e) => update({ flags: { ...data.flags, [d.key]: e.target.checked } })} /> {d.key} – {d.description}
            </label>
            {d.mandatory && <span className="tag"> ({t.mandatory})</span>}
          </p>
        ))}
      </div>
      <div className="card">
        <h3>{t.modules}</h3>
        <p className="tag">{t.modulesNote}</p>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead><tr><th align="left">#</th><th align="left">Modul</th><th align="left">{t.statusCol}</th></tr></thead>
          <tbody>
            {registryJson.modules.map((m) => (
              <tr key={m.id}><td>{m.id.slice(4)}</td><td>{m.name}</td><td className="tag">{m.status} – {m.notes}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const MTYPES: MeasurementType[] = ["blood_pressure", "heart_rate", "weight", "temperature", "spo2", "glucose"];

function Chart({ pts, label }: { pts: Point[]; label: string }) {
  if (pts.length < 2) return null;
  const W = 480, H = 120, P = 8;
  const xs = pts.map((p) => Date.parse(p.at));
  const ys = pts.map((p) => p.value);
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)];
  const X = (x: number) => P + ((x - x0) / (x1 - x0 || 1)) * (W - 2 * P);
  const Y = (y: number) => H - P - ((y - y0) / (y1 - y0 || 1)) * (H - 2 * P);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${X(Date.parse(p.at)).toFixed(1)},${Y(p.value).toFixed(1)}`).join(" ");
  return (
    <svg role="img" aria-label={label} viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", maxWidth: 520 }}>
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" />
      {pts.map((p, i) => <circle key={i} cx={X(Date.parse(p.at))} cy={Y(p.value)} r="3" fill={p.estimate ? "none" : "var(--accent)"} stroke="var(--accent)" />)}
    </svg>
  );
}

function JournalPage({ lang, profileId, data, update }: { lang: Lang; profileId: string; data: UserData; update: (p: Partial<UserData>) => void }) {
  const t = dict(lang);
  const nowLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const [kind, setKind] = useState<JournalEntry["kind"]>("note");
  const [text, setText] = useState("");
  const [at, setAt] = useState(nowLocal());
  const [mtype, setMtype] = useState<MeasurementType>("weight");
  const [value, setValue] = useState("");
  const [value2, setValue2] = useState("");
  const [unit, setUnit] = useState("kg");
  const [device, setDevice] = useState("");
  const [est, setEst] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const [fText, setFText] = useState("");
  const [fKind, setFKind] = useState<"all" | JournalEntry["kind"]>("all");
  const [aType, setAType] = useState<MeasurementType>("weight");
  const srcLabel = (s: JournalEntry["source"]) => (s === "user_reported" ? t.srcUser : s === "imported" ? t.srcImp : t.srcAi);

  const save = (ev: React.FormEvent) => {
    ev.preventDefault();
    const entry: JournalEntry = {
      id: newProfileId(), profileId, at: new Date(at).toISOString(), kind, text, source: "user_reported",
      ...(kind === "measurement" ? { measurement: { type: mtype, value: Number(value), unit, ...(mtype === "blood_pressure" ? { value2: Number(value2) } : {}), ...(device ? { device } : {}), ...(est ? { deviceEstimate: true } : {}) } } : {}),
    };
    const e = validateEntry(entry, profileId);
    setErrs(e);
    if (e.length === 0) { update({ journal: [...data.journal, entry] }); setText(""); setValue(""); setValue2(""); }
  };

  const [lim, setLim] = useState(12);
  const allShown = timeline(data.journal, { text: fText, kinds: fKind === "all" ? undefined : [fKind] });
  const shown = allShown.slice(0, lim);
  const unitFor = (ty: MeasurementType) => UNITS[ty][0]!;
  const pts = series(data.journal, aType, unitFor(aType));
  const roll = rollingAverage(pts, 3);
  const gaps = detectGaps(pts, 7);
  const dups = detectDuplicates(data.journal);
  const stat = describe(pts);

  return (
    <section aria-labelledby="h-jn">
      <h2 id="h-jn">{t.journal}</h2>
      <form className="card" onSubmit={save}>
        <div className="bar" style={{ justifyContent: "flex-start" }}>
          <label>{t.entryKind} <select value={kind} onChange={(e) => setKind(e.target.value as JournalEntry["kind"])}>
            <option value="note">{t.kNote}</option><option value="symptom">{t.kSymptom}</option><option value="measurement">{t.kMeasure}</option></select></label>
          <label>{t.when} <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} /></label>
        </div>
        {kind === "measurement" ? (
          <div className="bar" style={{ justifyContent: "flex-start" }}>
            <label>{t.mType} <select value={mtype} onChange={(e) => { const ty = e.target.value as MeasurementType; setMtype(ty); setUnit(unitFor(ty)); }}>
              {MTYPES.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
            <label>{t.value} <input type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} style={{ width: 100 }} /></label>
            {mtype === "blood_pressure" && <label>{t.value2} <input type="number" step="any" value={value2} onChange={(e) => setValue2(e.target.value)} style={{ width: 100 }} /></label>}
            <label>{t.unitL} <select value={unit} onChange={(e) => setUnit(e.target.value)}>{UNITS[mtype].map((u) => <option key={u}>{u}</option>)}</select></label>
            <label>{t.device} <input value={device} onChange={(e) => setDevice(e.target.value)} style={{ width: 120 }} /></label>
            <label><input type="checkbox" checked={est} onChange={(e) => setEst(e.target.checked)} /> {t.deviceEst}</label>
          </div>
        ) : (
          <p><label>{t.textL}<br /><input value={text} onChange={(e) => setText(e.target.value)} style={{ width: "100%" }} /></label></p>
        )}
        {errs.length > 0 && <div className="warn" role="alert">{errs.join("; ")}</div>}
        <button className="btn" type="submit">{t.saveEntry}</button>
      </form>

      <div className="card">
        <h3>{t.analysis}</h3>
        <label>{t.mType} <select value={aType} onChange={(e) => setAType(e.target.value as MeasurementType)}>{MTYPES.map((x) => <option key={x} value={x}>{x}</option>)}</select></label>
        <p className="tag">{t.noClass}</p>
        <Chart pts={pts} label={t.chartAlt} />
        {stat && <p>{t.describeL}: n={stat.n} {t.nPoints}, min {stat.min.toFixed(1)}, max {stat.max.toFixed(1)}, {lang === "hu" ? "átlag" : "mean"} {stat.mean.toFixed(1)} {unitFor(aType)}</p>}
        {gaps.length > 0 && <p className="tag">⚠ {t.gaps}: {gaps.map((g) => `${g.from.slice(0, 10)} → ${g.to.slice(0, 10)} (${g.days})`).join("; ")}</p>}
        {dups.length > 0 && <p className="tag">⚠ {t.dups}: {dups.length}</p>}
        {pts.length > 0 && (
          <table style={{ width: "100%" }}><thead><tr><th align="left">{t.when}</th><th align="left">{t.value} ({unitFor(aType)})</th><th align="left">{t.rolling}</th></tr></thead>
            <tbody>{pts.map((p, i) => <tr key={p.at + i}><td>{p.at.slice(0, 16).replace("T", " ")}</td><td>{p.value.toFixed(1)}{p.estimate ? " ≈" : ""}</td><td>{roll[i] === null || roll[i] === undefined ? "–" : roll[i]!.toFixed(1)}</td></tr>)}</tbody></table>
        )}
      </div>

      <div className="bar" style={{ justifyContent: "flex-start" }}>
        <input aria-label={t.filterText} placeholder={t.filterText} value={fText} onChange={(e) => setFText(e.target.value)} />
        <select aria-label={t.entryKind} value={fKind} onChange={(e) => setFKind(e.target.value as "all" | JournalEntry["kind"])}>
          <option value="all">{t.allKinds}</option><option value="note">{t.kNote}</option><option value="symptom">{t.kSymptom}</option><option value="measurement">{t.kMeasure}</option></select>
      </div>
      {allShown.length === 0 && <p className="tag">{t.jNone}</p>}
      {shown.map((e) => (
        <div className="card" key={e.id}>
          <span className="tag">{e.at.slice(0, 16).replace("T", " ")} · {e.kind} · {srcLabel(e.source)}</span>
          <p>{e.kind === "measurement" && e.measurement ? `${e.measurement.type}: ${e.measurement.value}${e.measurement.value2 !== undefined ? "/" + e.measurement.value2 : ""} ${e.measurement.unit}${e.measurement.deviceEstimate ? " ≈ (" + t.deviceEst + ")" : ""}${e.measurement.device ? " · " + e.measurement.device : ""}` : e.text}</p>
          <button className="btn danger" onClick={() => update({ journal: data.journal.filter((x) => x.id !== e.id) })}>{t.remove}</button>
        </div>
      ))}
      {allShown.length > lim && <button className="btn" type="button" onClick={() => setLim(lim + 20)}>{lang === "hu" ? `Továbbiak (${allShown.length - lim})` : `Show more (${allShown.length - lim})`}</button>}
    </section>
  );
}
