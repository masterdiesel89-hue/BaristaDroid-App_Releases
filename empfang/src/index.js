// Sammelstelle für anonyme Kaffeewerte. POST nimmt bis zu 12 Datensätze an, GET liefert alle.
// Gespeichert wird nur der geprüfte Datensatz selbst: keine IP-Adresse, keine Uhrzeit, keine Reihenfolge.
import { DurableObject } from 'cloudflare:workers';
import { clean } from './clean.js';

const MAX = 5000, PER_POST = 12, POSTS_PER_HOUR = 10, NEW_PER_DAY = 1000;
const head = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST' };
const say = (status, text) => new Response(text, { status, headers: head });

export class Sammlung extends DurableObject {
  // Zähler gegen Missbrauch. Sie stehen nur im Arbeitsspeicher und sind nach kurzer Ruhe weg.
  posts = new Map(); hour = 0;
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    // Die Kennung ist der Fingerabdruck des Inhalts. Dadurch verrät die Ablage nicht, was wann oder zusammen ankam, und Doppeltes fällt weg.
    this.sql.exec('CREATE TABLE IF NOT EXISTS werte (id TEXT PRIMARY KEY, json TEXT NOT NULL) WITHOUT ROWID');
    this.sql.exec('CREATE TABLE IF NOT EXISTS tag (id INTEGER PRIMARY KEY, tag TEXT NOT NULL, n INTEGER NOT NULL)');
  }
  add(rows, who) {
    const h = Math.floor(Date.now() / 36e5); if (h !== this.hour) { this.hour = h; this.posts.clear(); }
    const c = (this.posts.get(who) ?? 0) + 1; this.posts.set(who, c); if (c > POSTS_PER_HOUR) return 'oft';
    const today = new Date().toISOString().slice(0, 10), t = this.sql.exec('SELECT tag, n FROM tag WHERE id = 1').toArray()[0], n = t?.tag === today ? t.n : 0;
    if (n + rows.length > NEW_PER_DAY) return 'voll';
    for (const [id, json] of rows) this.sql.exec('INSERT OR IGNORE INTO werte (id, json) VALUES (?, ?)', id, json);
    this.sql.exec('INSERT INTO tag (id, tag, n) VALUES (1, ?, ?) ON CONFLICT (id) DO UPDATE SET tag = excluded.tag, n = excluded.n', today, n + rows.length);
    const over = this.sql.exec('SELECT count(*) AS n FROM werte').one().n - MAX;
    if (over > 0) this.sql.exec('DELETE FROM werte WHERE id IN (SELECT id FROM werte ORDER BY random() LIMIT ?)', over);
    return 'ok';
  }
  all() { return '{"v":1,"records":[' + this.sql.exec('SELECT json FROM werte ORDER BY id').toArray().map((r) => r.json).join(',\n') + ']}'; }
}

const print = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export default {
  async fetch(req, env) {
    const db = env.SAMMLUNG.get(env.SAMMLUNG.idFromName('alle'));
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
    if (req.method === 'GET') return new Response(await db.all(), { headers: { ...head, 'content-type': 'application/json', 'cache-control': 'public, max-age=600' } });
    if (req.method !== 'POST') return say(405, 'GET oder POST');
    if (Number(req.headers.get('content-length') ?? 0) > 20000) return say(413, 'zu groß');
    const text = await req.text(); if (text.length > 20000) return say(413, 'zu groß');
    let list = []; try { list = JSON.parse(text).records.slice(0, PER_POST).map(clean).filter(Boolean).map((r) => JSON.stringify(r)); } catch { /* bleibt leer */ }
    if (!list.length) return say(400, 'keine gültigen Daten');
    const got = await db.add(await Promise.all(list.map(async (j) => [await print(j), j])), req.headers.get('cf-connecting-ip') ?? '');
    return got === 'ok' ? say(200, 'ok') : say(429, got === 'oft' ? 'zu oft, später noch einmal' : 'für heute voll');
  },
};
