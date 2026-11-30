// Shared Pakistan geocoding & coordinate helpers for MapView and ListEquipment

export const DEFAULT_LAHORE_COORDS = { lat: 31.5204, lng: 74.3587 };
export const PAKISTAN_CENTER = { lat: 31.5, lng: 72.8 };

// Canonical Pakistani city centers (checked first to determine explicit city)
const PAKISTAN_CITIES = [
  { keys: ['islamabad'], lat: 33.6844, lng: 73.0479, city: 'Islamabad' },
  { keys: ['rawalpindi', 'pindi'], lat: 33.5651, lng: 73.0169, city: 'Rawalpindi' },
  { keys: ['attock'], lat: 33.7660, lng: 72.3609, city: 'Attock' },
  { keys: ['lahore'], lat: 31.5204, lng: 74.3587, city: 'Lahore' },
  { keys: ['karachi'], lat: 24.8607, lng: 67.0011, city: 'Karachi' },
  { keys: ['peshawar'], lat: 34.0151, lng: 71.5249, city: 'Peshawar' },
  { keys: ['multan'], lat: 30.1575, lng: 71.5249, city: 'Multan' },
  { keys: ['faisalabad'], lat: 31.4504, lng: 73.1350, city: 'Faisalabad' },
  { keys: ['quetta'], lat: 30.1798, lng: 66.9750, city: 'Quetta' },
  { keys: ['sialkot'], lat: 32.4945, lng: 74.5229, city: 'Sialkot' },
  { keys: ['gujranwala'], lat: 32.1877, lng: 74.1945, city: 'Gujranwala' },
  { keys: ['abbottabad'], lat: 34.1688, lng: 73.2215, city: 'Abbottabad' },
  { keys: ['taxila'], lat: 33.7463, lng: 72.8397, city: 'Taxila' },
  { keys: ['wah cantt', 'wah'], lat: 33.7715, lng: 72.7511, city: 'Wah Cantt' },
  { keys: ['mardan'], lat: 34.1986, lng: 72.0404, city: 'Mardan' },
  { keys: ['swabi'], lat: 34.1202, lng: 72.4698, city: 'Swabi' },
  { keys: ['nowshera'], lat: 34.0158, lng: 71.9747, city: 'Nowshera' },
  { keys: ['haripur'], lat: 33.9946, lng: 72.9106, city: 'Haripur' },
  { keys: ['mansehra'], lat: 34.3313, lng: 73.1980, city: 'Mansehra' },
  { keys: ['sargodha'], lat: 32.0836, lng: 72.6711, city: 'Sargodha' },
  { keys: ['bahawalpur'], lat: 29.3956, lng: 71.6836, city: 'Bahawalpur' },
  { keys: ['hyderabad'], lat: 25.3960, lng: 68.3578, city: 'Hyderabad' },
  { keys: ['sukkur'], lat: 27.7052, lng: 68.8574, city: 'Sukkur' },
  { keys: ['gujrat'], lat: 32.5731, lng: 74.0750, city: 'Gujrat' },
  { keys: ['jhelum'], lat: 32.9425, lng: 73.7257, city: 'Jhelum' },
  { keys: ['chakwal'], lat: 32.9328, lng: 72.8630, city: 'Chakwal' },
  { keys: ['mianwali'], lat: 32.5839, lng: 71.5370, city: 'Mianwali' },
  { keys: ['kohat'], lat: 33.5889, lng: 71.4429, city: 'Kohat' },
  { keys: ['mirpur'], lat: 33.1480, lng: 73.7518, city: 'Mirpur' },
  { keys: ['muzaffarabad'], lat: 34.3700, lng: 73.4711, city: 'Muzaffarabad' },
  { keys: ['gilgit'], lat: 35.9208, lng: 74.3089, city: 'Gilgit' },
  { keys: ['skardu'], lat: 35.2971, lng: 75.6333, city: 'Skardu' },
  { keys: ['swat', 'mingora'], lat: 34.7717, lng: 72.3602, city: 'Swat' },
  { keys: ['sahiwal'], lat: 30.6682, lng: 73.1114, city: 'Sahiwal' },
  { keys: ['rahim yar khan'], lat: 28.4212, lng: 70.2989, city: 'Rahim Yar Khan' },
  { keys: ['dera ghazi khan', 'dg khan'], lat: 30.0489, lng: 70.6455, city: 'DG Khan' }
];

