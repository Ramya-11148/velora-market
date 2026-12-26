const express = require("express");
const { asyncHandler } = require("../middleware/errorHandler");
const {
  COUNTRIES,
  getExchangeRates,
  detectCountryByIp,
  reverseGeocodeCountry,
} = require("../services/currencyService");

const router = express.Router();

// GET /api/currency/rates — returns supported countries & cached exchange rates relative to USD
router.get(
  "/rates",
  asyncHandler(async (_req, res) => {
    const rateInfo = await getExchangeRates();
    res.json({
      success: true,
      ...rateInfo,
      countries: COUNTRIES,
    });
  })
);

// GET /api/currency/detect — IP-based fallback detection
router.get(
  "/detect",
  asyncHandler(async (req, res) => {
    const result = await detectCountryByIp(req);
    res.json({ success: true, ...result });
  })
);

// GET /api/currency/reverse-geocode?lat=...&lon=... — browser geolocation to country code
router.get(
  "/reverse-geocode",
  asyncHandler(async (req, res) => {
    const { lat, lon } = req.query;
    const result = await reverseGeocodeCountry(lat, lon);
    res.json({ success: true, ...result });
  })
);

module.exports = router;
