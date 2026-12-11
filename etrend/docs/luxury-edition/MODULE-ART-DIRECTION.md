# Modul-művészeti irány (megvalósult állapot)

A modul-anyagot a `<html data-mod>` adja (`js/ui/app.js` `MODULE_OF`), a CSS a `--mod` tokenen át használja (`src/css/80-luxury.css`). A szemantikus színek (siker/hiba/figyelmeztetés) függetlenek.

| Modul (route) | `data-mod` | Akcentus | Megvalósítva |
|---|---|---|---|
| Kezdőlap `#/` | home | arany | márványos fejléc-sáv, teljes szélességű hero (fotó + elefántcsont serif cím, sötét átmenet), étel az első képernyőn |
| Receptek `#/receptek` | recipes | zsálya #A7C6A0 | kétoszlopos keretes kártyák, arany hajszál ráhúzáskor, konyha-csempék |
| Receptoldal `#/recept/…` | recipes | zsálya + erdő CTA | erdőzöld „Főzés indítása”, arany hajszál |
| AI-séf `#/ai` | ai | réz #B77A50 | réz helyi fény; teljes chat-/kártyaelrendezés még hátra |
| Bár `#/bar` | bar | borostyán #D49B55 | borostyán fény; portré-kártyák még hátra |
| Tervező, Konyha, Készlet, Lista | planner/kitchen | smaragd / zsálya | helyi fény (token); modul-specifikus elrendezés még hátra |
| Párkapcsolati est | date | burgundi | token |
| Élmények/Party/Pro/Profil | experience/party/pro/profile | arany | token |

Állapotjelölés: lásd `TRACKER.json`. „Token” = csak a szín-/fényréteg kész, az elrendezés nem.
