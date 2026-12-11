# trmnl-weer

Nederlandse weer-plugin voor **TRMNL** (via zelf-gehoste [Kuroshiro](https://github.com/usetrmnl/kuroshiro)), gevoed door de gratis **Open-Meteo API** (geen API-key nodig, gebruikt automatisch KNMI HARMONIE voor Nederlandse coördinaten).

## Wat wordt getoond (800×480 e-ink)
- **Vandaag**: huidige temperatuur, gevoelstemperatuur, min/max, Nederlandse weeromschrijving + icoon, wind (km/u + windrichting), neerslag, luchtvochtigheid
- **Zon**: zonsopgang en zonsondergang
- **Komende 12 uur**: 6 tijdvakken (elke 2 uur) met icoon, temperatuur en neerslagkans
- **Komende 2 dagen**: Morgen & Overmorgen met icoon, omschrijving, max/min temperatuur, neerslagkans en wind

## Installeren in Kuroshiro

1. Maak in Kuroshiro een nieuwe **Poll Plugin** aan (bijv. *Weer (NL)*) met een refresh interval van `15` minuten.
2. Voeg onder **Field Values** deze velden toe:
   - `location_name` — bijv. `Utrecht` (jouw woonplaats)
   - `latitude` — bijv. `52.0907` (breedtegraad van je huisadres)
   - `longitude` — bijv. `5.1214` (lengtegraad van je huisadres)
3. Voeg onder **Data Sources** een HTTP-bron toe met naam `weather`:
   - **Method**: `GET`
   - **URL**:
     ```
     https://api.open-meteo.com/v1/forecast?latitude={{ latitude }}&longitude={{ longitude }}&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=Europe%2FAmsterdam&forecast_days=3
     ```
   - **JavaScript Transform**: plak de inhoud van [`src/transform.js`](src/transform.js).
4. Plak de inhoud van [`src/full.liquid`](src/full.liquid) in de **`full`** Liquid template van de plugin.
5. Bekijk de live preview in Kuroshiro en wijs de plugin toe aan je TRMNL-device.

## Structuur
- `src/settings.yml` — plugin metadata, polling URL en custom fields
- `src/transform.js` — Kuroshiro Data Source JS transform (Open-Meteo JSON → Nederlands view-model)
- `src/full.liquid` — 800×480 e-ink Liquid template
