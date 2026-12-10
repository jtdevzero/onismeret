# Élesítési ellenőrzőlista (SPH-0072)

A szerveres funkciók (AI-séf, importálás, szinkron) addig maradnak letiltva, amíg a `data/backend.json` `origin` mezője `null`. Az alábbiak teljesülése után töltsd ki.

1. **Titkok** (`wrangler secret put`): `OPENAI_API_KEY`, `APP_ACCESS_KEY` (legalább 32 véletlen karakter). Soha ne kerüljenek a repóba.
2. **Változók** (`wrangler.toml` / dashboard): `MODEL`, `ALLOWED_ORIGINS` (csak az éles app origin, pl. a GitHub Pages címe), `IMPORT_HOSTS`, `AI_IP_DAILY_LIMIT`, `AI_DAILY_LIMIT`.
3. **Kötések**: `LIMITER` (rate limit), `QUOTA` és `HOUSEHOLDS` Durable Object (a `wrangler.toml` migrációival, `new_classes`). A `namespace_id` helyőrzőt cseréld a saját fiók értékére.
4. **Költséglimit**: állíts költségriasztást a szolgáltatónál; a Worker napi kerete (`AI_DAILY_LIMIT`) a második védvonal.
5. **Megfigyelés**: Workers Logs/Logpush a `{evt:"req"}` sorokra (végpont, státusz, ms; személyes adat nélkül). Riasztás 5xx-arányra.
6. **Füstteszt** a telepített Workeren (a Worker URL-jét és a kulcsot saját környezetből add meg):
   - `GET /v1/status` → `ai`, `sync`, `import` jelzők igazak; nincs hosztlista.
   - `POST /v1/chef` helyes kulccsal → 200; rossz kulccsal → 401; más origin → 403.
   - `PUT/GET /v1/sync` érvényes háztartási tokennel → mentés és visszaolvasás.
   - A napi keret túllépése → 429.
7. Csak ezek után: `data/backend.json` → `{"origin": "https://…"}`, `python3 build.py`, commit.

Állapot: ezt nem tudtam elvégezni (nincs hozzáférésem éles Workerhez és kulcsokhoz). A lista a kézi lépésekre való.
