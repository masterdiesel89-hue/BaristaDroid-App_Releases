# BaristaDroid

Android-App, die beim Umgang mit der Siebträgermaschine hilft. Hier liegen nur die fertige App und die Sammelstelle für anonyme Kaffeewerte, nicht der Quelltext der App.

**[Version 0.14.8 herunterladen](https://raw.githubusercontent.com/masterdiesel89-hue/BaristaDroid-App_Releases/main/BaristaDroid-0.14.8.apk)** (ab Android 8)

Beta-Version: Beim ersten Mal fragt Android, ob dein Browser Apps installieren darf. Ab dann meldet sich die App selbst, wenn es etwas Neues gibt.

Was sich geändert hat, steht in den [Patchnotes](PATCHNOTES.md).

## Dateien

- `version.json`: neueste Fassung mit Prüfsumme und Neuigkeiten. Die App liest diese Datei, wenn sie nach Updates sieht.
- `BaristaDroid-….apk`: die App. Es bleiben die zwei neuesten Fassungen liegen.
- `empfang/` und `wrangler.jsonc`: Sammelstelle für anonyme Kaffeewerte, ein kleiner Cloudflare-Dienst.

## Sammelstelle einrichten

Braucht nur, wer die App herausgibt, und nur einmal. Der kostenlose Tarif reicht.

1. Bei Cloudflare unter „Workers & Pages“ dieses Repository verbinden.
2. „Build command“ leer lassen, als „Deploy command“ `npx wrangler deploy` eintragen und bereitstellen.
3. Die Adresse, die auf `workers.dev` endet, in der App als `SHARE_URL` eintragen (`src/config.ts`).

## Was die Sammelstelle speichert

Nur wenn jemand in der App zustimmt: Kennung von Maschine, Mühle und Bohne aus dem Katalog, Röstgrad, Mahlgrad, Temperatur, Menge, Zeit, Wasserhärte, Sterne und ob ein doppelwandiger Korb im Spiel war. Keine Namen, Notizen, IP-Adressen, Uhrzeiten oder Gerätekennungen. Alle Werte sind für jeden abrufbar.
