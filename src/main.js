import './styles.css';
import { OPERATOR_SOURCES, buildMapUrl, buildNavigationUrl, exportSourceManifest, getSourceById } from './operatorSources.js';

const state = {
  selectedOperator: 'o2',
  position: null,
  locationStatus: 'Location not requested yet. Use GPS to open operator maps around your real position.',
  manifestText: ''
};

const app = document.querySelector('#app');

function renderOperatorTabs() {
  return OPERATOR_SOURCES.map((source) => `
    <button class="chip ${state.selectedOperator === source.id ? 'active' : ''}" data-operator="${source.id}">${source.name}</button>
  `).join('');
}

function renderPosition() {
  if (!state.position) {
    return `<p>${state.locationStatus}</p>`;
  }

  return `
    <dl class="position-grid">
      <div><dt>Latitude</dt><dd>${state.position.latitude.toFixed(6)}</dd></div>
      <div><dt>Longitude</dt><dd>${state.position.longitude.toFixed(6)}</dd></div>
      <div><dt>Accuracy</dt><dd>${Math.round(state.position.accuracy)} m</dd></div>
    </dl>
  `;
}

function renderOperatorPanel(source) {
  const mapUrl = buildMapUrl(source, state.position);
  return `
    <section class="panel source-panel">
      <div>
        <p class="eyebrow">Authoritative public source</p>
        <h2>${source.name} coverage map</h2>
        <p>${source.notes}</p>
      </div>
      <div class="actions">
        <a class="primary" href="${mapUrl}" target="_blank" rel="noopener noreferrer">Open official map</a>
        <a class="secondary" href="${source.productUrl}" target="_blank" rel="noopener noreferrer">Operator page</a>
      </div>
      <div class="tech-list">
        ${source.technologies.map((tech) => `<span>${tech}</span>`).join('')}
      </div>
      <p class="attribution">${source.attribution}</p>
    </section>
  `;
}

function renderSourceCards() {
  return OPERATOR_SOURCES.map((source) => `
    <article class="source-card ${state.selectedOperator === source.id ? 'selected' : ''}" data-card="${source.id}">
      <p class="eyebrow">${source.country} · official</p>
      <h3>${source.name}</h3>
      <p>${source.technologies.slice(0, 5).join(' · ')}${source.technologies.length > 5 ? ' · …' : ''}</p>
    </article>
  `).join('');
}

function renderManifest() {
  if (!state.manifestText) return '';
  return `
    <section class="panel manifest">
      <p class="eyebrow">Exported source manifest</p>
      <pre>${state.manifestText}</pre>
    </section>
  `;
}

function requestLocation() {
  if (!navigator.geolocation) {
    state.locationStatus = 'This browser does not expose navigator.geolocation.';
    render();
    return;
  }

  state.locationStatus = 'Requesting GPS position…';
  render();

  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.position = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        accuracy: position.coords.accuracy
      };
      state.locationStatus = 'GPS position acquired.';
      render();
    },
    (error) => {
      state.locationStatus = `GPS unavailable: ${error.message}`;
      render();
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
  );
}

function downloadManifest() {
  const manifest = exportSourceManifest(state.position);
  state.manifestText = JSON.stringify(manifest, null, 2);
  const blob = new Blob([state.manifestText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'operator-sources.manifest.json';
  anchor.click();
  URL.revokeObjectURL(url);
  render();
}

function render() {
  const source = getSourceById(state.selectedOperator);
  const mapUrl = buildMapUrl(source, state.position);
  const geoUrl = buildNavigationUrl(state.position);

  app.innerHTML = `
    <header class="hero">
      <div>
        <p class="eyebrow">Provider-first coverage check · no fake heatmaps</p>
        <h1>Open the real operator maps at your position.</h1>
        <p>This version removes synthetic coverage candidates. It uses the public Czech operator coverage maps as the primary data source and builds a tiny manifest you can feed into the future offline pack pipeline.</p>
      </div>
    </header>

    <section class="panel location-panel">
      <div>
        <p class="eyebrow">Real GPS input</p>
        <h2>Your current position</h2>
        ${renderPosition()}
      </div>
      <div class="actions">
        <button class="primary" id="gps">Use GPS</button>
        <a class="secondary" href="${geoUrl}">Open native maps</a>
        <button class="secondary" id="manifest">Export source manifest</button>
      </div>
    </section>

    <section class="controls" aria-label="Operator selector">
      ${renderOperatorTabs()}
    </section>

    <div class="layout">
      ${renderOperatorPanel(source)}
      <aside class="panel">
        <p class="eyebrow">All configured sources</p>
        ${renderSourceCards()}
      </aside>
    </div>

    <section class="panel direct-link">
      <p class="eyebrow">Deep link prepared for selected source</p>
      <code>${mapUrl}</code>
    </section>

    ${renderManifest()}
  `;

  app.querySelectorAll('[data-operator]').forEach((button) => button.addEventListener('click', () => {
    state.selectedOperator = button.dataset.operator;
    render();
  }));

  app.querySelectorAll('[data-card]').forEach((card) => card.addEventListener('click', () => {
    state.selectedOperator = card.dataset.card;
    render();
  }));

  app.querySelector('#gps').addEventListener('click', requestLocation);
  app.querySelector('#manifest').addEventListener('click', downloadManifest);
}

render();
