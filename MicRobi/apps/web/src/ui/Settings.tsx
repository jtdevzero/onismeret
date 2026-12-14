import { useRef, useState } from 'react';
import { parseSave, serialize } from '../core/save';
import { useStore } from '../core/store';
import type { AgeMode, ColorMode, ContrastMode, FontScale, Lang, ThemeId } from '../core/types';
import type { MsgKey } from '../i18n';

const THEMES: ThemeId[] = ['wonder', 'science', 'nexus'];
const MODES: ColorMode[] = ['auto', 'light', 'dark'];
const FONTS: FontScale[] = ['normal', 'large', 'xlarge'];
const CONTRASTS: ContrastMode[] = ['normal', 'high'];
const AGES: AgeMode[] = ['little', 'junior', 'young', 'adult', 'expert', 'teacher'];

export function Settings() {
  const { t, save, update, replace, reset, recovered } = useStore();
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const exportSave = () => {
    const blob = new Blob([serialize(save)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'microvita-save.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importSave = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2_000_000) return setMsg(t('set.importInvalid'));
    const res = parseSave(await f.text());
    if (res.ok) {
      replace(res.data);
      setMsg(t('set.imported'));
    } else {
      const key = { invalid: 'set.importInvalid', corrupt: 'set.importCorrupt', unsupported: 'set.importUnsupported' } as const;
      setMsg(t(key[res.reason]));
    }
    if (file.current) file.current.value = '';
  };

  const erase = () => {
    if (window.confirm(t('set.eraseConfirm'))) {
      reset();
      setMsg(t('set.erased'));
    }
  };

  return (
    <section aria-labelledby="set-h">
      <h1 id="set-h">{t('set.title')}</h1>
      {recovered && <p className="review review-draft" role="alert">{t('set.recovered')}</p>}
      <p className="muted">{t('set.privacy')}</p>

      <label className="field">
        <span>{t('set.lang')}</span>
        <select value={save.lang} onChange={(e) => update({ lang: e.target.value as Lang })}>
          <option value="hu">Magyar</option>
          <option value="en">English</option>
        </select>
      </label>
      <label className="field">
        <span>{t('set.theme')}</span>
        <select value={save.theme} onChange={(e) => update({ theme: e.target.value as ThemeId })}>
          {THEMES.map((x) => <option key={x} value={x}>{t(`theme.${x}` as MsgKey)}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t('set.mode')}</span>
        <select value={save.mode} onChange={(e) => update({ mode: e.target.value as ColorMode })}>
          {MODES.map((x) => <option key={x} value={x}>{t(`mode.${x}` as MsgKey)}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t('set.font')}</span>
        <select value={save.fontScale} onChange={(e) => update({ fontScale: e.target.value as FontScale })}>
          {FONTS.map((x) => <option key={x} value={x}>{t(`font.${x}` as MsgKey)}</option>)}
        </select>
      </label>
      <label className="field">
        <span>{t('set.contrast')}</span>
        <select value={save.contrast} onChange={(e) => update({ contrast: e.target.value as ContrastMode })}>
          {CONTRASTS.map((x) => <option key={x} value={x}>{t(`contrast.${x}` as MsgKey)}</option>)}
        </select>
      </label>
      <label className="opt">
        <input type="checkbox" checked={save.readable} onChange={(e) => update({ readable: e.target.checked })} />
        {t('set.readable')}
      </label>
      <label className="field">
        <span>{t('set.age')}</span>
        <select value={save.ageMode} onChange={(e) => update({ ageMode: e.target.value as AgeMode })}>
          {AGES.map((x) => <option key={x} value={x}>{t(`age.${x}` as MsgKey)}</option>)}
        </select>
      </label>
      {save.ageMode === 'teacher' && <p className="muted">{t('set.teacherNote')}</p>}

      <h2>{t('set.save')}</h2>
      <div className="row">
        <button type="button" onClick={exportSave}>{t('set.export')}</button>
        <label className="btn">
          {t('set.import')}
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void importSave(e.target.files?.[0])} />
        </label>
        <button type="button" className="danger" onClick={erase}>{t('set.erase')}</button>
      </div>
      <p role="status">{msg}</p>
    </section>
  );
}
