import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { currencyAPI } from "../services/api";

const COUNTRY_KEY = "velora_country_code";
const RATES_CACHE_KEY = "velora_exchange_rates_v1";
const RATES_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

const DEFAULT_COUNTRIES = [
  { code: "US", name: "United States", currency: "USD", symbol: "$", locale: "en-US" },
  { code: "IN", name: "India", currency: "INR", symbol: "₹", locale: "en-IN" },
  { code: "GB", name: "United Kingdom", currency: "GBP", symbol: "£", locale: "en-GB" },
  { code: "AE", name: "United Arab Emirates", currency: "AED", symbol: "د.إ", locale: "en-AE" },
  { code: "EU", name: "Europe (Eurozone)", currency: "EUR", symbol: "€", locale: "de-DE" },
  { code: "CA", name: "Canada", currency: "CAD", symbol: "CA$", locale: "en-CA" },
  { code: "AU", name: "Australia", currency: "AUD", symbol: "A$", locale: "en-AU" },
  { code: "SG", name: "Singapore", currency: "SGD", symbol: "S$", locale: "en-SG" },
  { code: "JP", name: "Japan", currency: "JPY", symbol: "¥", locale: "ja-JP" },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", symbol: "SAR", locale: "en-SA" },
];

const DEFAULT_RATES = {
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

function readCachedRates() {
  try {
    const raw = localStorage.getItem(RATES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.rates && Date.now() < parsed.expiresAt) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

function saveCachedRates(rates, countries, source) {
  try {
    localStorage.setItem(
      RATES_CACHE_KEY,
      JSON.stringify({
        rates,
        countries,
        source,
        expiresAt: Date.now() + RATES_TTL_MS,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function formatWithIntl(amount, currencyCode, locale = "en-US") {
  const numeric = Number(amount || 0);
  const safeVal = Number.isFinite(numeric) ? numeric : 0;
  const zeroDecimal = currencyCode === "JPY" || currencyCode === "INR";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode || "USD",
      minimumFractionDigits: zeroDecimal ? 0 : 2,
      maximumFractionDigits: zeroDecimal ? 0 : 2,
    }).format(safeVal);
  } catch {
    return `${currencyCode || "USD"} ${safeVal.toFixed(2)}`;
  }
}

const CurrencyContext = createContext(null);

export function CurrencyProvider({ children }) {
  const cached = useMemo(() => readCachedRates(), []);
  const [countries, setCountries] = useState(cached?.countries || DEFAULT_COUNTRIES);
  const [rates, setRates] = useState(cached?.rates || DEFAULT_RATES);
  const [ratesSource, setRatesSource] = useState(cached?.source || "fallback");
  const [countryCode, setCountryCodeState] = useState(() => {
    try {
      return localStorage.getItem(COUNTRY_KEY) || "US";
    } catch {
      return "US";
    }
  });
  const [detecting, setDetecting] = useState(false);

  const setCountry = useCallback((code, persist = true) => {
    const normalized = String(code || "US").toUpperCase();
    setCountryCodeState(normalized);
    if (persist) {
      try {
        localStorage.setItem(COUNTRY_KEY, normalized);
      } catch {
        // Ignore storage error
      }
    }
  }, []);

  // Load exchange rates (from backend cache; cached locally for 6h)
  useEffect(() => {
    let active = true;
    currencyAPI
      .getRates()
      .then((res) => {
        if (!active || !res.data) return;
        const nextRates = { ...DEFAULT_RATES, ...(res.data.rates || {}), USD: 1 };
        const nextCountries =
          Array.isArray(res.data.countries) && res.data.countries.length > 0
            ? res.data.countries
            : DEFAULT_COUNTRIES;
        setRates(nextRates);
        setCountries(nextCountries);
        setRatesSource(res.data.source || "live");
        saveCachedRates(nextRates, nextCountries, res.data.source || "live");
      })
      .catch(() => {
        // Keep cached or default fallback rates
      });
    return () => {
      active = false;
    };
  }, []);

  // Automatic location detection ONLY when user has not previously chosen/saved a country
  useEffect(() => {
    let hasSaved = false;
    try {
      hasSaved = Boolean(localStorage.getItem(COUNTRY_KEY));
    } catch {
      hasSaved = false;
    }
    if (hasSaved) return;

    let active = true;
    setDetecting(true);

    const runIpFallback = async () => {
      try {
        const res = await currencyAPI.detectByIp();
        if (active && res.data?.detected && res.data.country_code) {
          setCountry(res.data.country_code, true);
        }
      } catch {
        // Leave neutral USD base so user can manually choose in navbar
      } finally {
        if (active) setDetecting(false);
      }
    };

    if (typeof navigator !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const { latitude, longitude } = position.coords;
            const res = await currencyAPI.reverseGeocode(latitude, longitude);
            if (active && res.data?.detected && res.data.country_code) {
              setCountry(res.data.country_code, true);
              setDetecting(false);
              return;
            }
          } catch {
            // Fall back to IP detection
          }
          if (active) await runIpFallback();
        },
        () => {
          // Permission denied or unavailable -> IP-based country detection
          if (active) runIpFallback();
        },
        { timeout: 5000, maximumAge: 60 * 60 * 1000 }
      );
    } else {
      runIpFallback();
    }

    return () => {
      active = false;
    };
  }, [setCountry]);

  const country = useMemo(
    () => countries.find((c) => c.code === countryCode) || countries[0] || DEFAULT_COUNTRIES[0],
    [countries, countryCode]
  );

  const exchangeRate = useMemo(() => Number(rates[country.currency] || 1), [rates, country]);

  const convert = useCallback(
    (baseUsdAmount) => {
      const val = Number(baseUsdAmount || 0) * exchangeRate;
      if (country.currency === "JPY" || country.currency === "INR") return Math.round(val);
      return Number(val.toFixed(2));
    },
    [exchangeRate, country.currency]
  );

  const formatPrice = useCallback(
    (baseUsdAmount) => {
      const converted = convert(baseUsdAmount);
      return formatWithIntl(converted, country.currency, country.locale);
    },
    [convert, country.currency, country.locale]
  );

  const formatAmountInCurrency = useCallback(
    (amount, currencyCode) => {
      const info =
        countries.find((c) => c.currency === currencyCode) || {
          currency: currencyCode || "USD",
          locale: "en-US",
        };
      return formatWithIntl(amount, info.currency, info.locale);
    },
    [countries]
  );

  const formatOrderTotal = useCallback(
    (order, displayField = "display_total_amount", baseField = "total_amount") => {
      if (order && order[displayField] !== null && order[displayField] !== undefined) {
        return formatAmountInCurrency(order[displayField], order.order_currency || order.currency_code);
      }
      return formatPrice(order ? order[baseField] : 0);
    },
    [formatAmountInCurrency, formatPrice]
  );

  const formatOrderItemAmount = useCallback(
    (item, order, displayField = "display_line_total", baseField = "line_total") => {
      if (item && item[displayField] !== null && item[displayField] !== undefined) {
        const cc = item.currency_code || order?.order_currency || order?.currency_code;
        return formatAmountInCurrency(item[displayField], cc);
      }
      return formatPrice(item ? item[baseField] : 0);
    },
    [formatAmountInCurrency, formatPrice]
  );

  return (
    <CurrencyContext.Provider
      value={{
        countries,
        country,
        countryCode: country.code,
        currency: country.currency,
        symbol: country.symbol,
        exchangeRate,
        rates,
        ratesSource,
        detecting,
        setCountry,
        convert,
        formatPrice,
        formatAmountInCurrency,
        formatOrderTotal,
        formatOrderItemAmount,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used within CurrencyProvider");
  return ctx;
}
