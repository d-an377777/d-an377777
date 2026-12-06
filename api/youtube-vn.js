const sources = [
  {url: 'https://chartslist.com/youtube/music/vn/', parser: parseChartsList},
  {url: 'https://yt-trends.sarojmeher.com/vietnam/music', parser: parseChart},
];
const ttl = 15 * 60 * 1000;
let cached;
let inflight;

function decode(text) {
  const named = {amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' '};
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== '#') return named[code] ?? entity;
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  }).trim();
}

function parseChart(html) {
  const items = html.matchAll(/<h5\s+class="card-title">\s*<a\s+href="https:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{11})"[^>]*>([^<]+)<\/a>\s*<\/h5>\s*<p[^>]*>Uploaded by:\s*([^<]+)<\/p>/gi);
  const tracks = [];
  const seen = new Set();
  for (const [, id, title, byline] of items) {
    if (seen.has(id)) continue;
    seen.add(id);
    tracks.push({rank: tracks.length + 1, id, title: decode(title), artist: decode(byline.replace(/ on [A-Z][a-z]{2} \d{1,2}, \d{4}\s*$/, ''))});
    if (tracks.length === 10) break;
  }
  if (tracks.length < 5) throw new Error('Unexpected chart format');
  return tracks;
}

function parseChartsList(html) {
  const rows = html.matchAll(/<div class="vt"><a href="\/youtube\/video\/([\w-]{11})\/[^"]*"><b>([^<]+)<\/b><\/a><a class="ch"[^>]*><small>([^<]+)<\/small>/gi);
  const tracks = Array.from(rows, ([, id, title, artist], index) => ({
    rank: index + 1, id, title: decode(title), artist: decode(artist),
  })).slice(0, 10);
  if (tracks.length < 5) throw new Error('Unexpected ChartsList format');
  return tracks;
}

async function fetchChart() {
  cached = await Promise.any(sources.map(async ({url, parser}) => {
    const response = await fetch(url, {
      headers: {accept: 'text/html', 'user-agent': 'Mozilla/5.0'},
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Chart unavailable');
    return {tracks: parser(await response.text()), fetchedAt: Date.now(), source: url};
  }));
  return cached;
}

module.exports = async function youtubeVietnam(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  try {
    if (!cached || Date.now() - cached.fetchedAt >= ttl) {
      inflight ??= fetchChart().finally(() => { inflight = null; });
      await inflight;
    }
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=900, stale-if-error=86400');
    return res.status(200).json(cached);
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    if (cached) return res.status(200).json({...cached, stale: true});
    return res.status(502).json({error: 'Chưa tải được bảng xếp hạng YouTube.'});
  }
};
