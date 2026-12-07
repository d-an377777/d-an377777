const chartUrl = 'https://kworb.net/charts/tiktok/vn.html';
const chartTtl = 15 * 60 * 1000;
let cachedChart;
let pendingChart;

function decode(text) {
  const named = {amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' '};
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (code[0] !== '#') return named[code] ?? entity;
    const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
  }).trim();
}

function parseChart(html) {
  const tracks = [];
  const songs = new Set();
  const rows = html.matchAll(/<tr>\s*<td>(\d+)<\/td>\s*<td>[^<]*<\/td>\s*<td class="mp text">\s*<div>([^<]+)<\/div>/gi);
  for (const [, chartRank, label] of rows) {
    const [artist, ...parts] = decode(label).normalize('NFC').split(' - ');
    const title = parts.join(' - ');
    if (!artist || !/\bremix\b/i.test(title)) continue;
    const mainTitle = title.split(/\s+-\s+|\s*[([（]/)[0];
    const hasVietnameseSpelling = /[ăâđêôơư]/iu.test(mainTitle) ||
      /\p{Script=Latin}\p{M}/u.test(mainTitle.normalize('NFD'));
    if (!hasVietnameseSpelling || /\p{Script=Han}|\p{Script=Thai}|\p{Script=Hangul}|\p{Script=Katakana}|\p{Script=Hiragana}/u.test(mainTitle)) continue;
    const song = matchKey(mainTitle);
    if (songs.has(song)) continue;
    songs.add(song);
    tracks.push({artist, title, chartRank: Number(chartRank)});
  }
  if (!tracks.length) throw new Error('No Vietnamese remixes found');
  return tracks.slice(0, 25).map((track, index) => ({...track, rank: index + 1}));
}

async function refreshChart() {
  const response = await fetch(chartUrl, {headers: {accept: 'text/html', 'user-agent': 'Mozilla/5.0'}, signal: AbortSignal.timeout(8000)});
  if (!response.ok) throw new Error('Chart unavailable');
  cachedChart = {tracks: parseChart(await response.text()), fetchedAt: Date.now()};
  return cachedChart;
}

async function getChart(refresh = false) {
  if (cachedChart && Date.now() - cachedChart.fetchedAt < (refresh ? 60_000 : chartTtl)) return cachedChart;
  pendingChart ??= refreshChart().finally(() => { pendingChart = null; });
  try {
    return await pendingChart;
  } catch (error) {
    if (!cachedChart) throw error;
    return {...cachedChart, stale: true};
  }
}

function matchKey(text) {
  return String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    .replace(/đ/g, 'd').replace(/[^\p{L}\p{N}]/gu, '');
}

async function findPlayer(track) {
  const endpoint = new URL('https://itunes.apple.com/search');
  endpoint.search = new URLSearchParams({
    term: track.artist + ' ' + track.title.replace(/\s+-\s+/g, ' '),
    country: 'vn', entity: 'song', limit: '15',
  }).toString();
  const response = await fetch(endpoint, {signal: AbortSignal.timeout(6000)});
  if (!response.ok) throw new Error('Music catalog unavailable');
  const {results} = await response.json();
  const song = results.find(item => matchKey(item.trackName) === matchKey(track.title) &&
    matchKey(item.artistName) === matchKey(track.artist));
  if (!song?.trackViewUrl) return null;
  const url = new URL(song.trackViewUrl);
  if (url.origin !== 'https://music.apple.com' || !/^\/vn\/(album|song)\//.test(url.pathname)) return null;
  const trackId = url.searchParams.get('i');
  url.search = '';
  if (/^\d+$/.test(trackId ?? '')) url.searchParams.set('i', trackId);
  if (url.pathname.startsWith('/vn/album/') && !url.search) return null;
  return {url: url.href, embed: 'https://embed.music.apple.com' + url.pathname + url.search};
}

module.exports = async function tiktokVietnam(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const rank = req.query?.rank;
  if (rank !== undefined && (typeof rank !== 'string' || !/^(?:[1-9]|1\d|2[0-5])$/.test(rank))) {
    return res.status(400).json({error: 'Hạng bài hát không hợp lệ.'});
  }
  try {
    const refresh = !rank && req.query?.refresh === '1';
    const chart = await getChart(refresh);
    if (!rank) {
      res.setHeader('Cache-Control', chart.stale || refresh ? 'no-store' : 'public, max-age=0, s-maxage=900, stale-if-error=86400');
      return res.status(200).json(chart);
    }
    const track = chart.tracks.find(item => item.rank === Number(rank));
    if (!track) return res.status(404).json({error: 'Bài hát vừa rời bảng xếp hạng.'});
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({track, player: await findPlayer(track)});
  } catch {
    return res.status(502).json({error: rank ? 'Trình phát đang bận. Bạn có thể tìm bản remix trên TikTok.' : 'Chưa tải được bảng xếp hạng. Trang sẽ tự thử lại.'});
  }
};
