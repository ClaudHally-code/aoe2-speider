# AoE2 Speider

Norsk kamphjelper for **Age of Empires II: Definitive Edition**. Velg civs for ditt team og enemies, og få:

- **Kamp:** Team Bonuses, plan for early, mid og late game, hva du bør lage og hva du bør forvente fra enemies
- **Civs:** styrker, svakheter og beste units for hver civ
- **Counter:** hva som slår hva, med dueller regnet ut fra spillets egne tall
- **Upgrades:** hva du kjøper først, i riktig rekkefølge
- **Tier list:** hvilke civs som vinner mest i ranked akkurat nå, per map og ratingnivå

Alt regnes ut fra siste patch-data og oppdateres automatisk.

## Bruk

Åpne nettsiden: **https://claudhally-code.github.io/aoe2-speider/**

- **PC (Chrome/Edge):** klikk installer-ikonet i adressefeltet for å få appen i eget vindu.
- **Mobil:** velg «Legg til på startskjermen» i nettlesermenyen.
- Appen virker også uten nett etter første besøk, og oppdaterer seg selv når det kommer ny versjon.
- Vil du ha alt i én fil: [last ned AoE2-Speider.html](https://claudhally-code.github.io/aoe2-speider/nedlasting/AoE2-Speider.html).

## Slik holdes den oppdatert

En GitHub-jobb kjører hver natt (`.github/workflows/site.yml`):

1. `tools/update_data.py` ser etter ny patch i [SiegeEngineers/aoe2techtree](https://github.com/SiegeEngineers/aoe2techtree) og oppdaterer `app/data`.
2. `tools/collect.py` henter et utvalg ranked-kamper siden siste patch fra spillets offentlige API (`aoe-api.worldsedgelink.com`) og lager tier list-tallene i `app/data/ranks.json`.
3. `tools/build_site.py` bygger nettstedet og publiserer det på GitHub Pages.

Jobben kan også startes manuelt under **Actions → Oppdater og publiser AoE2 Speider → Run workflow**.

## Mapper

| Mappe | Innhold |
|---|---|
| `app/` | Selve appen (HTML, JavaScript og data) |
| `web/` | Det som gjør den til en installerbar nettapp: service worker, manifest, ikoner og skrifter |
| `tools/` | Skript for data, tier list og bygging |

## Opphav

AoE2 Speider er et uoffisielt hobbyverktøy laget under Microsofts [Game Content Usage Rules](https://www.xbox.com/en-US/developers/rules) og er ikke tilknyttet eller støttet av Microsoft. Age of Empires er et varemerke for Microsoft. Tech tree-data fra SiegeEngineers/aoe2techtree. Skriftene Cinzel og IBM Plex Sans er lisensiert under SIL Open Font License.
