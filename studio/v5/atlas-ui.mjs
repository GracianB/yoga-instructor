const FAVORITES_KEY = 'lucario-v5-asana-favorites';
const COLLECTIONS_KEY = 'lucario-v5-asana-collections';
const read = (key, fallback) => {
  try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value ?? fallback; }
  catch { return fallback; }
};
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

const catalog = window.YOGA_CATALOG || [];
const root = document.querySelector('#atlas-list');
const search = document.querySelector('#v5-atlas-search');
const familyFilter = document.querySelector('#v5-atlas-family');
const collectionFilter = document.querySelector('#v5-atlas-collection');
const selection = document.querySelector('[data-v5-atlas-selection]');
const storedFavorites = read(FAVORITES_KEY, []);
const favorites = new Set(Array.isArray(storedFavorites) ? storedFavorites.filter(id => catalog.some(pose => pose.id === id)) : []);
const storedCollections = read(COLLECTIONS_KEY, {});
let collections = storedCollections && typeof storedCollections === 'object' && !Array.isArray(storedCollections)
  ? Object.fromEntries(Object.entries(storedCollections).filter(([, ids]) => Array.isArray(ids)).map(([name, ids]) => [name, ids.filter(id => catalog.some(pose => pose.id === id))]))
  : {};

if (catalog.length && root && search && familyFilter && collectionFilter && selection) {
  const locale = () => document.documentElement.lang === 'es' ? 'es' : 'en';
  const strings = () => document.documentElement.lang === 'it' ? {
    search: 'Cerca posizioni', family: 'Famiglia', allFamilies: 'Tutte', collection: 'Raccolta salvata', allPoses: 'Tutte le posizioni', favoriteOnly: 'Preferite', save: 'Salva selezione come raccolta', collectionName: 'Nome raccolta', placeholder: 'Dai un nome alla raccolta', choose: 'Seleziona posizioni per una raccolta', favorite: 'Aggiungi ai preferiti', unfavorite: 'Rimuovi dai preferiti', empty: 'Nessuna posizione corrisponde ai filtri.', variants: 'Varianti e considerazioni generali', remove: 'Rimuovi raccolta', selected: 'Posizioni selezionate', compare: 'Confronta due posizioni', add: 'Aggiungi selezione al costruttore', chooseTwo: 'Seleziona esattamente due posizioni per confrontarle.', added: 'Posizioni aggiunte al costruttore.', addFailed: 'Seleziona almeno una posizione.', comparison: 'Confronto delle posizioni'
  } : locale() === 'en' ? {
    search: 'Search poses', family: 'Family', allFamilies: 'All families', collection: 'Saved collection', allPoses: 'All poses', favoriteOnly: 'Favourites', save: 'Save selection as collection', collectionName: 'Collection name', placeholder: 'Name this collection', choose: 'Select poses for a collection', favorite: 'Add to favourites', unfavorite: 'Remove from favourites', empty: 'No poses match these filters.', variants: 'Variations and general considerations', remove: 'Remove collection', selected: 'Selected poses', compare: 'Compare two poses', add: 'Add selection to builder', chooseTwo: 'Select exactly two poses to compare.', added: 'Poses added to the builder.', addFailed: 'Select at least one pose.', comparison: 'Pose comparison'
  } : {
    search: 'Buscar posturas', family: 'Familia', allFamilies: 'Todas', collection: 'Colección guardada', allPoses: 'Todas las posturas', favoriteOnly: 'Favoritas', save: 'Guardar selección como colección', collectionName: 'Nombre de colección', placeholder: 'Nombra esta colección', choose: 'Seleccionar posturas para una colección', favorite: 'Añadir a favoritos', unfavorite: 'Quitar de favoritos', empty: 'Ninguna postura coincide con estos filtros.', variants: 'Variantes y precauciones generales', remove: 'Eliminar colección', selected: 'Posturas seleccionadas', compare: 'Comparar dos posturas', add: 'Añadir selección al constructor', chooseTwo: 'Selecciona exactamente dos posturas para compararlas.', added: 'Posturas añadidas al constructor.', addFailed: 'Selecciona al menos una postura.', comparison: 'Comparación de posturas'
  };

  function renderControls() {
    const text = strings();
    const previousCollection = collectionFilter.value;
    const previousFamily = familyFilter.value;
    const previousSelection = new Set([...selection.querySelectorAll('input:checked')].map(input => input.value));
    search.previousElementSibling.textContent = text.search;
    familyFilter.previousElementSibling.textContent = text.family;
    collectionFilter.previousElementSibling.textContent = text.collection;
    selection.setAttribute('aria-label', text.choose);
    collectionFilter.replaceChildren(new Option(text.allPoses, 'all'), new Option(text.favoriteOnly, 'favorites'));
    for (const [name] of Object.entries(collections)) collectionFilter.add(new Option(name, `collection:${name}`));
    if ([...collectionFilter.options].some(option => option.value === previousCollection)) collectionFilter.value = previousCollection;
    familyFilter.replaceChildren(new Option(text.allFamilies, 'all'));
    for (const family of [...new Set(catalog.map(pose => pose.family))].sort()) familyFilter.add(new Option(family, family));
    if ([...familyFilter.options].some(option => option.value === previousFamily)) familyFilter.value = previousFamily;
    selection.replaceChildren(...catalog.map(pose => {
      const label = document.createElement('label');
      const input = document.createElement('input'); input.type = 'checkbox'; input.value = pose.id; input.name = 'v5-atlas-select'; input.checked = previousSelection.has(pose.id);
      const name = document.createElement('span'); name.textContent = pose[locale()];
      label.append(input, name); return label;
    }));
    document.querySelector('[data-v5-collection-save]').textContent = text.save;
    document.querySelector('[data-v5-atlas-compare]').textContent = text.compare;
    document.querySelector('[data-v5-atlas-add]').textContent = text.add;
    document.querySelector('#v5-collection-name').previousElementSibling.textContent = text.collectionName;
    document.querySelector('#v5-collection-name').placeholder = text.placeholder;
  }

  function render() {
    if (!root.isConnected) return;
    const query = search.value.trim().toLocaleLowerCase(locale());
    const family = familyFilter.value;
    const saved = collectionFilter.value;
    const ids = saved.startsWith('collection:') ? new Set(Array.isArray(collections[saved.slice(11)]) ? collections[saved.slice(11)] : []) : null;
    const visible = catalog.filter(pose => {
      const searchable = [pose.es, pose.en, pose.sanskrit, pose.family, pose.category?.es, pose.category?.en, pose.cue?.es, pose.cue?.en, pose.variant?.es, pose.variant?.en].join(' ').toLocaleLowerCase(locale());
      if (query && !searchable.includes(query)) return false;
      if (family !== 'all' && pose.family !== family) return false;
      if (saved === 'favorites' && !favorites.has(pose.id)) return false;
      if (ids && !ids.has(pose.id)) return false;
      return true;
    });
    root.replaceChildren(...visible.map(pose => {
      const card = document.createElement('article'); card.className = 'atlas-card'; card.dataset.family = pose.family; card.dataset.poseId = pose.id;
      const art = document.createElement('div'); art.className = `atlas-art art-${pose.art}`; art.setAttribute('aria-hidden', 'true');
      const body = document.createElement('div');
      const header = document.createElement('div'); header.className = 'v5-atlas-card-heading';
      const familyLabel = document.createElement('p'); familyLabel.className = 'eyebrow'; familyLabel.textContent = pose.category[locale()];
      const favorite = document.createElement('button'); favorite.type = 'button'; favorite.className = 'v5-favorite'; favorite.textContent = favorites.has(pose.id) ? '★' : '☆'; favorite.setAttribute('aria-pressed', String(favorites.has(pose.id))); favorite.setAttribute('aria-label', favorites.has(pose.id) ? `${strings().unfavorite}: ${pose[locale()]}` : `${strings().favorite}: ${pose[locale()]}`);
      favorite.addEventListener('click', () => { if (favorites.has(pose.id)) favorites.delete(pose.id); else favorites.add(pose.id); save(FAVORITES_KEY, [...favorites]); render(); });
      header.append(familyLabel, favorite);
      const title = document.createElement('h3'); title.textContent = pose[locale()];
      const sanskrit = document.createElement('p'); sanskrit.className = 'sanskrit'; sanskrit.textContent = pose.sanskrit;
      const cue = document.createElement('p'); cue.textContent = pose.cue[locale()];
      const details = document.createElement('details'); const summary = document.createElement('summary'); summary.textContent = strings().variants;
      const detail = document.createElement('p'); detail.textContent = `${pose.variant[locale()]} ${pose.caution[locale()]} ${pose.props[locale()]}`;
      details.append(summary, detail); body.append(header, title, sanskrit, cue, details); card.append(art, body); return card;
    }));
    if (!visible.length) { const empty = document.createElement('p'); empty.className = 'v5-quiet'; empty.textContent = strings().empty; root.append(empty); }
    const count = document.querySelector('[data-v5-atlas-count]');
    if (count) count.textContent = document.documentElement.lang === 'it' ? `${visible.length} di ${catalog.length} posizioni visibili` : locale() === 'en' ? `${visible.length} of ${catalog.length} poses shown` : `${visible.length} de ${catalog.length} posturas visibles`;
  }

  function selectedPoses() {
    const ids = [...selection.querySelectorAll('input:checked')].map(input => input.value);
    return catalog.filter(pose => ids.includes(pose.id));
  }

  function compareSelected() {
    const text = strings(); const selected = selectedPoses(); const root = document.querySelector('[data-v5-atlas-comparison]');
    root.replaceChildren(); root.hidden = false;
    if (selected.length !== 2) { root.textContent = text.chooseTwo; return; }
    const heading = document.createElement('h3'); heading.textContent = text.comparison; root.append(heading);
    const grid = document.createElement('div'); grid.className = 'v5-atlas-compare-grid';
    for (const pose of selected) {
      const card = document.createElement('article'); const name = document.createElement('h4'); name.textContent = pose[locale()];
      const sanskrit = document.createElement('p'); sanskrit.className = 'sanskrit'; sanskrit.textContent = pose.sanskrit;
      const family = document.createElement('p'); family.textContent = pose.family;
      const cue = document.createElement('p'); cue.textContent = pose.cue[locale()];
      const variant = document.createElement('p'); variant.textContent = `${pose.variant[locale()]} ${pose.props[locale()]}`;
      const caution = document.createElement('p'); caution.textContent = pose.caution[locale()];
      card.append(name, sanskrit, family, cue, variant, caution); grid.append(card);
    }
    root.append(grid);
  }

  search.addEventListener('input', render);
  familyFilter.addEventListener('change', render);
  collectionFilter.addEventListener('change', render);
  document.querySelector('[data-v5-collection-save]').addEventListener('click', () => {
    const name = document.querySelector('#v5-collection-name').value.trim().slice(0, 48);
    const ids = [...selection.querySelectorAll('input:checked')].map(input => input.value);
    if (!name || !ids.length) return;
    collections = { ...collections, [name]: [...new Set(ids)] };
    save(COLLECTIONS_KEY, collections);
    document.querySelector('#v5-collection-name').value = '';
    renderControls(); render(); collectionFilter.value = `collection:${name}`; render();
  });
  document.querySelector('[data-v5-atlas-compare]').addEventListener('click', compareSelected);
  document.querySelector('[data-v5-atlas-add]').addEventListener('click', async () => {
    const text = strings(); const ids = selectedPoses().map(pose => pose.id);
    if (!ids.length || typeof window.YOGA_ADD_POSES !== 'function') { const count = document.querySelector('[data-v5-atlas-count]'); if (count) count.textContent = text.addFailed; return; }
    const added = await window.YOGA_ADD_POSES(ids);
    if (!added) return;
    const count = document.querySelector('[data-v5-atlas-count]'); if (count) count.textContent = text.added;
    location.hash = 'editor';
  });
  window.LUCARIO_RENDER_ATLAS = render;
  renderControls(); render();
  new MutationObserver(() => { renderControls(); render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
}
