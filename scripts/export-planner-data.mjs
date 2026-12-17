// Writes data/planner-data.json from the TOURNAMENTS and CITIES arrays in index.html.
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
const html = readFileSync('index.html', 'utf8');
const grab = (name) => {
  const start = html.indexOf(`const ${name}=[`);
  const end = html.indexOf('\n];', start);
  if (start < 0 || end < 0) throw new Error(`${name} not found in index.html`);
  return vm.runInNewContext(html.slice(start + `const ${name}=`.length, end + 2));
};
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined && o[k] !== '').map((k) => [k, o[k]]));
const tournaments = grab('TOURNAMENTS').map((t) => pick(t, ['id', 'name', 'host', 'startDate', 'endDate', 'teams', 'matches', 'winner']));
const cities = grab('CITIES').map((c) => ({
  ...pick(c, ['id', 'tournamentId', 'name', 'country', 'stadium', 'addr', 'capacity', 'weather', 'tz', 'highlights']),
  matches: (c.matches || []).map((m) => pick(m, ['date', 'time', 'home', 'away', 'stage'])),
  attractions: (c.attractions || []).map((a) => pick(a, ['name', 'category', 'desc', 'duration', 'tip'])),
  dining: (c.dining || []).map((d) => pick(d, ['name', 'cuisine', 'price', 'mustTry', 'tip'])),
  transport: (c.transport || []).map((x) => pick(x, ['mode', 'cost', 'time', 'steps', 'tip'])),
  neighborhoods: (c.neighborhoods || []).map((n) => pick(n, ['name', 'vibe', 'hotel', 'dist'])),
}));
writeFileSync('data/planner-data.json', JSON.stringify({ tournaments, cities }));
console.log(`planner-data.json: ${tournaments.length} tournaments, ${cities.length} cities`);
