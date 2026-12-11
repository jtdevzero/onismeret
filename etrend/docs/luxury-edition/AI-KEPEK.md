# AI-generált étel- és italképek

A [SPARHELT Fotóstúdió](../PHOTO-STUDIO.md) az egyetlen képgenerálási és importfolyamat. Natív ChatGPT-képet, magyar képleírást, receptlenyomatot és jóváhagyható PR-t használ. Az új képek eredete `img.origin: "ai-generated"`; a felület a korábbi `img.ai: true` jelölést is felismeri. Egyik sem Wikimedia Commons-fotó.

Az [IMAGE-QUEUE.csv](IMAGE-QUEUE.csv) a dizájntervezés prioritási pillanatképe. Munkára a `photo-studio.py queue` aktuális listája alkalmas: kiszűri a már képes rekordokat és a foglalt fájlneveket. A régi `ai_images.py import` le van tiltva, hogy ne írhasson felül meglévő képeket.
