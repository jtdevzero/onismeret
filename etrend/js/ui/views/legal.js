// Adatkezelési tájékoztató és impresszum (tervezet). Statikus szöveg, a kód tényleges működését írja le:
// ha változik a tárolás, egy külső link vagy bekötésre kerül a szerver, ezt is frissíteni kell.
import { esc } from '../dom.js';

const todo = (what) => `<mark class="legal-todo">[kitöltendő: ${esc(what)}]</mark>`;
const out = (url, label) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const section = (title, body) => `<section class="panel"><h2>${title}</h2>${body}</section>`;
const list = (items) => `<ul class="legal-list">${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;
const head = (title, lead) => `<header class="head"><div><p class="eyebrow">Jogi információk</p><h1>${title}</h1><p class="lead">${lead}</p></div></header>
  <div class="alert" role="note"><strong>Tervezet – jogi átnézés előtt.</strong> A ${todo('…')} jelölésű adatokat az üzemeltetőnek még meg kell adnia. Állapot: 2026. december 25.</div>`;

const GITHUB_PRIVACY = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';
const GITHUB_PAGES = 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages';

export function viewImprint() {
  const rows = (pairs) => `<dl class="legal-facts">${pairs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  return `<div class="legal">${head('Impresszum', 'A SPARHELT szolgáltatójának és tárhelyszolgáltatójának adatai (2001. évi CVIII. törvény, 4. §).')}
    ${section('Szolgáltató', rows([
      ['Név', todo('név')],
      ['Székhely, telephely, ennek hiányában lakcím', todo('cím')],
      ['E-mail', todo('rendszeresen használt e-mail-cím')],
      ['Egyéb elérhetőség', todo('telefonszám, ha van')],
      ['Nyilvántartó bíróság vagy hatóság', todo('a nyilvántartásba bejegyző szerv, ha van ilyen')],
      ['Nyilvántartási szám', todo('cégjegyzék-, vállalkozói nyilvántartási vagy egyéb szám')],
      ['Adószám', todo('adószám, ha áfaalany')],
      ['Engedélyező hatóság és engedélyszám', todo('csak ha a tevékenység engedélyköteles; különben törölhető')],
      ['Kamara, szakmai képesítés', todo('csak szabályozott szakma esetén; különben törölhető')],
    ]))}
    ${section('Tárhelyszolgáltató', `${rows([
      ['Név', 'GitHub, Inc. (GitHub Pages)'],
      ['Székhely', '88 Colin P Kelly Jr St, San Francisco, CA 94107, Amerikai Egyesült Államok'],
      ['Elérhetőség', `privacy@github.com · ${out('https://support.github.com', 'support.github.com')}`],
    ])}`)}
    ${section('Felhasznált tartalmak', '<p>A katalógusfotók szerzője, licence és forrása a fotó mellett olvasható; az AI-generált illusztrációk jelölve vannak. A tápértékek, árak és allergénjelzések tájékoztató jellegűek, nem orvosi tanácsok.</p>')}
    <p><a href="#/adatkezeles">Adatkezelési tájékoztató</a></p></div>`;
}

