export const OPERATOR_SOURCES = [
  {
    id: 'o2',
    name: 'O2',
    country: 'CZ',
    coverageUrl: 'https://mapy.o2.cz/o2mapy/',
    productUrl: 'https://www.o2.cz/mapa-pokryti',
    technologies: ['5G', '4G', '4G 2600', '4G 2100', '4G 1800', '4G 800', '2G', '5G metro'],
    notes: 'Official O2 coverage map for mobile internet and calling layers. O2 describes the map as a computer simulation of probable outdoor signal strength.',
    attribution: 'Coverage map © O2 Czech Republic a.s.'
  },
  {
    id: 'tmobile',
    name: 'T-Mobile',
    country: 'CZ',
    coverageUrl: 'https://www.t-mobile.cz/podpora/mapa-pokryti',
    productUrl: 'https://www.t-mobile.cz/podpora/mapa-pokryti',
    technologies: ['5G', '4G/LTE', '3G', '2G', 'voice'],
    notes: 'Official T-Mobile coverage map entry point. The app opens the authoritative public map instead of estimating from fixtures.',
    attribution: 'Coverage map © T-Mobile Czech Republic a.s.'
  },
  {
    id: 'vodafone',
    name: 'Vodafone',
    country: 'CZ',
    coverageUrl: 'https://www.vodafone.cz/mapa-pokryti/',
    productUrl: 'https://www.vodafone.cz/en/coverage-map/',
    technologies: ['5G 700', '5G 1800', '5G 2100', '5G 3500', '4G 800', '4G 1800', '4G 2100', '4G 2600', 'LTE-A', '2G', 'NB-IoT', 'Cat-M'],
    notes: 'Official Vodafone map exposes internet, calling, IoT, outage/status, and address/geolocation search flows.',
    attribution: 'Coverage map © Vodafone Czech Republic a.s.'
  }
];

export function getSourceById(id) {
  return OPERATOR_SOURCES.find((source) => source.id === id) ?? OPERATOR_SOURCES[0];
}

export function buildMapUrl(source, position) {
  const url = new URL(source.coverageUrl);
  if (position) {
    url.searchParams.set('lat', position.latitude.toFixed(6));
    url.searchParams.set('lon', position.longitude.toFixed(6));
    url.searchParams.set('zoom', '15');
  }
  url.searchParams.set('utm_source', 'offgrid_signal_hunter');
  return url.toString();
}

export function buildNavigationUrl(position) {
  if (!position) return 'geo:0,0?q=mobile%20signal%20coverage';
  return `geo:${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}?q=${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}(Current%20position)`;
}

export function exportSourceManifest(position, generatedAt = new Date()) {
  return {
    schema: 'offgrid.operator-sources.v1',
    generatedAt: generatedAt.toISOString(),
    position: position ? {
      latitude: Number(position.latitude.toFixed(6)),
      longitude: Number(position.longitude.toFixed(6)),
      accuracy: position.accuracy ?? null
    } : null,
    sources: OPERATOR_SOURCES.map((source) => ({
      id: source.id,
      name: source.name,
      coverageUrl: buildMapUrl(source, position),
      technologies: source.technologies,
      attribution: source.attribution
    }))
  };
}
