import { Component, useEffect, useState, type ReactNode } from 'react';
import { useStore } from '../core/store';

/** Shown when a new version of the app has been downloaded and is waiting. */
export function UpdateBanner() {
  const { save } = useStore();
  const hu = save.lang === 'hu';
  const [worker, setWorker] = useState<ServiceWorker | null>(null);
  useEffect(() => {
    const h = (e: Event) => setWorker((e as CustomEvent<ServiceWorker>).detail);
    window.addEventListener('microvita-update', h);
    return () => window.removeEventListener('microvita-update', h);
  }, []);
  if (!worker) return null;
  return (
    <div className="update-banner" role="status">
      <span>{hu ? 'Új verzió érhető el.' : 'A new version is available.'}</span>{' '}
      <button type="button" onClick={() => worker.postMessage('SKIP_WAITING')}>{hu ? 'Frissítés' : 'Update'}</button>{' '}
      <button type="button" onClick={() => setWorker(null)}>{hu ? 'Később' : 'Later'}</button>
    </div>
  );
}

/** Catches a failed lazy chunk (for example after an update removed an old file) and offers a reload. */
export class ChunkGuard extends Component<{ children: ReactNode; label: string; reload: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="update-banner">
        <span>{this.props.label}</span>{' '}
        <button type="button" onClick={() => window.location.reload()}>{this.props.reload}</button>
      </div>
    );
  }
}