// City-scoped neighborhoods/sectors (only matched if city matches or no explicit city is given)
const PAKISTAN_AREAS = [
  // Lahore areas
  { keys: ['gulberg iii', 'gulberg 3', 'gulberg'], lat: 31.5105, lng: 74.3490, city: 'Lahore' },
  { keys: ['dha phase 5', 'dha 5'], lat: 31.4622, lng: 74.4090, city: 'Lahore' },
  { keys: ['dha phase 6', 'dha 6'], lat: 31.4694, lng: 74.4426, city: 'Lahore' },
  { keys: ['dha phase 8', 'dha 8'], lat: 31.4912, lng: 74.4395, city: 'Lahore' },
  { keys: ['dha lahore', 'defence lahore', 'dha'], lat: 31.4726, lng: 74.3769, city: 'Lahore' },
  { keys: ['model town'], lat: 31.4839, lng: 74.3257, city: 'Lahore' },
  { keys: ['johar town'], lat: 31.4697, lng: 74.2728, city: 'Lahore' },
  { keys: ['faisal town'], lat: 31.4769, lng: 74.3046, city: 'Lahore' },
  { keys: ['bahria town lahore', 'bahria town'], lat: 31.3679, lng: 74.1806, city: 'Lahore' },
  { keys: ['wapda town'], lat: 31.4342, lng: 74.2655, city: 'Lahore' },
  { keys: ['garden town'], lat: 31.5008, lng: 74.3204, city: 'Lahore' },
  { keys: ['cantt lahore', 'lahore cantt'], lat: 31.5290, lng: 74.3845, city: 'Lahore' },
  { keys: ['shadman'], lat: 31.5396, lng: 74.3312, city: 'Lahore' },
  { keys: ['township'], lat: 31.4525, lng: 74.3016, city: 'Lahore' },
  { keys: ['valencia'], lat: 31.4036, lng: 74.2624, city: 'Lahore' },

  // Islamabad sectors & areas
  { keys: ['blue area'], lat: 33.7138, lng: 73.0630, city: 'Islamabad' },
  { keys: ['f-6', 'f6'], lat: 33.7294, lng: 73.0764, city: 'Islamabad' },
  { keys: ['f-7', 'f7'], lat: 33.7215, lng: 73.0561, city: 'Islamabad' },
  { keys: ['f-8', 'f8'], lat: 33.7099, lng: 73.0384, city: 'Islamabad' },
  { keys: ['f-10', 'f10'], lat: 33.6940, lng: 73.0110, city: 'Islamabad' },
  { keys: ['f-11', 'f11'], lat: 33.6844, lng: 72.9896, city: 'Islamabad' },
  { keys: ['g-9', 'g9'], lat: 33.6889, lng: 73.0332, city: 'Islamabad' },
  { keys: ['g-10', 'g10'], lat: 33.6791, lng: 73.0168, city: 'Islamabad' },
  { keys: ['g-11', 'g11'], lat: 33.6685, lng: 72.9990, city: 'Islamabad' },
  { keys: ['g-13', 'g13'], lat: 33.6502, lng: 72.9612, city: 'Islamabad' },
  { keys: ['i-8', 'i8'], lat: 33.6684, lng: 73.0749, city: 'Islamabad' },
  { keys: ['i-10', 'i10'], lat: 33.6494, lng: 73.0376, city: 'Islamabad' },
  { keys: ['e-7', 'e7'], lat: 33.7332, lng: 73.0462, city: 'Islamabad' },
  { keys: ['e-11', 'e11'], lat: 33.7003, lng: 72.9735, city: 'Islamabad' },
  { keys: ['dha islamabad', 'dha'], lat: 33.5320, lng: 73.1536, city: 'Islamabad' },
  { keys: ['bahria town'], lat: 33.5226, lng: 73.0955, city: 'Islamabad' },

  // Attock & surrounding areas
  { keys: ['comsats attock', 'kamra road'], lat: 33.7824, lng: 72.3568, city: 'Attock' },
  { keys: ['kamra'], lat: 33.8696, lng: 72.4009, city: 'Attock' },
  { keys: ['hazro'], lat: 33.9086, lng: 72.4919, city: 'Attock' },
  { keys: ['hassan abdal', 'hasan abdal'], lat: 33.8195, lng: 72.6890, city: 'Attock' },
  { keys: ['fateh jang'], lat: 33.5673, lng: 72.6431, city: 'Attock' },
  { keys: ['pindi gheb'], lat: 33.2414, lng: 72.2652, city: 'Attock' },

  // Rawalpindi areas
  { keys: ['saddar'], lat: 33.5973, lng: 73.0522, city: 'Rawalpindi' },
  { keys: ['chaklala'], lat: 33.5994, lng: 73.0981, city: 'Rawalpindi' },
  { keys: ['satellite town'], lat: 33.6368, lng: 73.0715, city: 'Rawalpindi' },
  { keys: ['bahria town'], lat: 33.5226, lng: 73.0955, city: 'Rawalpindi' },
  { keys: ['dha'], lat: 33.5320, lng: 73.1536, city: 'Rawalpindi' },

  // Karachi areas
  { keys: ['clifton'], lat: 24.8138, lng: 67.0300, city: 'Karachi' },
  { keys: ['dha karachi', 'dha'], lat: 24.8047, lng: 67.0650, city: 'Karachi' },
  { keys: ['gulshan-e-iqbal', 'gulshan e iqbal'], lat: 24.9200, lng: 67.0942, city: 'Karachi' },
  { keys: ['pechs'], lat: 24.8719, lng: 67.0598, city: 'Karachi' },
  { keys: ['north nazimabad'], lat: 24.9372, lng: 67.0424, city: 'Karachi' }
];

