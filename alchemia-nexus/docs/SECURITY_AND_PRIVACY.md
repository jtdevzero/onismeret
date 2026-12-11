# Biztonság és adatvédelem – fenyegetésmodell (alapszint)

| Eszköz/érték | Fenyegetés | Védelem ma | Maradék kockázat |
|---|---|---|---|
| Profil-tároló (egészségadat) | Eszközlopás, böngésző-hozzáférés | AES-256-GCM, PBKDF2 600k, nincs nyílt adat a tárolóban (e2e tesztelve) | Gyenge jelszó; a feloldott kulcs a memóriában marad az időzár lejártáig (alap: 5 perc tétlenség, beállítható; e2e tesztelve) |
| Profilok közti szivárgás | Rossz profil megnyitása | Profilonként külön kulcs és tároló (e2e: más jelszó nem nyitja) | Profilcímke nyílt szövegben (R7) |
| Titkosított mentés | Mentésfájl ellopása | Ugyanaz a titkosítás; a fájl nem tartalmaz nyílt adatot | Jelszó elvesztése = adatvesztés |
| Tudásbázis-szabályok | Méreg-adat (poisoning), hibás szabály | Validáció, kötelező forrás, review-állapot, unreviewed jelölés | Review még nincs |
| Függőségek | Supply chain | Lockfile; CI-ben auditálás tervezett | SBOM/scanner még nincs |
| Külső tartalom | Prompt injection | Nincs AI/RAG még | Jövőbeli funkcióknál kötelező |

Nincs analitika, telemetria vagy külső hálózati hívás. Kriptográfiához csak Web Crypto API (nincs saját algoritmus).
Nem megvalósított: PIN/biometria, auditnapló, kulcs-OS-keychain, titkosított profillista.
