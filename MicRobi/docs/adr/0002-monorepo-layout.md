# ADR-0002: Elrendezés a meglévő repón belül

- Kontextus: a prompt 29. pontja szerint a struktúrát a meglévő repóhoz kell igazítani, más projektet nem szabad felülírni.
- Döntés: minden a `MicRobi/` alatt. Egyelőre `apps/web`, `content`, `docs`. A `packages/*`, `services/*`, `apps/{mobile,desktop,admin}` csak akkor jön létre, amikor tényleges kód kerül beléjük (üres mappák megtévesztők). A tiszta logika (`src/core`) szándékosan UI-mentes, hogy később `packages/*`-ba kiemelhető legyen.
- Tartalom: JSON a `content/`-ban, build-időben beimportálva; ugyanez lesz a forrása a későbbi API-nak és a tartalomcsomagoknak.