export function viewPrivacy() {
  return `<div class="legal">${head('Adatkezelési tájékoztató', 'Mi történik az adataiddal a SPARHELT használata közben (GDPR, (EU) 2016/679 rendelet, 13. cikk).')}
    ${section('Röviden', list([
      'Nincs regisztráció, az alkalmazás nem helyez el sütit (cookie), és nem használ látogatottságmérőt vagy hirdetést.',
      'Amit beírsz (terv, kamra, napló, egészségi beállítások, fotók), a böngésződ tárhelyén marad; az alkalmazás nem küldi el az üzemeltetőnek.',
      'Adat a készülékedről akkor kerül ki, ha betöltöd az oldalt (tárhelyszolgáltató), külső linket nyitsz meg, megosztasz valamit, vagy a hangparancsot használod.',
    ]))}
    ${section('Adatkezelő', `<p>Név: ${todo('név')}<br>Cím: ${todo('cím')}<br>E-mail: ${todo('e-mail-cím')}<br>Adatvédelmi tisztviselő: ${todo('elérhetőség, vagy annak rögzítése, hogy nincs kijelölve')}</p>`)}
    ${section('A készülékeden tárolt adatok', `<p>Az alkalmazás ezeket a böngésződben tárolja, hogy a kért funkciók működjenek:</p>${list([
      '<b>localStorage, etrend.v1:</b> a háztartás tagjainak megadott neve és adagszorzója; testsúly, nem, életkor, magasság, aktivitás, cél; allergének, étrend, egészségi állapot, tiltott alapanyagok; kamra, heti terv, saját receptek, bevásárlólista, étkezési, víz- és súlynapló, kedvencek, értékelések, megjelenési és egyéb beállítások.',
      '<b>localStorage, biztonsági másolatok:</b> etrend.snapshots (legfeljebb 3 korábbi napi állapot), etrend.v1.backup.* (verzióváltáskor vagy sérült mentésnél), etrend.backup (a fájlmentés emlékeztetőjének időpontjai).',
      '<b>localStorage, etrend.timers:</b> a konyhai időzítők neve és lejárata.',
      '<b>IndexedDB, etrend-media:</b> az általad feltöltött étel- és italfotók, átméretezve és újrakódolva.',
      '<b>Gyorsítótár (service worker), etrend-shell-* és etrend-img-*:</b> az alkalmazás fájljai és a megtekintett vagy a heti tervhez előre letöltött képek, az offline működéshez.',
    ])}
    <p>Ezekhez az üzemeltető az alkalmazáson keresztül nem fér hozzá. A böngésző tárhelye a webcímhez (domainhez) tartozik, ezért az ugyanazon a domainen futó más oldalak technikailag szintén elérhetik. Közös használatú készüléken más is láthatja az adatokat.</p>
    <p>Az egészségi beállítások és a napló egészségre vonatkozó adatnak minősülhetnek. Megadásuk önkéntes, az alkalmazás ezek nélkül is használható. A receptszűrés és az ajánlások a készülékeden futnak, joghatással járó automatizált döntés nem születik.</p>
    <p>A tárolás a kért szolgáltatás működéséhez szükséges. Az adatok addig maradnak meg, amíg nem törlöd őket, vagy a böngésző nem törli a tárhelyet. Az alkalmazás kérheti a böngészőt, hogy a tárhelyet tartósan őrizze meg.</p>`)}
    ${section('Tárhelyszolgáltatás és szervernaplók', `<p>Az oldalt a GitHub Pages szolgálja ki (GitHub, Inc.). Az oldal és fájljai letöltésekor a szolgáltató megkapja a kéréshez tartozó technikai adatokat, például az IP-címet, a böngésző azonosítóját, a kért fájlt és az időpontot. A GitHub dokumentációja szerint a GitHub Pages oldalak látogatóinak IP-címét biztonsági célból naplózza (${out(GITHUB_PAGES, 'GitHub Pages dokumentáció')}). Az alkalmazás kódja ezekhez a naplókhoz nem fér hozzá.</p>
    <p><b>Cél:</b> az oldal elérhetővé tétele és védelme. <b>Jogalap:</b> jogos érdek (GDPR 6. cikk (1) bekezdés f) pont). <b>Megőrzés:</b> a GitHub saját szabályai szerint. Az adatok az Európai Gazdasági Térségen kívülre, így az Egyesült Államokba is kerülhetnek; a részletek a ${out(GITHUB_PRIVACY, 'GitHub adatvédelmi nyilatkozatában')} olvashatók. Az adattovábbítás garanciája: ${todo('jogi átnézéskor ellenőrzendő')}.</p>`)}
    ${section('Külső linkek és megosztás', `<p>Az alkalmazás nem ágyaz be külső tartalmat. A következő oldalak csak akkor nyílnak meg, ha rákattintasz; onnantól az adott szolgáltató saját adatkezelési szabályai érvényesek, és megkapja többek között az IP-címedet. A linkek nem küldik el, melyik oldalunkról érkeztél.</p>${list([
      '<b>YouTube:</b> receptvideó vagy videókeresés.',
      '<b>ChatGPT:</b> a „Kép kérése” link a címében átadja az ital nevét, hozzávalóit és a képleírás szövegét.',
      '<b>Boltok keresője</b> (Kifli.hu, Tesco, Auchan; egyes termékeknél Google): a link címében az alapanyag neve szerepel.',
      '<b>GitHub:</b> a „Visszajelzés küldése” egy nyilvános hibajegy űrlapját nyitja meg.',
      '<b>Egyéb:</b> Wikimedia Commons, licencoldalak (Creative Commons, GNU) és az importált receptek forrásoldala.',
    ])}
    <p>A „Megosztás” és a „Másolás” a kiválasztott szöveget (bevásárlólista, heti terv vagy link) a készülék megosztó funkciójának, illetve a vágólapnak adja át; hogy hova kerül, azt te döntöd el.</p>`)}
    ${section('Mikrofon, felolvasás, értesítés', `<p>A mikrofon csak a „Hangparancs” gombra indul, egyetlen parancs erejéig. A beszédfelismerést a böngésző végzi, és a böngészőtől függően a hangfelvételt a böngésző gyártójának szerverén dolgozhatja fel. A felolvasás a böngésző vagy a készülék beszédhangját használja. Az időzítő értesítése csak az engedélyeddel jelenik meg, és a készülékeden keletkezik.</p>`)}
    ${section('Szerveres funkciók (jelenleg nem üzemelnek)', '<p>Az AI-séf, a fotóelemzés, a webes receptimport és a felhőszinkron szervere ebben a verzióban nincs bekötve, ezért ezek nem küldenek adatot. Bekötés előtt ezt a tájékoztatót ki kell egészíteni.</p>')}
    ${section('Ha kapcsolatba lépsz velünk', `<p>Ha e-mailt írsz vagy GitHub-hibajegyet nyitsz, a megadott nevet vagy felhasználónevet, elérhetőséget és az üzenet tartalmát a megkeresés intézésére használjuk. <b>Jogalap:</b> jogos érdek (GDPR 6. cikk (1) bekezdés f) pont). <b>Megőrzés:</b> ${todo('időtartam')}. A GitHub-hibajegy nyilvános: ne írj bele egészségügyi vagy más érzékeny adatot.</p>`)}
    ${section('Törlés és adatmentés', `<p>A <a href="#/profil/mentes">Profil, Mentés és visszaállítás</a> részben a terved és adataid fájlba menthetők (a feltöltött fotók nélkül). A „Minden adat törlése” gomb alaphelyzetbe állítja az alkalmazást és törli a feltöltött fotókat, de <b>a korábbi állapot automatikus pillanatképei és biztonsági másolatai a böngészőben maradhatnak</b>. Teljes törléshez töröld a böngésző beállításaiban a webhely adatait; ez az ugyanazon a domainen futó más oldalak adatait is törli.</p>`)}
    ${section('A jogaid', `<p>Kérheted a rólad kezelt adatokhoz való hozzáférést, azok helyesbítését, törlését, kezelésük korlátozását, tiltakozhatsz a jogos érdeken alapuló adatkezelés ellen, és ahol a GDPR ezt biztosítja, kérheted az adatok hordozhatóságát. Ha egy adatkezelés hozzájáruláson alapul, a hozzájárulás bármikor visszavonható. Kérésedet az adatkezelő fenti e-mail-címére küldheted; egy hónapon belül válaszolunk, amely indokolt esetben két hónappal meghosszabbítható. A csak a készülékeden tárolt adatokat te magad érheted el, módosíthatod és törölheted.</p>
    <p>Panaszt tehetsz a Nemzeti Adatvédelmi és Információszabadság Hatóságnál (NAIH): 1055 Budapest, Falk Miksa utca 9–11.; postacím: 1363 Budapest, Pf. 9.; telefon: +36 1 391 1400; e-mail: ugyfelszolgalat@naih.hu; ${out('https://www.naih.hu', 'naih.hu')}. Bírósághoz is fordulhatsz; a per a lakóhelyed vagy tartózkodási helyed szerinti törvényszék előtt is megindítható.</p>`)}
    <p><a href="#/impresszum">Impresszum</a></p></div>`;
}
