# Verslag: mislukte verversingen 25 tot en met 27 december 2026 en herstel van de livetest

- Datum: 27-12-2026, 08:25 tot 09:00 uur
- Omgeving: Claude (chat met gekoppelde repo), branch `herstel-livetest-proefadres` vanaf `main` (2222998)
- Van / aan: Claude aan Wim
- Vervolg op: geen eerder verslag; eerdere storingen van de bron op 2 en 24 december staan alleen in de chat

## Correcties

Geen.

## Wat er misging

Vijf runs van `Dagelijkse verversing` zijn rood, met twee verschillende oorzaken.

| Run | Start (NL-tijd) | Mislukte stap | Oorzaak | Site bijgewerkt |
|---|---|---|---|---|
| 333 | 25-12 06:45 | bouwen, Berichten ophalen | Bron repository.overheid.nl gaf HTTP 504 na 4 pogingen | nee, oude gegevens bleven staan |
| 342 | 25-12 21:29 | bouwen, Berichten ophalen | Zelfde, HTTP 504 | nee |
| 343 | 26-12 12:10 | live-controleren, Paginatest | Test `test_boxes_are_not_broken_and_the_paper_is_a4` | ja |
| 344 | 26-12 17:50 | live-controleren, Paginatest | Zelfde test | ja |
| 345 | 27-12 04:30 | live-controleren, Paginatest | Zelfde test | ja |

Runs 333 en 342 zijn storingen bij de bron; de code stopte zoals bedoeld en de runs erna (334 tot en met 341)
waren groen. Daar is niets aan gewijzigd.

Runs 343 tot en met 345 hebben de gegevens wel opgehaald en gepubliceerd. Alleen de controle achteraf faalde:

```
AssertionError: Lists differ: [] != ['Publicaties over dit adres']
```

## Oorzaak van de falende livetest

De test verwacht dat het vak "Publicaties over dit adres" in het adresrapport van het proefadres
(Burgemeester van de Mortelplein 118a) als lang vak telt. `site/rapport.js` doet dat bij meer dan vier
berichten (`LANG = 4`). De test zet zelf vier verzonnen berichten in dat vak. Het vijfde en zesde waren twee
echte bekendmakingen over hetzelfde adres: `gmb-2026-523948` (10-11-2026) en `gmb-2026-531851` (13-11-2026).
Het venster voor vergunningen is 42 dagen. Het bericht van 13 november viel op 26 december uit het venster;
daarmee bleven er vier over en was het vak niet meer lang. De app deed dus wat hij moet doen; de test leunde
ongemerkt op de gegevens van de dag.

Nagebootst: met de twee echte berichten uit `site/data/berichten.json` gehaald faalt precies deze ene test,
met dezelfde melding.

## Wat er is gewijzigd

| Bestand | Wijziging |
|---|---|
| `tests/js/adres_smoke.js` | Vijfde verzonnen bericht `test-adres-besluit` over het proefadres, zodat het vak lang is ongeacht de gegevens van de dag |
| `tests/test_site.py` | Verwachting van de groep "Dit adres" bijgewerkt met dat bericht; regel commentaar bij de test |

Niets aan de app, aan `signalen/` of aan een workflow.

## Getest

- `tests.test_site.InDeBrowser` zonder de twee echte berichten (de toestand van de live site nu): 93 tests, groen.
- `tests.test_site.InDeBrowser` en `tests.test_video.Droogloop` met de gegevens uit de repo (met de echte berichten): 96 tests, groen.
- `python -m unittest discover tests`: groen.

## Niet gecontroleerd

- De test tegen de echte live site: die host is vanuit deze omgeving niet bereikbaar. Dat gebeurt pas in de
  eerste verversing na het samenvoegen; die run moet Wim afwachten.
- Of de bron (repository.overheid.nl) de komende dagen stabiel is.
- Of er nog andere tests ongemerkt op de gegevens van de dag leunen; alleen deze ene is onderzocht.

## Buiten dit verslag

- Een storing bij de bron en een echte fout geven in Actions allebei een rood kruis. Een voorstel om dat te
  onderscheiden raakt `signalen/update.py` en mogelijk de workflow en is niet gedaan; Wim beslist.
- Samenvoegen niet vlak voor een slot: zondag alleen 12:10 uur; werkdagen 06:45, 09:35, 10:20, 12:10 en 16:10 uur.
