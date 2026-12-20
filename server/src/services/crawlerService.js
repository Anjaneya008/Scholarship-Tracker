// Picks which links on a list page are worth opening (scheme pages, guidelines, notices)
const KEEP = /scholar|scheme|fellowship|stipend|award|grant|yojana|bursar|financ|assistan|merit|prize|notice|circular|guideline|eligib|post.?matric|pre.?matric/i;
const SKIP = /login|log-in|register|sign.?in|sign.?up|logout|contact|faq|grievance|sitemap|privacy|terms|disclaimer|accessib|feedback|captcha|forgot|password|screen.?reader|facebook|twitter|instagram|youtube|linkedin|whatsapp|otrapplication|applicationform|nodal|officer|sanction|helpdesk|user.?manual|scholarshipeligibility/i;
const FILE = /\.(jpe?g|png|gif|svg|webp|css|js|ico|zip|rar|docx?|xlsx?|pptx?|mp4|mp3)(\?|$)/i;

const normalize = (u) => u.replace(/#.*$/, '').replace(/\/+$/, '');

function pickLinks(links, pageUrl, max = 20) {
  let base;
  try {
    base = new URL(pageUrl);
  } catch {
    return [];
  }

  const seen = new Set([normalize(pageUrl)]);
  const picked = [];

  for (const l of links) {
    let u;
    try {
      u = new URL(l.url);
    } catch {
      continue;
    }
    if (u.hostname !== base.hostname) continue;           // stay on the same website
    if (FILE.test(u.pathname + u.search)) continue;       // skip images, scripts, office files
    const hay = `${u.pathname} ${u.search} ${l.text}`;
    if (SKIP.test(hay) || !KEEP.test(hay)) continue;

    const key = normalize(u.href);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(u.href);
    if (picked.length >= max) break;
  }
  return picked;
}

module.exports = { pickLinks };