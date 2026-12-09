const maxTitle = 100;
const maxNotes = 1000;
const time = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const safeText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';

export function sanitizeInvitation(value) {
  const title = safeText(value?.title, maxTitle);
  const when = value?.when;
  if (!title || typeof when !== 'string' || !time.test(when)) return null;
  const stamp = new Date(when + 'Z');
  if (!Number.isFinite(stamp.getTime()) || stamp.toISOString().slice(0, 16) !== when) return null;
  const names = (Array.isArray(value.names) ? value.names : []).slice(0, 12).map((name) => safeText(name, 100)).filter(Boolean);
  return { title, when, where: safeText(value.where, 200), note: safeText(value.note, maxNotes), names };
}

export function inviteHref(invite, base) {
  const url = new URL(base);
  const params = new URLSearchParams({ title: invite.title, when: invite.when, where: invite.where, note: invite.note });
  for (const name of invite.names) params.append('dish', name);
  url.hash = '/meghivo?' + params;
  return url.href;
}

export function parseInvitation(query) {
  if (typeof query !== 'string' || query.length > 32_000) return null;
  const params = new URLSearchParams(query);
  return sanitizeInvitation({
    title: params.get('title'), when: params.get('when'), where: params.get('where'),
    note: params.get('note'), names: params.getAll('dish'),
  });
}

export function inviteText(invite) {
  const lines = [invite.title, invite.when.replace('T', ' '), invite.where, invite.note].filter(Boolean);
  if (invite.names.length) lines.push('Menü', ...invite.names.map((name) => '• ' + name));
  return lines.join('\n');
}
