// SupaHero ↔ Supabase. The global leaderboard lives in a Supabase Postgres table (public.scores, see
// supabase/migrations/0001_scores.sql) behind row level security: anyone may read it and post a row.
// Plain fetch against the project's REST API (PostgREST), so the game keeps running with no build step.
export const SUPABASE_URL = 'https://tadxcrjpnifvkoeemmbl.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_pKBoxpaREZLM1UtBlmk0Gw_I32VL3KI';   // publishable key: safe in the browser

const H = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' };
const rest = (path, init = {}) => fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { ...H, ...(init.headers || {}) } });

const DIFF_MULT = { easy: 0.6, normal: 1, hard: 1.5, extreme: 2 };
// one number for the board: K.O.s and chain, a bonus for the title, scaled by the difficulty
export function scoreOf({ win, stats: s, diff }) {
  const id = String(diff?.id || diff?.name || 'normal').toLowerCase(), m = DIFF_MULT[id] ?? (id.startsWith('ext') ? 2 : 1);
  const base = s.kos * 10 + (s.maxChain || 0) * 5 + (win ? 5000 + Math.max(0, 1800 - (s.time || 0)) * 2 : 0) - Math.round((s.dmg || 0) / 4);
  return Math.max(0, Math.min(200000, Math.round(base * m)));
}

export async function topScores(n = 10) {
  const r = await rest(`scores?select=name,hero,difficulty,win,kos,rank,score,created_at&order=score.desc,created_at.asc&limit=${n}`);
  if (!r.ok) throw new Error(`leaderboard ${r.status}`);
  return r.json();
}

export async function postScore(ctx, name) {
  const s = ctx.stats, row = {
    name: String(name || 'HERO').trim().slice(0, 16) || 'HERO', hero: String(ctx.char || '').slice(0, 24),
    difficulty: String(ctx.diff?.name || 'Normal').slice(0, 24), win: !!ctx.win, kos: s.kos | 0, max_chain: s.maxChain | 0,
    time_s: s.time | 0, rank: ctx.win && s.rank ? String(s.rank).slice(0, 2) : null, score: scoreOf(ctx),
  };
  const r = await rest('scores', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) });
  if (!r.ok) throw new Error(`post score ${r.status}`);
  return row;
}

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const boardHTML = (rows, mine) => rows.length
  ? `<ol>${rows.map((r) => `<li${mine && r.name === mine.name && r.score === mine.score ? ' class="me"' : ''}><b>${esc(r.name)}</b><small>${esc(r.hero)} · ${esc(r.difficulty)}${r.win ? ' · ' + esc(r.rank || 'WIN') : ''}</small><i>${r.score.toLocaleString()}</i></li>`).join('')}</ol>`
  : '<p>No scores yet. Be the first hero.</p>';

// fills a box with the live top list (and refreshes it on demand)
export async function paintBoard(box, n = 10, mine) {
  if (!box) return;
  try { box.innerHTML = boardHTML(await topScores(n), mine); } catch { box.innerHTML = '<p>Leaderboard offline.</p>'; }
}
