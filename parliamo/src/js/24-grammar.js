/* ============ GRAMMAR ============ */
function tbl(head, rows, emCol) {
  return `<div class="tbl-wrap"><table><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${i === 0 ? "muted" : emCol && i >= emCol ? "em" : ""}">${c}</td>`).join("")}</tr>`).join("")}</table></div>`;
}
function renderGrammar() {
  withExtra("grammar", renderGrammarNow);
}
const lessonNotes = () =>
  LESSONS.map(L => [
    `${esc(L.t)} <span class="small muted" style="font-family:var(--body)">· ${esc(L.hu)} · ${L.level}</span>`,
    L.notes.map(n => `<p>${n}</p>`).join("")
  ]);
function renderGrammarNow() {
  if (XT.gram.length) return renderHandbook();
  if (lang() !== "it")
    return grammarPage(
      LESSONS.map(L => [
        `${esc(L.t)} <span class="small muted" style="font-family:var(--body)">· ${esc(L.hu)} · ${L.level}</span>`,
        L.notes.map(n => `<p>${n}</p>`).join("")
      ]),
      "Az összes lecke nyelvtani magyarázata egy helyen."
    );
  return renderGrammarIt();
}
function renderGrammarIt(pre) {
  const V = n => VERBS.find(v => v.inf === n);
  const conj = names =>
    tbl(
      ["", ...names],
      PRON.map((p, i) => [p, ...names.map(n => V(n).pres[i])])
    );
  const sections = [
    [
      "Kiejtés",
      `<p>Az olasz írás szinte teljesen kiejtés szerinti. Amit érdemes megjegyezni:</p>${tbl(
        ["Betű", "Kiejtés", "Példa"],
        [
          ["c + e, i", "cs", "<i>cena</i> [csena], <i>ciao</i>"],
          ["c + a, o, u", "k", "<i>casa, come</i>"],
          ["ch", "k", "<i>che</i> [ke], <i>chiesa</i>"],
          ["g + e, i", "dzs", "<i>gelato, giorno</i>"],
          ["gh", "g", "<i>spaghetti</i>"],
          ["gn", "ny", "<i>gnocchi, bagno</i>"],
          ["gli", "lyi", "<i>figlio, famiglia</i>"],
          ["sc + e, i", "s", "<i>pesce</i> [pese], <i>uscire</i>"],
          ["sch", "szk", "<i>schiena</i>"],
          ["s", "sz (néha z)", "<i>sole</i>, <i>casa</i> [káza]"],
          ["z", "dz vagy c", "<i>zero</i> [dzero], <i>pizza</i> [pitca]"],
          ["h", "néma", "<i>ho</i> [o], <i>hanno</i>"]
        ]
      )}<p>A dupla mássalhangzót hosszan ejtsd, mert jelentést különböztet meg: <i>pala</i> (lapát) – <i>palla</i> (labda), <i>caro</i> (drága) – <i>carro</i> (szekér). A hangsúly többnyire az utolsó előtti szótagon van. Ha a végén, ékezet jelzi: <i>città, caffè, perché</i>.</p>`
    ],
    [
      "Névelők",
      `${tbl(
        ["", "Mikor", "Határozott", "Határozatlan", "Többes sz."],
        [
          ["hímnem", "mássalhangzó előtt", "il libro", "un libro", "i libri"],
          ["hímnem", "s+mássalh., z, gn, ps, y", "lo studente", "uno studente", "gli studenti"],
          ["hímnem", "magánhangzó előtt", "l'amico", "un amico", "gli amici"],
          ["nőnem", "mássalhangzó előtt", "la casa", "una casa", "le case"],
          ["nőnem", "magánhangzó előtt", "l'amica", "un'amica", "le amiche"]
        ],
        2
      )}<p>A névelőt a <b>következő szó</b> eleje határozza meg, nem a főnév: <i>lo zio</i>, de <i>il mio zio</i> → valójában <i>mio zio</i>; <i>gli amici</i>, de <i>i nuovi amici</i>.</p>`
    ],
    [
      "Főnevek többes száma",
      `${tbl(
        ["Egyes szám vége", "Többes szám", "Példa"],
        [
          ["-o (hímnem)", "-i", "il libro → i libri"],
          ["-a (nőnem)", "-e", "la casa → le case"],
          ["-e (bármelyik)", "-i", "il pesce → i pesci, la chiave → le chiavi"],
          ["-a (hímnem, görög)", "-i", "il problema → i problemi"],
          ["-ca / -ga", "-che / -ghe", "l'amica → le amiche"],
          ["ékezetes, rövidített, idegen", "nem változik", "la città → le città, il bar → i bar"]
        ]
      )}<p>Rendhagyók: <i>l'uomo → gli uomini, la mano → le mani, l'uovo → le uova, l'amico → gli amici</i> (de <i>il tedesco → i tedeschi</i>).</p>`
    ],
    [
      "Essere és avere",
      `${conj(["essere", "avere"])}<p>Az <b>essere</b> a „lenni”, az <b>avere</b> a „birtokolni”. Az avere sok kifejezésben a magyar „van”-nak felel meg: <i>ho fame</i> (éhes vagyok), <i>ho sete</i> (szomjas vagyok), <i>ho freddo</i> (fázom), <i>ho 30 anni</i> (30 éves vagyok), <i>ho ragione</i> (igazam van).</p>`
    ],
    [
      "Jelen idő: szabályos igék",
      `${conj(["parlare", "prendere", "dormire", "capire"])}<p>A <b>-isc-</b> betoldás csak egyes számban és a loro alakban jelenik meg. Hogy egy -ire ige ilyen-e, azt szóval együtt kell megtanulni: <i>dormire, partire, sentire, aprire</i> nem kap -isc-et, <i>capire, finire, preferire, pulire</i> igen.</p>`
    ],
    [
      "Jelen idő: rendhagyó igék",
      `${conj(["andare", "fare", "venire", "stare"])}${conj(["volere", "potere", "dovere", "sapere"])}${conj(["dire", "uscire", "bere", "dare"])}`
    ],
    [
      "Névelős elöljárók",
      `${tbl(
        ["", "il", "lo", "l'", "la", "i", "gli", "le"],
        PREPS.map(p => [p, ...ARTS.map(a => prepArt(p, a))]),
        1
      )}<p><b>di</b> = -nak a/-nek a, -ból (anyag), <b>a</b> = -ba, -hoz, -n (város), <b>da</b> = -tól, -hoz (személy), <b>in</b> = -ban, -ba (ország, hely), <b>su</b> = -on, -ra. A <i>con</i> és <i>per</i> ma már nem olvad össze: <i>con il treno</i>.</p>`
    ],
    [
      "Birtokos névmások",
      `${tbl(
        ["", "hímnem egyes", "nőnem egyes", "hímnem többes", "nőnem többes"],
        [
          ["enyém", "il mio", "la mia", "i miei", "le mie"],
          ["tiéd", "il tuo", "la tua", "i tuoi", "le tue"],
          ["övé / Öné", "il suo", "la sua", "i suoi", "le sue"],
          ["miénk", "il nostro", "la nostra", "i nostri", "le nostre"],
          ["tiétek", "il vostro", "la vostra", "i vostri", "le vostre"],
          ["övék", "il loro", "la loro", "i loro", "le loro"]
        ]
      )}<p>A birtokos névmás a <b>birtokhoz</b> igazodik, nem a birtokoshoz: <i>la sua casa</i> lehet az ő (férfi) háza is. Egyes számú rokonnév előtt nincs névelő: <i>mia madre, suo fratello</i>, de <i>la loro madre</i>, <i>i miei fratelli</i>.</p>`
    ],
    [
      "Passato prossimo",
      `<p>Képzés: <b>avere / essere</b> jelen ideje + melléknévi igenév (participio).</p>${tbl(
        ["Főnévi igenév", "Participio", "Példa"],
        [
          ["-are", "-ato", "parlare → ho parlato"],
          ["-ere", "-uto", "avere → ho avuto"],
          ["-ire", "-ito", "dormire → ho dormito"]
        ]
      )}${tbl(
        ["Rendhagyó", "Participio"],
        [
          ["fare", "fatto"],
          ["prendere", "preso"],
          ["vedere", "visto"],
          ["dire", "detto"],
          ["scrivere", "scritto"],
          ["leggere", "letto"],
          ["bere", "bevuto"],
          ["essere / stare", "stato"],
          ["venire", "venuto"],
          ["aprire", "aperto"],
          ["mettere", "messo"],
          ["chiudere", "chiuso"]
        ]
      )}<p><b>Essere-vel</b> állnak a mozgást vagy változást jelentő igék (andare, venire, partire, arrivare, tornare, uscire, entrare, nascere, morire), valamint az essere és a stare. Ilyenkor a participio egyezik: <i>Marco è andato, Anna è andata, siamo andati, le ragazze sono andate</i>.</p>`
    ],
    [
      "Tagadás és kérdés",
      `<p>Tagadás: <b>non</b> az ige elé: <i>Non parlo francese.</i> Kettős tagadás kötelező: <i>Non vedo niente</i> (semmit sem látok), <i>Non vado mai</i> (sosem megyek), <i>Non c'è nessuno</i> (nincs ott senki).</p><p>Az eldöntendő kérdés szórendje nem változik, csak a hanglejtés emelkedik: <i>Parli italiano?</i> Kérdőszavak: <i>chi</i> (ki), <i>che cosa</i> (mi), <i>dove</i> (hol), <i>quando</i> (mikor), <i>perché</i> (miért, és a válaszban: mert), <i>come</i> (hogyan), <i>quanto/quanta/quanti/quante</i> (mennyi), <i>quale</i> (melyik).</p>`
    ],
    [
      "Számok",
      `${tbl(
        ["", "", "", ""],
        [
          [0, "zero", 11, "undici"],
          [1, "uno", 12, "dodici"],
          [2, "due", 13, "tredici"],
          [3, "tre", 14, "quattordici"],
          [4, "quattro", 15, "quindici"],
          [5, "cinque", 16, "sedici"],
          [6, "sei", 17, "diciassette"],
          [7, "sette", 18, "diciotto"],
          [8, "otto", 19, "diciannove"],
          [9, "nove", 20, "venti"],
          [10, "dieci", 100, "cento"]
        ].map(r => [r[0], "<b>" + r[1] + "</b>", r[2], "<b>" + r[3] + "</b>"])
      )}<p>Tízesek: trenta, quaranta, cinquanta, sessanta, settanta, ottanta, novanta. Összetett számok egybeírva: <i>trentadue</i> (32), <i>ventuno</i> (21, nem „ventiuno”), <i>quarantotto</i> (48), <i>sessantatré</i> (63). Százasok: <i>duecento, trecento</i>; ezer: <i>mille</i>, kétezer: <i>duemila</i>.</p>`
    ]
  ];
  grammarPage(
    sections,
    pre
      ? "Témánként táblázattal, magyarázattal és gyakorlóval; lent a kiejtés, a ragozás és a névelők összefoglalója."
      : "Az A1–A2 szint nyelvtana magyarázattal és táblázatokkal.",
    pre
  );
}
function grammarPage(sections, intro, pre) {
  view.innerHTML = `<div class="stack"><div><span class="label">${LG().name} kézikönyv</span><h1>Nyelvtan</h1><p class="muted">${intro} Ha elakadsz, kérdezz alul a tanártól.</p></div>
  ${pre || ""}${sections.map(([t, b], i) => `<details class="g" ${i === 0 && !pre ? "open" : ""}><summary>${t}</summary><div class="gb">${b}</div></details>`).join("")}
  <div class="card stack"><div><h3>Kérdezz a tanártól</h3><p class="small muted">Bármilyen nyelvtani vagy szóhasználati kérdés, magyarul. Például: „${LG().ask}”</p></div>
  <textarea id="gq" style="min-height:5rem" placeholder="Írd ide a kérdésed…" aria-label="Kérdés a tanárnak"></textarea><div><button class="btn" id="gask">Kérdezek</button></div><div id="gans" class="prewrap"></div></div></div>`;
  let pending = null;
  $("#gask").onclick = async () => {
    const q = $("#gq").value.trim();
    if (!q) return;
    const out = $("#gans"),
      button = $("#gask");
    if (pending) pending.cancel("stale");
    const job = createAIRequest(() => pending === job && out.isConnected && $("#gans") === out);
    pending = job;
    out.innerHTML = aiRequestBusy("A tanár válaszol…", "gCancel");
    $("#gCancel").onclick = () => job.cancel();
    try {
      const r = await job.text(
        `Te egy tapasztalt ${LG().teacher} vagy, aki magyar anyanyelvű tanulónak válaszol. Válaszolj magyarul, tömören és világosan (legfeljebb 200 szó). Adj 2-4 ${LG().adj} példamondatot magyar fordítással. Ahol segít, hasonlítsd a magyarhoz. Ne használj markdown formázást, csak egyszerű szöveget és sortöréseket.\n\nA tanuló kérdése: ${q}`,
        { modelTier: "default" }
      );
      if (job.current()) out.textContent = String(r.text || "");
    } catch (e) {
      if (job.owns())
        out.innerHTML = `<div class="notice">${esc(e && e.code === "no_ai" ? aiMissing() : aiRequestMessage(e))}</div>`;
    } finally {
      if (pending === job) pending = null;
    }
  };
}