export const isValidCoords = (coords) => {
  if (!coords) return false;
  const lat = Number(coords.lat);
  const lng = Number(coords.lng);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
};

export const isDefaultLahoreCoords = (coords) => {
  if (!isValidCoords(coords)) return true;
  return (
    Math.abs(Number(coords.lat) - DEFAULT_LAHORE_COORDS.lat) < 0.0005 &&
    Math.abs(Number(coords.lng) - DEFAULT_LAHORE_COORDS.lng) < 0.0005
  );
};

export const lookupPakistanCoords = (address = '', city = '') => {
  const cityLower = String(city || '').toLowerCase().trim();
  const addrLower = String(address || '').toLowerCase().trim();
  const combined = `${addrLower} ${cityLower}`.trim();
  if (!combined) return null;

  // 1. Detect explicit city first (prefer city field, then address text)
  let detectedCity = null;
  if (cityLower) {
    detectedCity = PAKISTAN_CITIES.find((c) => c.keys.some((k) => cityLower.includes(k))) || null;
  }
  if (!detectedCity && addrLower) {
    detectedCity = PAKISTAN_CITIES.find((c) => c.keys.some((k) => addrLower.includes(k))) || null;
  }

  // 2. Match specific area/neighborhood ONLY within the detected city (or any if no city specified)
  for (const area of PAKISTAN_AREAS) {
    if (detectedCity && area.city.toLowerCase() !== detectedCity.city.toLowerCase()) {
      continue;
    }
    if (area.keys.some((k) => combined.includes(k))) {
      return { lat: area.lat, lng: area.lng, city: area.city };
    }
  }

  // 3. Fall back to the detected city center
  if (detectedCity) {
    return { lat: detectedCity.lat, lng: detectedCity.lng, city: detectedCity.city };
  }

  return null;
};

/**
 * Resolves the best coordinates for an equipment listing.
 * - Uses saved lat/lng when genuinely set.
 * - Repairs legacy listings stuck on the default Lahore placeholder by matching their address/city.
 */
export const resolveEquipmentCoordinates = (item) => {
  const saved = item?.location?.coordinates;
  const address = item?.location?.address || '';
  const city = item?.location?.city || '';

  if (isValidCoords(saved) && !isDefaultLahoreCoords(saved)) {
    return { lat: Number(saved.lat), lng: Number(saved.lng) };
  }

  const matched = lookupPakistanCoords(address, city);
  if (matched) {
    return { lat: matched.lat, lng: matched.lng };
  }

  if (isValidCoords(saved)) {
    return { lat: Number(saved.lat), lng: Number(saved.lng) };
  }

  return { ...DEFAULT_LAHORE_COORDS };
};

/**
 * Free OpenStreetMap Nominatim forward geocoding (scoped to Pakistan) with instant local fallback.
 */
export const geocodeLocationText = async (query, timeoutMs = 3000) => {
  const clean = String(query || '').trim();
  if (!clean) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=pk&addressdetails=1&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const hit = data[0];
        const lat = parseFloat(hit.lat);
        const lng = parseFloat(hit.lon);
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          const addr = hit.address || {};
          const city =
            addr.city ||
            addr.town ||
            addr.village ||
            addr.county ||
            addr.state_district ||
            clean.split(',').pop()?.trim() ||
            'Pakistan';
          return {
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
            city,
            displayName: hit.display_name
          };
        }
      }
    }
  } catch {
    // Fall back silently to local Pakistan lookup
  } finally {
    clearTimeout(timer);
  }

  const localMatch = lookupPakistanCoords(clean, '');
  if (localMatch) {
    return localMatch;
  }

  return null;
};

/**
 * Reverse geocode lat/lng to a concise "Neighborhood, City" address string.
 */
export const reverseGeocodeCoords = async (lat, lng, timeoutMs = 3500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (res.ok) {
      const data = await res.json();
      const addr = data?.address || {};
      const area =
        addr.neighbourhood ||
        addr.suburb ||
        addr.quarter ||
        addr.residential ||
        addr.road ||
        addr.town ||
        addr.village ||
        '';
      const city =
        addr.city ||
        addr.town ||
        addr.county ||
        addr.state_district ||
        addr.state ||
        'Pakistan';

      const cleanCity = city.replace(/\s+District$/i, '').replace(/\s+Tehsil$/i, '').trim();
      const label =
        area && area.toLowerCase() !== cleanCity.toLowerCase()
          ? `${area}, ${cleanCity}`
          : cleanCity;

      return { address: label, city: cleanCity };
    }
  } catch {
    // Ignore network timeout and let caller keep coordinates
  } finally {
    clearTimeout(timer);
  }

  return null;
};
