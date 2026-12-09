import { publishSoundtrack, SOUNDTRACK_REPOSITORY } from '../audio/publish-soundtrack.js';
import { esc } from './dom.js';
import { SCENES, EVENTS } from '../cine/registry.js';
import { MONSTERS } from '../data/monsters.js';
import { PLACES } from '../world/geo.js';
import { REGIONS } from '../data/regions.js';

const TYPES = {
  location: 'Location', character: 'Character', battle: 'Battle',
  cinematic: 'Cinematic event', phase: 'Cinematic phase',
};

export function openSoundtrack(ui, back) {
  const game = ui.g, library = game.sound.soundtrack;
  const panel = ui.open('wide', `<h2>Soundtrack</h2>
    <p>Import MP3, OGG or WAV tracks and assign them to a game context. Publish an assignment to make it available to all players.</p>
    <label>Import tracks <input type="file" accept=".mp3,.ogg,.wav" multiple disabled></label>
    <p role="status" aria-live="polite" data-status>Loading soundtrack…</p>
    <section data-library></section>
    <form hidden>
      <h3>Assign a track</h3>
      <div class="cols2">
        <label>Context <select name="kind">${Object.entries(TYPES).map(([key, title]) => `<option value="${key}">${title}</option>`).join('')}</select></label>
        <label>Target <input name="target" list="soundtrack-targets" required autocomplete="off"><datalist id="soundtrack-targets"></datalist></label>
        <label>Track <select name="trackId" required></select></label>
        <label>Start at (seconds) <input name="start" type="number" min="0" step="0.01" value="0" required></label>
        <label>Crossfade (seconds) <input name="fade" type="number" min="0" max="10" step="0.1" value="1.5" required></label>
        <label>Track volume (%) <input name="volume" type="number" min="0" max="100" value="100" required></label>
      </div>
      <label class="chk"><input type="checkbox" name="loop" checked> Loop track</label>
      <button type="submit" class="btn primary">Save assignment</button>
    </form>
    <section data-assignments></section>
    <form data-publication hidden>
      <h3>Publish to the game</h3>
      <p data-publication-label></p>
      <label>GitHub token <input type="password" name="githubToken" autocomplete="off" required></label>
      <p class="muted">Use a fine-grained token with Contents write access to ${SOUNDTRACK_REPOSITORY}. Publishing commits the audio and assignment to main. GitHub Pages serves them after its next deployment.</p>
      <div class="row"><button class="btn primary" type="submit">Publish to main</button><button class="btn" type="button" data-cancel>Cancel</button></div>
      <p role="status" aria-live="polite" data-publication-status></p>
    </form>
    <section data-shared></section>
    <div class="row"><button class="btn" data-close>Back to Settings</button></div>`,
  { onClose: () => ui.openSettings(back) });
  const find = (selector) => panel.querySelector(selector);
  const files = find('input[type=file]'), form = find('form'), fields = form.elements;
  const publication = find('[data-publication]'), publishStatus = find('[data-publication-status]');
  const tokenField = publication.elements.githubToken;
  let publishing = null;
  const closePublication = () => { publication.hidden = true; tokenField.value = ''; publishing = null; };
  find('[data-cancel]').onclick = closePublication;
  const status = find('[data-status]');
  const scenes = [...SCENES.values()], events = [...EVENTS.values()];
  const choices = {
    location: [...Object.values(PLACES).map((p) => p.name), ...Object.entries(REGIONS).map(([id, p]) => [id, p.full || p.name || id]),
      'Great Forest of Tob', 'Katze Plains', 'Lakeshore Marsh', 'Azerlisia Foothills', 'Eastern Hills', 'Re-Estize Borderlands', 'Grassland (an eerie mound)'],
    character: [...Object.values(game.S?.npcs || {}).map((n) => n.name), ...Object.values(MONSTERS).map((m) => m.name),
      ...scenes.flatMap((s) => Object.values(s.actors || {}).map((a) => a.name).filter(Boolean))],
    battle: ['All battles', 'Boss battles', ...events.map((e) => e.guards?.title).filter(Boolean)],
    cinematic: [...events, ...scenes].map((s) => [s.id, s.title || s.id]),
    phase: scenes.flatMap((s) => (s.sequences || [{ id: 'main' }]).map((q) => [`${s.id}/${q.id}`, `${s.title || s.id} · ${q.title || q.id}`])),
  };
  const targets = () => {
    find('datalist').innerHTML = [...new Map(choices[fields.kind.value].map((entry) => Array.isArray(entry) ? entry : [entry, entry]))]
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([value, label]) => `<option value="${esc(value)}" label="${esc(label)}"></option>`).join('');
  };
  fields.kind.onchange = targets;
  targets();

  let editing = null;
  const refresh = () => {
    const selected = fields.trackId.value;
    const tracks = [...library.tracks.values()].sort((a, b) => a.name.localeCompare(b.name));
    form.hidden = !tracks.length;
    find('[data-library]').innerHTML = tracks.length ? `<h3>Local tracks</h3>${tracks.map((t) => `
      <div class="saverow"><div><b>${esc(t.name)}</b><br><small>${Math.round(t.duration)} s</small></div>
      <button class="btn" data-remove="${t.id}">Remove track</button></div>`).join('')}` : '';
    fields.trackId.innerHTML = tracks.map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('');
    if (library.tracks.has(selected)) fields.trackId.value = selected;
    const rules = [...library.assignments.values()];
    find('[data-assignments]').innerHTML = rules.length ? `<h3>Assignments</h3>${rules.map((r, i) => `
      <div class="saverow"><div><b>${TYPES[r.kind]} · ${esc(r.target)}</b>
      <br><small>${esc(library.tracks.get(r.trackId)?.name || '')} · ${r.start}s start · ${r.fade}s fade · ${Math.round(r.volume * 100)}%${r.loop ? ' · Loop' : ''}</small></div>
      <div class="row"><button class="btn" data-publish="${i}">Publish to game</button><button class="btn" data-edit="${i}">Edit</button><button class="btn" data-delete="${i}">Remove assignment</button></div></div>`).join('')}` : '';
    const shared = [...library.sharedAssignments.values()];
    find('[data-shared]').innerHTML = shared.length ? `<h3>Shared soundtrack</h3>${shared.map((r) =>
      `<div class="saverow"><div><b>${esc(TYPES[r.kind] || r.kind)} · ${esc(r.target)}</b><br><small>${esc(library.sharedTracks.get(r.trackId)?.name || '')}</small></div></div>`).join('')}` : '';
    ui.bind(panel, '[data-publish]', (d) => {
      publishing = rules[d.publish];
      publication.hidden = false;
      publishStatus.textContent = '';
      find('[data-publication-label]').textContent = `${library.tracks.get(publishing.trackId).name} · ${publishing.target}`;
      tokenField.focus();
    });
    ui.bind(panel, '[data-remove]', (d) => act(() => library.remove(d.remove), 'Track and its assignments removed.'));
    ui.bind(panel, '[data-delete]', (d) => act(() => library.unassign(rules[d.delete].key), 'Assignment removed.'));
    ui.bind(panel, '[data-edit]', (d) => {
      const rule = rules[d.edit];
      editing = rule.key;
      for (const key of ['kind', 'target', 'trackId', 'start', 'fade']) fields[key].value = rule[key];
      fields.volume.value = rule.volume * 100;
      fields.loop.checked = rule.loop;
      targets();
      fields.target.focus();
    });
  };
  let busy = false;
  const act = async (run, message) => {
    if (busy) return;
    busy = files.disabled = true;
    try { await run(); status.textContent = message; } catch (error) { status.textContent = error.message; }
    finally { busy = files.disabled = false; refresh(); }
  };
  files.onchange = () => {
    const picked = [...files.files];
    files.value = '';
    if (!picked.length) return;
    act(async () => {
      const errors = [];
      for (const file of picked) {
        try { await library.import(file); } catch (error) { errors.push(`${file.name} — ${error.message}`); }
      }
      if (errors.length) throw new Error(errors.join(' '));
    }, 'Tracks imported.');
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    act(async () => {
      await library.assign({
        kind: fields.kind.value, target: fields.target.value, trackId: fields.trackId.value,
        start: +fields.start.value, fade: +fields.fade.value, volume: +fields.volume.value / 100, loop: fields.loop.checked,
      }, editing);
      editing = null;
    }, 'Assignment saved.');
  };
  publication.onsubmit = async (event) => {
    event.preventDefault();
    if (!publishing || busy) return;
    const assignment = publishing, token = tokenField.value;
    tokenField.value = '';
    busy = files.disabled = true;
    const button = publication.querySelector('button[type=submit]');
    button.disabled = true;
    publishStatus.textContent = 'Publishing to GitHub…';
    try {
      const sha = await publishSoundtrack({ token, assignment, track: library.tracks.get(assignment.trackId) });
      closePublication();
      status.textContent = `Published in ${sha.slice(0, 7)}. The track will be shared after GitHub Pages deploys.`;
    } catch (error) {
      publishStatus.textContent = error.message;
    } finally {
      button.disabled = busy = files.disabled = false;
    }
  };
  library.loadShared().then(refresh).catch(() => {});
  library.load().then(() => {
    files.disabled = false;
    status.textContent = '';
    refresh();
  }).catch(() => { status.textContent = 'Local soundtrack storage is unavailable in this browser.'; });
}
