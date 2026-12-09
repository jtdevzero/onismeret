export const stages = { pending: 'Várakozik', active: 'Folyamatban', done: 'Kész' };

export function sanitizeWorkflow(raw, count, now) {
  return Array.from({ length: count }, (_, index) => {
    const source = Array.isArray(raw) ? raw[index] : null;
    const state = Object.hasOwn(stages, source?.state) ? source.state : 'pending';
    const minutes = Number.isInteger(source?.minutes) && source.minutes <= 720 && source.minutes > 0 ? source.minutes : 10;
    const started = Number.isSafeInteger(source?.started) && source.started > 0 && source.started <= now ? source.started : null;
    return { state: state === 'active' && !started ? 'pending' : state, minutes, started };
  });
}

export function updateTask(previous, { minutes, state }, now) {
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 720 || !Object.hasOwn(stages, state)) return null;
  const started = state === 'active' ? (previous.state === 'active' ? previous.started : now) : null;
  return { minutes, state, started };
}

export function remainingTaskMinutes(task, now) {
  return task.state === 'active' && task.started ? Math.ceil((task.started + task.minutes * 60_000 - now) / 60_000) : null;
}
