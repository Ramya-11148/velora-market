const { roundMoney } = require("../data/db");

const BASE_CURRENCY = "USD";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// Supported countries mapped to currency code, symbol, and Intl locale
const COUNTRIES = [
  { code: "US", name: "United States", currency: "USD", symbol: "$", locale: "en-US", flag: "US" },
  { code: "IN", name: "India", currency: "INR", symbol: "₹", locale: "en-IN", flag: "IN" },
  { code: "GB", name: "United Kingdom", currency: "GBP", symbol: "£", locale: "en-GB", flag: "GB" },
  { code: "AE", name: "United Arab Emirates", currency: "AED", symbol: "د.إ", locale: "en-AE", flag: "AE" },
  { code: "EU", name: "Europe (Eurozone)", currency: "EUR", symbol: "€", locale: "de-DE", flag: "EU" },
  { code: "CA", name: "Canada", currency: "CAD", symbol: "CA$", locale: "en-CA", flag: "CA" },
  { code: "AU", name: "Australia", currency: "AUD", symbol: "A$", locale: "en-AU", flag: "AU" },
  { code: "SG", name: "Singapore", currency: "SGD", symbol: "S$", locale: "en-SG", flag: "SG" },
  { code: "JP", name: "Japan", currency: "JPY", symbol: "¥", locale: "ja-JP", flag: "JP" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", symbol: "SAR", locale: "en-SA", flag: "SA" },
];

// Map Eurozone ISO country codes cleanly to EUR
const EUROZONE_CODES = new Set([
  "AT", "BE", "CY", "DE", "EE", "ES", "FI", "FR", "GR", "HR", "IE",
  "IT", "LT", "LU", "LV", "MT", "NL", "PT", "SI", "SK",
]);

// Safe fallback exchange rates (relative to 1 USD) used only if live API is unreachable
const FALLBACK_RATES = {
  USD: 1,
  INR: 84.5,
  GBP: 0.79,
  AED: 3.6725,
  EUR: 0.92,
  CAD: 1.39,
  AUD: 1.53,
  SGD: 1.34,
  JPY: 154.0,
  SAR: 3.75,
};

let cache = {
  rates: null,
  updatedAt: null,
  expiresAt: 0,
  source: "fallback",
};

function getEnvOverrideRates() {
  if (!process.env.EXCHANGE_RATES_JSON) return null;
  try {
    const parsed = JSON.parse(process.env.EXCHANGE_RATES_JSON);
    if (parsed && typeof parsed === "object") {
      return { ...FALLBACK_RATES, ...parsed, USD: 1 };
    }
  } catch {
    // Ignore malformed override
  }
  return null;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function getExchangeRates() {
  const override = getEnvOverrideRates();
  if (override) {
    return {
      base_currency: BASE_CURRENCY,
      rates: override,
      updated_at: new Date().toISOString(),
      source: "env",
    };
  }

  if (cache.rates && Date.now() < cache.expiresAt) {
    return {
      base_currency: BASE_CURRENCY,
      rates: cache.rates,
      updated_at: cache.updatedAt,
      source: cache.source,
    };
  }

  try {
    const res = await fetchWithTimeout("https://open.er-api.com/v6/latest/USD", {}, 4500);
    if (res.ok) {
      const data = await res.json();
      if (data && data.rates && typeof data.rates === "object") {
        const filtered = { USD: 1 };
        for (const c of COUNTRIES) {
          const val = Number(data.rates[c.currency]);
          filtered[c.currency] = Number.isFinite(val) && val > 0 ? val : FALLBACK_RATES[c.currency];
        }
        cache = {
          rates: filtered,
          updatedAt: new Date().toISOString(),
          expiresAt: Date.now() + CACHE_TTL_MS,
          source: "live",
        };
        return {
          base_currency: BASE_CURRENCY,
          rates: cache.rates,
          updated_at: cache.updatedAt,
          source: cache.source,
        };
      }
    }
  } catch {
    // Fall through to cached or static fallback rates
  }

  cache = {
    rates: cache.rates || { ...FALLBACK_RATES },
    updatedAt: cache.updatedAt || new Date().toISOString(),
    expiresAt: Date.now() + 10 * 60 * 1000, // Retry live API in 10 minutes
    source: cache.rates ? cache.source : "fallback",
  };

  return {
    base_currency: BASE_CURRENCY,
    rates: cache.rates,
    updated_at: cache.updatedAt,
    source: cache.source,
  };
}

function resolveCountry(inputCode) {
  const code = String(inputCode || "").trim().toUpperCase();
  if (EUROZONE_CODES.has(code)) {
    return COUNTRIES.find((c) => c.code === "EU");
  }
  return COUNTRIES.find((c) => c.code === code) || null;
}

function resolveCurrencyInfo(currencyCode, countryCode) {
  const byCountry = resolveCountry(countryCode);
  if (byCountry) return byCountry;
  const cc = String(currencyCode || "").trim().toUpperCase();
  const byCurrency = COUNTRIES.find((c) => c.currency === cc);
  if (byCurrency) return byCurrency;
  return COUNTRIES[0]; // Default USD neutral base
}

function convertAmount(baseUsdAmount, rate, currencyCode) {
  const val = Number(baseUsdAmount || 0) * Number(rate || 1);
  if (currencyCode === "JPY") return Math.round(val);
  return roundMoney(val);
}

function getClientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  const raw = req.socket?.remoteAddress || req.ip || "";
  return raw.replace(/^::ffff:/, "");
}

function isPrivateOrLocalIp(ip) {
  if (!ip) return true;
  return (
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip === "localhost" ||
    ip.startsWith("10.") ||
    ip.startsWith("192.168.") ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  );
}

async function detectCountryByIp(req) {
  const ip = getClientIp(req);
  const url = isPrivateOrLocalIp(ip)
    ? "https://ipwho.is/"
    : `https://ipwho.is/${encodeURIComponent(ip)}`;

  try {
    const res = await fetchWithTimeout(url, {}, 3500);
    if (res.ok) {
      const data = await res.json();
      if (data && data.success !== false && data.country_code) {
        const matched = resolveCountry(data.country_code);
        return {
          detected: Boolean(matched),
          country_code: matched ? matched.code : null,
          raw_country_code: data.country_code,
          country_name: data.country || null,
          currency_code: matched ? matched.currency : null,
          source: "ip",
        };
      }
    }
  } catch {
    // Graceful fallback
  }

  return { detected: false, country_code: null, currency_code: null, source: "none" };
}

async function reverseGeocodeCountry(lat, lon) {
  const latNum = Number(lat);
  const lonNum = Number(lon);
  if (!Number.isFinite(latNum) || !Number.isFinite(lonNum)) {
    return { detected: false, country_code: null };
  }

  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
      latNum
    )}&longitude=${encodeURIComponent(lonNum)}&localityLanguage=en`;
    const res = await fetchWithTimeout(url, {}, 3500);
    if (res.ok) {
      const data = await res.json();
      if (data && data.countryCode) {
        const matched = resolveCountry(data.countryCode);
        return {
          detected: Boolean(matched),
          country_code: matched ? matched.code : null,
          raw_country_code: data.countryCode,
          country_name: data.countryName || null,
          currency_code: matched ? matched.currency : null,
          source: "geolocation",
        };
      }
    }
  } catch {
    // Ignore and allow client fallback to IP detection
  }

  return { detected: false, country_code: null };
}

module.exports = {
  BASE_CURRENCY,
  COUNTRIES,
  FALLBACK_RATES,
  getExchangeRates,
  resolveCountry,
  resolveCurrencyInfo,
  convertAmount,
  detectCountryByIp,
  reverseGeocodeCountry,
};
