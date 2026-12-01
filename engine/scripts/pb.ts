/**
 * PAPER BILLIONS production control system — the START workflow.
 * Persistent state: paper_billions/WORKFLOW/state.json. Claude drives research/writing with its tools;
 * this CLI owns the deterministic parts: menus, validation, state, episode allocation, voice lock,
 * narration manifests, thumbnails, chapters, packaging and QC gates.
 *
 *   start                       show the 22-category menu (never creates an episode)
 *   category <n> [--topic "…"]  choose a category (21 = custom topic) → research brief
 *   candidates <file.json>      ingest exactly 10 researched topics (validated) → ranked menu
 *   more | back                 research another 10 | return to the previous menu
 *   select <rank> | custom "<topic>"   lock a topic → allocate EPISODE_XXX (idempotent)
 *   stage <name> [EP]           record production stage
 *   voice-check [EP] [--remaining N]   verify TEST_000 narrator lock + quota estimate (exit 2 = STOP)
 *   narration-plan [EP]         segment manifest + pronunciation warnings + char count
 *   thumbs [EP]                 render 3 thumbnail concepts + selected thumbnail
 *   chapters [EP]               chapters from the real final timeline
 *   package [EP]                QC report + completeness check → awaiting_approval
 *   status | reset --confirm
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const PB = path.resolve(ROOT, '../paper_billions');
const WF = path.join(PB, 'WORKFLOW');
const STATE = path.join(WF, 'state.json');
const CATS = JSON.parse(fs.readFileSync(path.join(PB, 'CONFIG/categories.json'), 'utf8')).categories as {id: number; code: string; name: string; subtopics: string[]; recency: string; mode: string}[];
const STAGES = ['idle', 'category_select', 'researching', 'topic_select', 'dossier', 'script', 'storyboard', 'voice', 'audio', 'animation', 'render', 'thumbnail', 'seo', 'qc', 'awaiting_approval', 'approved', 'blocked'] as const;
type Stage = typeof STAGES[number];
type Candidate = {rank: number; title: string; subject: string; summary: string; why_now: string; conflict: string; revelation: string; public_interest: string;
  visuals: string[]; source_reliability: string; duration: string; score: number; sources: {outlet: string; url: string; published: string}[];
  score_breakdown?: Record<string, number>};
type State = {
  version: 1; stage: Stage; menu: 'categories' | 'topics' | 'none';
  category: {id: number; name: string} | null; customTopic?: string;
  candidates: {file: string; category: number; created: string}[];
  activeEpisode: string | null;
  episodes: Record<string, {topic: Candidate | {title: string; custom: true}; category: string; created: string; stage: Stage; approvals: Record<string, string>; render: string; voice: string; quotaNote?: string}>;
  history: {t: string; event: string}[];
};

const now = () => new Date().toISOString();
const load = (): State => fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, 'utf8')) :
  {version: 1, stage: 'idle', menu: 'none', category: null, candidates: [], activeEpisode: null, episodes: {}, history: []};
const save = (s: State, event: string) => {s.history.push({t: now(), event}); s.history = s.history.slice(-200); fs.mkdirSync(WF, {recursive: true}); const tmp = STATE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(s, null, 1)); fs.renameSync(tmp, STATE);};
const log = (ep: string, m: string) => fs.appendFileSync(path.join(PB, 'PRODUCTION_LOG.md'), `- ${now()} · ${ep} · ${m}\n`);
const die = (m: string, code = 1): never => {console.error(`✖ ${m}`); process.exit(code);};
const epDir = (ep: string) => path.join(PB, 'EPISODES', ep);
const pickEp = (s: State, arg?: string) => arg && arg.startsWith('EPISODE_') ? arg : s.activeEpisode ?? die('no active episode (select a topic first)');
const hr = () => console.log('─'.repeat(78));

function showCategories(s: State) {
  console.log('\nPAPER BILLIONS — choose a documentary category (reply with the number):\n');
  for (const c of CATS) {
    console.log(`  ${c.code} — ${c.name}`);
    console.log(`       ${c.subtopics.join(' · ')}`);
  }
  if (s.activeEpisode && !['approved', 'awaiting_approval'].includes(s.episodes[s.activeEpisode]?.stage)) {
    hr(); console.log(`Note: ${s.activeEpisode} ("${s.episodes[s.activeEpisode].topic.title}") is in progress at stage "${s.episodes[s.activeEpisode].stage}". It is kept; picking a category starts research for a NEW topic only after you select one.`);
  }
}

function showCandidates(file: string) {
  const b = JSON.parse(fs.readFileSync(file, 'utf8')) as {researched_at: string; category: string; candidates: Candidate[]};
  console.log(`\nTop 10 — ${b.category} (researched ${b.researched_at})\n`);
  for (const c of b.candidates) {
    hr();
    console.log(`#${c.rank}  ${c.title}   [score ${c.score}/100 · ${c.duration}]`);
    console.log(`   Subject: ${c.subject}`);
    console.log(`   Story: ${c.summary}`);
    console.log(`   Why now: ${c.why_now}`);
    console.log(`   Conflict: ${c.conflict}`);
    console.log(`   Revelation: ${c.revelation}`);
    console.log(`   Public interest: ${c.public_interest}`);
    console.log(`   Visuals: ${c.visuals.join('; ')}`);
    console.log(`   Source reliability: ${c.source_reliability}`);
    console.log(`   Sources: ${c.sources.map((x) => `${x.outlet} (${x.published}) ${x.url}`).join(' | ')}`);
  }
  hr(); console.log('Reply with 1–10 to select · "more" to research another 10 · "back" for categories · "custom <topic>" for your own topic.');
}

function validateCandidates(b: {candidates?: Candidate[]; researched_at?: string; category?: string}) {
  const errs: string[] = [];
  if (!b.researched_at || !b.category) errs.push('missing researched_at/category');
  const c = b.candidates ?? [];
  if (c.length !== 10) errs.push(`need exactly 10 candidates, got ${c.length}`);
  const req: (keyof Candidate)[] = ['rank', 'title', 'subject', 'summary', 'why_now', 'conflict', 'revelation', 'public_interest', 'visuals', 'source_reliability', 'duration', 'score', 'sources'];
  c.forEach((x, i) => {
    for (const k of req) if (x[k] === undefined || x[k] === '' || (Array.isArray(x[k]) && !(x[k] as unknown[]).length)) errs.push(`#${i + 1} missing ${k}`);
    if (x.rank !== i + 1) errs.push(`#${i + 1} rank out of order`);
    if (!(x.score >= 0 && x.score <= 100)) errs.push(`#${i + 1} score not 0–100`);
    for (const s of x.sources ?? []) {if (!/^https?:\/\//.test(s.url)) errs.push(`#${i + 1} bad url ${s.url}`); if (!/^\d{4}-\d{2}-\d{2}/.test(s.published ?? '')) errs.push(`#${i + 1} source without publication date: ${s.url}`);}
    if (x.score_breakdown) {const sum = Object.values(x.score_breakdown).reduce((a, v) => a + v, 0); if (Math.abs(sum - x.score) > 1) errs.push(`#${i + 1} score ${x.score} ≠ breakdown sum ${sum}`);}
  });
  for (let i = 1; i < c.length; i++) if (c[i].score > c[i - 1].score) errs.push(`ranking not sorted by score at #${i + 1}`);
  // distinct angles: near-duplicate subjects are rejected
  const norm = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]/g, '').split(' ').filter((w) => w.length > 3));
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const a = norm(c[i].subject), b2 = norm(c[j].subject); const inter = [...a].filter((w) => b2.has(w)).length;
    if (inter / Math.max(1, Math.min(a.size, b2.size)) > 0.8) errs.push(`#${i + 1} and #${j + 1} look like the same story (subjects overlap)`);
  }
  return errs;
}

function allocateEpisode(s: State): string {
  const dir = path.join(PB, 'EPISODES');
  const nums = fs.readdirSync(dir).map((d) => /^EPISODE_(\d{3})$/.exec(d)?.[1]).filter(Boolean).map(Number);
  const known = Object.keys(s.episodes).map((e) => Number(e.slice(8)));
  const n = Math.max(0, ...nums, ...known) + 1;
  const ep = `EPISODE_${String(n).padStart(3, '0')}`;
  for (const d of ['research', 'research/source_archive', 'script', 'storyboard', 'assets', 'audio/vo', 'scenes', 'renders', 'final', 'thumbnail', 'seo', 'qc']) fs.mkdirSync(path.join(dir, ep, d), {recursive: true});
  return ep;
}

function lockVoice(ep: string): string {
  const lock = JSON.parse(fs.readFileSync(path.join(PB, 'CONFIG/voice.lock.json'), 'utf8'));
  const cfg = JSON.parse(fs.readFileSync(path.join(PB, 'CONFIG/voice.json'), 'utf8'));
  const drift = ['voice_id', 'model_id'].filter((k) => cfg.narrator[k] !== lock[k]);
  if (drift.length) die(`STOP: CONFIG/voice.json narrator ${drift.join(', ')} differs from the TEST_000 lock (${lock.voice_name}, ${lock.model_id}). Not substituting a voice.`, 2);
  fs.writeFileSync(path.join(epDir(ep), 'audio/voice_settings.json'), JSON.stringify({...lock, locked_from: 'CONFIG/voice.lock.json', pronunciation_dictionary: cfg.pronunciation_dictionary, delivery_rules: cfg.delivery_rules}, null, 1));
  return `${lock.voice_name} (${lock.voice_id}, ${lock.model_id})`;
}

type Seg = {id: string; scene?: string; text: string; refs?: string[]};
function segments(ep: string): Seg[] {
  const f = path.join(epDir(ep), 'script/script.json');
  if (!fs.existsSync(f)) die(`no script at ${path.relative(PB, f)} (stage "script" must be completed and saved first)`);
  return JSON.parse(fs.readFileSync(f, 'utf8')).segments;
}

const cmds: Record<string, (a: string[]) => void> = {
  help: () => console.log(fs.readFileSync(import.meta.filename, 'utf8').split('*/')[0]),
  start: () => {const s = load(); s.stage = s.activeEpisode && !['approved', 'awaiting_approval'].includes(s.episodes[s.activeEpisode]?.stage) ? s.stage : 'category_select'; s.menu = 'categories'; save(s, 'START'); showCategories(s);},
  category: (a) => {
    const s = load(); const q = a.filter((x) => !x.startsWith('--')).join(' ');
    const c = CATS.find((x) => String(x.id) === q.replace(/^0/, '') || x.code === q || x.name.toLowerCase() === q.toLowerCase()) ?? die(`unknown category "${q}"`);
    const ti = a.indexOf('--topic');
    if (c.mode === 'custom' && ti < 0) die('CUSTOM TOPIC: pass --topic "<your topic or company>"');
    s.category = {id: c.id, name: c.name}; s.customTopic = ti >= 0 ? a[ti + 1] : undefined; s.stage = 'researching'; s.menu = 'none';
    save(s, `category ${c.code} ${c.name}`);
    const prev = s.candidates.filter((x) => x.category === c.id).flatMap((x) => JSON.parse(fs.readFileSync(x.file, 'utf8')).candidates.map((k: Candidate) => k.title));
    console.log(JSON.stringify({research_brief: {
      category: `${c.code} ${c.name}`, subtopics: c.subtopics, custom_topic: s.customTopic ?? null,
      recency: c.recency === 'news' ? 'prioritise last 24 h and 7 days; older stories only with a significant new development' : 'current developments first; evergreen/historical allowed when a current hook exists',
      today: now().slice(0, 10),
      priority_sources: ['Reuters', 'AP', 'Bloomberg', 'Financial Times', 'WSJ', 'CNBC', 'BBC', 'official government (.gov)', 'company IR', 'SEC EDGAR', 'central banks', 'international organisations'],
      demand_signals: 'vidIQ (trending videos, keyword research, outliers) where available; never invent search volumes',
      output: `write exactly 10 candidates to paper_billions/WORKFLOW/candidates/<timestamp>-cat${c.code}.json and run: pb candidates <file>`,
      required_fields: ['rank', 'title', 'subject', 'summary', 'why_now', 'conflict', 'revelation', 'public_interest', 'visuals[]', 'source_reliability', 'duration', 'score', 'score_breakdown{relevance20,interest20,story20,impact15,visual15,competition10}', 'sources[{outlet,url,published YYYY-MM-DD}]'],
      exclude_previous_titles: prev,
    }}, null, 1));
  },
  candidates: (a) => {
    const s = load(); if (!s.category) die('pick a category first');
    const src = path.resolve(a[0] ?? die('usage: candidates <file.json>'));
    const b = JSON.parse(fs.readFileSync(src, 'utf8'));
    const errs = validateCandidates(b);
    if (errs.length) die(`candidate file rejected:\n  - ${errs.join('\n  - ')}`);
    fs.mkdirSync(path.join(WF, 'candidates'), {recursive: true});
    const dest = path.join(WF, 'candidates', path.basename(src));
    if (path.resolve(dest) !== src) fs.copyFileSync(src, dest);
    s.candidates.push({file: dest, category: s.category!.id, created: now()}); s.stage = 'topic_select'; s.menu = 'topics';
    save(s, `candidates ${path.basename(dest)}`); showCandidates(dest);
  },
  more: () => {const s = load(); if (!s.category) die('no category'); cmds.category([String(s.category!.id), ...(s.customTopic ? ['--topic', s.customTopic] : [])]);},
  back: () => {const s = load();
    if (s.menu === 'topics' || s.stage === 'researching' || s.stage === 'topic_select') {s.menu = 'categories'; s.stage = 'category_select'; save(s, 'back → categories'); showCategories(s);}
    else if (s.candidates.length) {s.menu = 'topics'; s.stage = 'topic_select'; save(s, 'back → topics'); showCandidates(s.candidates.at(-1)!.file);}
    else {showCategories(s);}},
  select: (a) => {
    const s = load(); const last = s.candidates.at(-1) ?? die('no candidate list');
    const rank = Number(a[0]); const b = JSON.parse(fs.readFileSync(last.file, 'utf8'));
    const topic: Candidate = b.candidates.find((c: Candidate) => c.rank === rank) ?? die(`no topic #${a[0]}`);
    const existing = Object.entries(s.episodes).find(([, e]) => e.topic.title === topic.title);
    if (existing) {s.activeEpisode = existing[0]; save(s, `re-select ${existing[0]} (no duplicate)`); console.log(`↺ "${topic.title}" is already ${existing[0]} (stage ${existing[1].stage}). Resuming it — no duplicate created.`); return;}
    const ep = allocateEpisode(s);
    fs.writeFileSync(path.join(epDir(ep), 'research/topic.json'), JSON.stringify({episode: ep, category: b.category, researched_at: b.researched_at, selected_at: now(), topic, candidates_file: path.relative(PB, last.file)}, null, 1));
    const voice = lockVoice(ep);
    s.episodes[ep] = {topic, category: b.category, created: now(), stage: 'dossier', approvals: {topic: now()}, render: 'not started', voice};
    s.activeEpisode = ep; s.stage = 'dossier'; s.menu = 'none';
    save(s, `select #${rank} → ${ep}`); log(ep, `topic selected: "${topic.title}" (${b.category}); voice locked: ${voice}`);
    console.log(`✔ ${ep} created for "${topic.title}". Voice locked: ${voice}. Next: research dossier.`);
  },
  custom: (a) => {
    const s = load(); const title = a.join(' ').trim() || die('usage: custom "<topic>"');
    const existing = Object.entries(s.episodes).find(([, e]) => e.topic.title === title);
    if (existing) {s.activeEpisode = existing[0]; save(s, `re-select ${existing[0]}`); console.log(`↺ already ${existing[0]}`); return;}
    const ep = allocateEpisode(s);
    fs.writeFileSync(path.join(epDir(ep), 'research/topic.json'), JSON.stringify({episode: ep, category: 'CUSTOM TOPIC', selected_at: now(), topic: {title, custom: true}}, null, 1));
    const voice = lockVoice(ep);
    s.episodes[ep] = {topic: {title, custom: true}, category: 'CUSTOM TOPIC', created: now(), stage: 'dossier', approvals: {topic: now()}, render: 'not started', voice};
    s.activeEpisode = ep; s.stage = 'dossier'; save(s, `custom → ${ep}`); log(ep, `custom topic: "${title}"`);
    console.log(`✔ ${ep} created for custom topic "${title}".`);
  },
  stage: (a) => {
    const s = load(); const st = a[0] as Stage; if (!STAGES.includes(st)) die(`stage must be one of ${STAGES.join(', ')}`);
    const ep = pickEp(s, a[1]); s.episodes[ep].stage = st; s.stage = st;
    if (a.includes('--render')) s.episodes[ep].render = a[a.indexOf('--render') + 1];
    if (a.includes('--note')) s.episodes[ep].quotaNote = a[a.indexOf('--note') + 1];
    save(s, `${ep} stage → ${st}`); log(ep, `stage → ${st}`); console.log(`${ep}: ${st}`);
  },
  'voice-check': (a) => {
    const s = load(); const ep = pickEp(s, a[0]); const v = lockVoice(ep);
    const segs = segments(ep); const chars = segs.reduce((n, x) => n + x.text.length, 0);
    const todo = segs.filter((x) => !fs.existsSync(path.join(epDir(ep), 'audio/vo', `${x.id}.mp3`)));
    const need = todo.reduce((n, x) => n + x.text.length, 0);
    const ri = a.indexOf('--remaining'); const remaining = ri >= 0 ? Number(a[ri + 1]) : NaN;
    console.log(JSON.stringify({voice: v, segments: segs.length, script_chars: chars, already_generated: segs.length - todo.length, chars_to_generate: need, quota_remaining: Number.isNaN(remaining) ? 'unknown — run ElevenLabs account_get_usage' : remaining}, null, 1));
    if (!Number.isNaN(remaining) && need > remaining) {s.episodes[ep].quotaNote = `needs ${need} chars, ${remaining} remaining`; save(s, `${ep} quota STOP`); log(ep, `STOP quota: needs ${need} chars, ${remaining} remaining`); die(`STOP: narration needs ${need} characters but only ${remaining} remain on the ElevenLabs plan.`, 2);}
  },
  'narration-plan': (a) => {
    const s = load(); const ep = pickEp(s, a[0]); const segs = segments(ep);
    const dict = JSON.parse(fs.readFileSync(path.join(PB, 'CONFIG/voice.json'), 'utf8')).pronunciation_dictionary as Record<string, string>;
    const warn: string[] = [];
    for (const g of segs) {
      for (const m of g.text.matchAll(/\$[\d.,]+\s?[BMKT]\b|\d+(\.\d+)?%|\b[A-Z]{2,6}\b/g)) {const t = m[0]; if (/^\$|%/.test(t)) warn.push(`${g.id}: write "${t}" as spoken words`); else if (!dict[t] && !['US', 'AI', 'CEO', 'IPO'].includes(t)) warn.push(`${g.id}: acronym "${t}" — check pronunciation`);}
    }
    const manifest = segs.map((g) => ({...g, file: `audio/vo/${g.id}.mp3`, chars: g.text.length, generated: fs.existsSync(path.join(epDir(ep), 'audio/vo', `${g.id}.mp3`))}));
    fs.writeFileSync(path.join(epDir(ep), 'audio/narration_manifest.json'), JSON.stringify(manifest, null, 1));
    console.log(`${segs.length} segments · ${manifest.reduce((n, x) => n + x.chars, 0)} chars · ${manifest.filter((x) => !x.generated).length} to generate`);
    if (warn.length) console.log('Pronunciation checks:\n  ' + [...new Set(warn)].join('\n  '));
  },
  thumbs: (a) => {
    const s = load(); const ep = pickEp(s, a[0]); const d = epDir(ep);
    const conf = JSON.parse(fs.readFileSync(path.join(d, 'thumbnail/concepts.json'), 'utf8'));
    if (conf.concepts?.length !== 3) die('thumbnail/concepts.json needs exactly 3 concepts');
    conf.concepts.forEach((c: unknown, i: number) => {
      const props = path.join(d, 'thumbnail', `.props-${i + 1}.json`);
      fs.writeFileSync(props, JSON.stringify({thumb: c}));
      execFileSync('npx', ['remotion', 'still', 'remotion/index.ts', 'PaperThumbnail', path.join(d, 'thumbnail', `concept-${i + 1}.png`), `--props=${props}`, '--browser-executable=/opt/pw-browsers/chromium', '--gl=angle'], {cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit']});
      fs.rmSync(props);
    });
    const sel = conf.selected ?? die('concepts.json needs "selected" (1–3)');
    // YouTube limit 2 MB: write JPEG
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(d, 'thumbnail', `concept-${sel}.png`), '-q:v', '2', path.join(d, 'thumbnail', 'thumbnail.jpg')]);
    const kb = fs.statSync(path.join(d, 'thumbnail/thumbnail.jpg')).size / 1024;
    if (kb > 2000) die(`thumbnail ${kb.toFixed(0)} KB exceeds 2 MB`);
    s.episodes[ep].stage = 'thumbnail'; save(s, `${ep} thumbnails`); log(ep, `3 thumbnail concepts rendered; selected #${sel} (${kb.toFixed(0)} KB)`);
    console.log(`✔ concept-1..3.png + thumbnail.jpg (concept ${sel}, ${kb.toFixed(0)} KB)`);
  },
  chapters: (a) => {
    const s = load(); const ep = pickEp(s, a[0]); const d = epDir(ep);
    const sb = JSON.parse(fs.readFileSync(path.join(d, 'storyboard/episode.json'), 'utf8'));
    const fin = path.join(d, 'final', `${ep}.mp4`);
    const total = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', fin]).toString());
    const ch: {t: number; title: string}[] = sb.chapters ?? die('storyboard/episode.json has no "chapters"');
    const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    const errs: string[] = [];
    if (ch[0]?.t !== 0) errs.push('first chapter must start at 0:00');
    if (ch.length < 3) errs.push('YouTube needs ≥ 3 chapters');
    ch.forEach((c, i) => {const end = ch[i + 1]?.t ?? total; if (end - c.t < 10) errs.push(`chapter "${c.title}" shorter than 10 s`); if (c.t >= total) errs.push(`chapter "${c.title}" starts after the video ends`);});
    if (errs.length) die(`chapters invalid:\n  - ${errs.join('\n  - ')}`);
    const txt = ch.map((c) => `${mmss(c.t)} ${c.title}`).join('\n');
    fs.writeFileSync(path.join(d, 'seo/chapters.txt'), txt + '\n');
    console.log(txt);
  },
  package: (a) => {
    const s = load(); const ep = pickEp(s, a[0]); const d = epDir(ep);
    const req = ['research/topic.json', 'research/dossier.md', 'research/sources.md', 'script/script.md', 'script/script.json', 'storyboard/episode.json', 'storyboard/storyboard.md',
      'audio/voice_settings.json', 'audio/narration_manifest.json', `final/${ep}.mp4`, 'thumbnail/concept-1.png', 'thumbnail/concept-2.png', 'thumbnail/concept-3.png', 'thumbnail/thumbnail.jpg', 'thumbnail/concepts.json',
      'seo/titles.md', 'seo/description.md', 'seo/tags.txt', 'seo/hashtags.txt', 'seo/chapters.txt', 'seo/pinned_comment.md', 'seo/seo_report.md', 'seo/thumbnail_metadata.json'];
    const missing = req.filter((f) => !fs.existsSync(path.join(d, f)));
    let qc = '';
    try {qc = execFileSync('npx', ['tsx', 'scripts/paper.ts', 'qc', ep], {cwd: ROOT}).toString();} catch (e) {qc = String((e as {stdout?: Buffer}).stdout ?? e);}
    const titles = fs.existsSync(path.join(d, 'seo/titles.md')) ? (fs.readFileSync(path.join(d, 'seo/titles.md'), 'utf8').match(/^\d\.\s/gm) ?? []).length : 0;
    const pass = !missing.length && /qc PASS/.test(qc) && titles >= 5;
    const report = `# QC report — ${ep}\n\nGenerated ${now()}\n\n## Video QC (engine/scripts/paper.ts qc)\n\`\`\`\n${qc.trim()}\n\`\`\`\n\n## Package completeness\n${req.map((f) => `- [${missing.includes(f) ? ' ' : 'x'}] ${f}`).join('\n')}\n\n- Title alternatives: ${titles} (need 5)\n\n## Result: ${pass ? 'READY FOR APPROVAL' : 'NOT READY'}\n\nPublishing requires explicit user approval. Nothing has been uploaded.\n`;
    fs.writeFileSync(path.join(d, 'qc/QC_REPORT.md'), report);
    s.episodes[ep].stage = pass ? 'awaiting_approval' : 'qc'; s.stage = s.episodes[ep].stage; save(s, `${ep} package ${pass ? 'ready' : 'incomplete'}`);
    log(ep, `package ${pass ? 'READY FOR APPROVAL' : 'NOT READY'}${missing.length ? ` (missing: ${missing.join(', ')})` : ''}`);
    console.log(report);
    if (!pass) process.exit(3);
  },
  status: () => {const s = load(); console.log(JSON.stringify({stage: s.stage, menu: s.menu, category: s.category, activeEpisode: s.activeEpisode, episode: s.activeEpisode ? s.episodes[s.activeEpisode] : null, candidateBatches: s.candidates.length}, null, 1));},
  reset: (a) => {if (!a.includes('--confirm')) die('reset clears menu state only (episodes and files are kept). Re-run with --confirm.'); const s = load(); s.stage = 'idle'; s.menu = 'none'; s.category = null; s.activeEpisode = null; save(s, 'reset (episodes kept)'); console.log('state reset; episodes kept.');},
};

const [c, ...args] = process.argv.slice(2);
(cmds[c ?? 'help'] ?? (() => die(`unknown command "${c}"`)))(args);
