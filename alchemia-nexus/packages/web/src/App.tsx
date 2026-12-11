import { useEffect, useMemo, useState } from "react";
import {
  checkInteractions, validateRules, createVault, openVault, seal, MIN_PASSPHRASE_LENGTH, HU_EMERGENCY, searchSymptoms, searchPlants, searchAll,
  resolveFlags, isEnabled, expiryStatus, FLAG_DEFS,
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
import { listProfiles, saveProfiles, vaultKey, newProfileId, type ProfileMeta } from "./profiles";

const ENTITIES = entitiesJson as Entity[];
const RULES = rulesJson as InteractionRule[];
const PLANTS = plantsJson as Plant[];
const INGS = ingJson as ActiveIngredient[];
const FLAGS_DATA = flagsJson as RedFlagRule[];
const KB = { plants: PLANTS, ingredients: INGS, entities: ENTITIES };

interface UserData { inventory: InventoryItem[]; allergies: string; flags: Partial<FlagState> }
type Page = "command" | "search" | "pharmacy" | "shield" | "herbarium" | "pharmavault" | "symptoms" | "backup" | "admin" | "settings";

/** Régi (v0.1) formátum átemelése: shelf → inventory. */
function normalize(raw: unknown, profileId: string): UserData {
  const r = (raw ?? {}) as Partial<UserData> & { shelf?: string[] };
  let inv = r.inventory ?? [];
  if (inv.length === 0 && r.shelf?.length) inv = r.shelf.map((id) => itemFromEntity(id, profileId)).filter((x): x is InventoryItem => !!x);
  return { inventory: inv, allergies: r.allergies ?? "", flags: r.flags ?? {} };
}
function itemFromEntity(entityId: string, profileId: string, synthetic = false): InventoryItem | null {
  const e = ENTITIES.find((x) => x.id === entityId);
  if (!e) return null;
  const kind = e.kind === "drug" ? "medication" : e.kind === "herb" ? "herb" : "supplement";
  return { id: newProfileId(), profileId, entityId, name: e.names.hu, kind, quantity: 1, unit: "db", synthetic };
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

  const nav: [Page, string][] = [["command", t.command], ["search", t.search], ["pharmacy", t.pharmacy], ["shield", t.shield], ["herbarium", t.herbarium], ["pharmavault", t.pharmavault], ["symptoms", t.symptoms], ["backup", t.backup], ["admin", t.admin], ["settings", t.settings]];
  const restricted = (flag: string, body: JSX.Element) =>
    isEnabled(flags, flag) ? <><div className="warn" role="note">{t.eduOnly}</div>{body}</> : <div className="warn" role="alert">{t.restricted}</div>;

  return (
    <div className="app">
      <nav aria-label="Modules">
        <h1 style={{ fontSize: "1.2rem" }}>ALCHEMIA NEXUS</h1>
        <p className="tag">{t.profile}: {profile.label}</p>
        {nav.map(([p, label]) => <button key={p} aria-current={page === p ? "page" : undefined} onClick={() => go(p)}>{label}</button>)}
        <button onClick={() => { setVault(null); setProfile(null); }}>🔒 {t.lock} / {t.switchProfile}</button>
      </nav>
      <main>
        {isEnabled(flags, "safety.emergencyBanner") && <div className="warn sos" role="alert"><strong>⚠ </strong>{t.emergency}</div>}
        {dataErrors.length > 0 && <div className="warn" role="alert">Adatvalidációs hiba: {dataErrors.join("; ")}</div>}

        {page === "command" && <CommandPage lang={lang} data={data} flags={flags} go={go} />}
        {page === "search" && <SearchPage lang={lang} initialQ={jumpQ} go={go} />}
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
        const v = await createVault<UserData>(pw, { inventory: [], allergies: "", flags: {} });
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
    <main style={{ margin: "10vh auto" }}>
      <h1>ALCHEMIA NEXUS</h1>
      <form className="card" onSubmit={submit}>
        {lockedNote && <div className="warn" role="status">{t.locked}</div>}
        <p>{creating ? t.gateNew : t.gateOpen}</p>
        {!creating && (
          <p><label>{t.profiles}<br />
            <select value={sel} onChange={(e) => setSel(e.target.value)}>{profiles.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label></p>
        )}
        {creating && <p><label>{t.label}<br /><input value={label} onChange={(e) => setLabel(e.target.value)} style={{ width: "100%" }} /></label></p>}
        <p><label>{t.pass}<br /><input type="password" autoComplete={creating ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} style={{ width: "100%" }} /></label></p>
        {creating && <p><label>{t.pass2}<br /><input type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} style={{ width: "100%" }} /></label></p>}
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
  return (
    <section aria-labelledby="h-cmd">
      <h2 id="h-cmd">{t.command}</h2>
      <div className="grid">
        <div className="card"><h3>{t.items}</h3><p style={{ fontSize: "2rem", margin: 0 }}>{data.inventory.length}</p><button className="btn" onClick={() => go("pharmacy")}>{t.open}</button></div>
        <div className="card"><h3>{t.expiring}</h3><p style={{ fontSize: "2rem", margin: 0 }}>{bad}</p><p className="tag">{t.ok}</p></div>
        <div className="card"><h3>{t.search}</h3><button className="btn" onClick={() => go("search")}>{t.open}</button></div>
        <div className="card"><h3>{t.kb}</h3><p>{RULES.length} {t.rules} · {ENTITIES.length} {t.ents} · {PLANTS.length} {t.plant}</p><p className="tag">{t.status}</p></div>
        <div className="card"><h3>{t.flagsTitle}</h3><p className="tag">Shield: {isEnabled(flags, "clinical.interactionShield") ? "ON (edu)" : "OFF"} · Symptom: {isEnabled(flags, "clinical.symptomExplorer") ? "ON (edu)" : "OFF"}</p><button className="btn" onClick={() => go("admin")}>{t.admin}</button></div>
      </div>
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
  return (
    <div aria-live="polite">
      {res.findings.map((f, i) => (
        <div className="card" key={i}>
          <span className={`sev ${f.severity}`}>{f.severity === "unknown" ? t.unknownSev : f.severity}</span> <strong>{f.entities.map(nameOf).join(" + ")}</strong>
          <p>{lang === "hu" ? f.summaryHu : f.summaryEn}</p>
          <p className="tag">{t.ev}: {f.evidence}{f.mechanism ? ` · ${t.mech}: ${f.mechanism}` : ""}{f.verifiedAt ? ` · ${t.verifiedOn}: ${f.verifiedAt}` : ""}{f.jurisdiction ? ` · ${t.jur}: ${f.jurisdiction}` : ""}</p>
          {f.reviewStatus === "unreviewed" && <p className="tag">⚠ {t.unreviewed}</p>}
          {f.sources.length > 0 && <p className="tag">{t.sources}: {f.sources.map((s) => `${s.title}${s.verified ? "" : ` (${t.unverified})`}`).join("; ")}</p>}
          <p className="tag">{t.limits}: {f.limitations}</p>
          <p className="tag">{t.next}: {lang === "hu" ? f.nextStepsHu : f.nextStepsEn}</p>
        </div>
      ))}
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
