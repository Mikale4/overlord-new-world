// GitHub Pages serves the game directly from the repository. Publish the asset and
// its assignment in one commit so players never receive a rule with a missing file.
export const SOUNDTRACK_REPOSITORY = 'Mikale4/overlord-new-world';
export const SOUNDTRACK_MANIFEST = 'soundtrack/library.json';
const BRANCH = 'main';
const API = 'https://api.github.com/repos/' + SOUNDTRACK_REPOSITORY;
const MAX_BYTES = 25 * 1024 * 1024;

async function base64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let data = '';
  for (let i = 0; i < bytes.length; i += 0x4000) {
    data += String.fromCharCode(...bytes.subarray(i, i + 0x4000));
  }
  return btoa(data);
}

export async function publishSoundtrack({ token, track, assignment }, request = fetch) {
  const ext = track?.name.split('.').at(-1).toLowerCase();
  if (!/^[a-f0-9-]{32,36}$/.test(track?.id || '') || !['mp3', 'ogg', 'wav'].includes(ext) ||
      !track.blob?.size || track.blob.size > MAX_BYTES || assignment?.trackId !== track.id) {
    throw new Error('Choose an assigned MP3, OGG or WAV track up to 25 MiB.');
  }
  if (!token.trim()) throw new Error('Enter a GitHub token with Contents write access to this repository.');
  const github = async (path, method = 'GET', body, accept = 'application/vnd.github+json') => {
    const response = await request(API + path, {
      method, headers: { Accept: accept, Authorization: 'Bearer ' + token.trim(), 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => ({}));
      throw new Error(`GitHub declined the soundtrack update (${response.status}). ${detail.message || 'Try again.'}`);
    }
    return response.json();
  };

  const ref = await github('/git/ref/heads/' + BRANCH);
  const head = ref.object.sha;
  const [parent, manifest] = await Promise.all([
    github('/git/commits/' + head),
    github('/contents/' + SOUNDTRACK_MANIFEST + '?ref=' + head, 'GET', undefined, 'application/vnd.github.raw+json'),
  ]);
  if (!manifest.tracks || !manifest.assignments) throw new Error('The repository soundtrack catalog is invalid.');
  const path = `soundtrack/${track.id}.${ext}`;
  const tree = [];
  if (!Object.hasOwn(manifest.tracks, track.id)) {
    const asset = await github('/git/blobs', 'POST', { content: await base64(track.blob), encoding: 'base64' });
    tree.push({ path, mode: '100644', type: 'blob', sha: asset.sha });
    manifest.tracks[track.id] = { name: track.name, duration: track.duration, path };
  }
  manifest.assignments[assignment.key] = assignment;
  tree.push({ path: SOUNDTRACK_MANIFEST, mode: '100644', type: 'blob', content: JSON.stringify(manifest, null, 2) + '\n' });
  const next = await github('/git/trees', 'POST', { base_tree: parent.tree.sha, tree });
  const commit = await github('/git/commits', 'POST', { message: 'Publish soundtrack assignment', tree: next.sha, parents: [head] });
  // A concurrent push fails as a non-fast-forward. Reopening Publish reads the new main.
  await github('/git/refs/heads/' + BRANCH, 'PATCH', { sha: commit.sha, force: false });
  return commit.sha;
}
