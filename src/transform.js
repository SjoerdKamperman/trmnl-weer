/**
 * Kuroshiro Data Source Transform — Open-Meteo -> Dutch Weather (trmnl-weer)
 *
 * Expects Open-Meteo JSON response from:
 * https://api.open-meteo.com/v1/forecast?latitude=...&longitude=...&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_direction_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max&timezone=Europe%2FAmsterdam&forecast_days=3
 */
function transform(input) {
  const DAYS_NL = ["Zo", "Ma", "Di", "Wo", "Do", "Vr", "Za"];
  const MONTHS_NL = [
    "jan", "feb", "mrt", "apr", "mei", "jun",
    "jul", "aug", "sep", "okt", "nov", "dec",
  ];
  const COMPASS_NL = ["N", "NO", "O", "ZO", "Z", "ZW", "W", "NW"];

  function wmoToDutch(code, isDay = 1) {
    const map = {
      0: { label: isDay ? "Helder" : "Heldere nacht", icon: isDay ? "sun" : "moon" },
      1: { label: "Licht bewolkt", icon: isDay ? "partly-cloudy" : "moon" },
      2: { label: "Half bewolkt", icon: "partly-cloudy" },
      3: { label: "Bewolkt", icon: "cloud" },
      45: { label: "Mist", icon: "fog" },
      48: { label: "Rijpmist", icon: "fog" },
      51: { label: "Lichte motregen", icon: "drizzle" },
      53: { label: "Motregen", icon: "drizzle" },
      55: { label: "Dichte motregen", icon: "drizzle" },
      56: { label: "Ijzel", icon: "drizzle" },
      57: { label: "Zware ijzel", icon: "drizzle" },
      61: { label: "Lichte regen", icon: "rain" },
      63: { label: "Regen", icon: "rain" },
      65: { label: "Zware regen", icon: "rain" },
      66: { label: "Aanvriezende regen", icon: "rain" },
      67: { label: "Zware ijzelregen", icon: "rain" },
      71: { label: "Lichte sneeuw", icon: "snow" },
      73: { label: "Sneeuw", icon: "snow" },
      75: { label: "Zware sneeuw", icon: "snow" },
      77: { label: "Sneeuwkorrels", icon: "snow" },
      80: { label: "Lichte buien", icon: "rain" },
      81: { label: "Regenbuien", icon: "rain" },
      82: { label: "Zware buien", icon: "rain" },
      85: { label: "Sneeuwbuien", icon: "snow" },
      86: { label: "Zware sneeuwbuien", icon: "snow" },
      95: { label: "Onweer", icon: "storm" },
      96: { label: "Onweer met hagel", icon: "storm" },
      99: { label: "Zwaar onweer", icon: "storm" },
    };
    return map[code] || { label: "Onbekend", icon: "cloud" };
  }

  function windDir(deg) {
    if (deg === null || deg === undefined) return "";
    return COMPASS_NL[Math.round(deg / 45) % 8];
  }

  function round(val) {
    return val === null || val === undefined ? 0 : Math.round(val);
  }

  function formatTime(iso) {
    if (!iso) return "--:--";
    const parts = iso.split("T");
    return parts[1] ? parts[1].slice(0, 5) : "--:--";
  }

  function formatDateNL(dateStr) {
    const [y, m, d] = dateStr.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return `${DAYS_NL[dt.getDay()]} ${d} ${MONTHS_NL[m - 1]}`;
  }

  const cur = input.current || {};
  const hourly = input.hourly || {};
  const daily = input.daily || {};

  const curWmo = wmoToDutch(cur.weather_code, cur.is_day);
  const currentTimeStr = cur.time || "";
  const currentHourPrefix = currentTimeStr.slice(0, 13); // "YYYY-MM-DDTHH"

  // Find starting index in hourly array (next hour after current)
  const times = hourly.time || [];
  let startIdx = times.findIndex((t) => t.slice(0, 13) === currentHourPrefix);
  if (startIdx === -1) startIdx = 0;

  // Next 12 hours in 6 x 2-hour slots (+2u, +4u, +6u, +8u, +10u, +12u)
  const next12h = [];
  for (let step = 2; step <= 12; step += 2) {
    const i = startIdx + step;
    if (i >= times.length) break;
    const hourNum = Number(times[i].slice(11, 13));
    const isDaySlot = hourNum >= 7 && hourNum < 21 ? 1 : 0;
    const wmo = wmoToDutch(hourly.weather_code[i], isDaySlot);
    next12h.push({
      time: formatTime(times[i]),
      temp: round(hourly.temperature_2m[i]),
      precip_prob: round(hourly.precipitation_probability[i]),
      precip_mm: Number((hourly.precipitation[i] || 0).toFixed(1)),
      wind_kmh: round(hourly.wind_speed_10m[i]),
      label: wmo.label,
      icon: wmo.icon,
    });
  }

  // Today's summary (daily index 0)
  const today = {
    date_label: daily.time && daily.time[0] ? formatDateNL(daily.time[0]) : "",
    temp_min: daily.temperature_2m_min ? round(daily.temperature_2m_min[0]) : 0,
    temp_max: daily.temperature_2m_max ? round(daily.temperature_2m_max[0]) : 0,
    sunrise: daily.sunrise ? formatTime(daily.sunrise[0]) : "--:--",
    sunset: daily.sunset ? formatTime(daily.sunset[0]) : "--:--",
    precip_prob: daily.precipitation_probability_max ? round(daily.precipitation_probability_max[0]) : 0,
    precip_mm: daily.precipitation_sum ? Number((daily.precipitation_sum[0] || 0).toFixed(1)) : 0,
  };

  // Next 2 days (daily index 1 and 2)
  const relativeNames = ["Morgen", "Overmorgen"];
  const nextDays = [];
  for (let idx = 1; idx <= 2; idx++) {
    if (!daily.time || !daily.time[idx]) break;
    const wmo = wmoToDutch(daily.weather_code[idx], 1);
    nextDays.push({
      day_label: relativeNames[idx - 1],
      date_label: formatDateNL(daily.time[idx]),
      temp_min: round(daily.temperature_2m_min[idx]),
      temp_max: round(daily.temperature_2m_max[idx]),
      precip_prob: round(daily.precipitation_probability_max[idx]),
      precip_mm: Number((daily.precipitation_sum[idx] || 0).toFixed(1)),
      wind_kmh: round(daily.wind_speed_10m_max[idx]),
      label: wmo.label,
      icon: wmo.icon,
    });
  }

  return {
    updated_at: formatTime(currentTimeStr),
    current: {
      temp: round(cur.temperature_2m),
      feels_like: round(cur.apparent_temperature),
      humidity: round(cur.relative_humidity_2m),
      wind_kmh: round(cur.wind_speed_10m),
      wind_dir: windDir(cur.wind_direction_10m),
      label: curWmo.label,
      icon: curWmo.icon,
    },
    today,
    next_12h: next12h,
    next_days: nextDays,
  };
}

// Export for local preview script (ignored by Kuroshiro's VM)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { transform };
}
