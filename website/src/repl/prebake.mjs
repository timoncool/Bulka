import { Pattern, noteToMidi, valueToMidi } from '@strudel/core';
import { aliasBank, registerSynthSounds, registerZZFXSounds, samples } from '@strudel/webaudio';
import { registerSamplesFromDB } from './idbutils.mjs';
import './piano.mjs';
import './files.mjs';
import { settingsMap } from '@src/settings.mjs';
import { evaluate } from '@strudel/transpiler';

const { BASE_URL } = import.meta.env;
const baseNoTrailing = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
const baseCDN = 'https://strudel.b-cdn.net';

// These fixed manifests may load before the service worker takes control.
// Save valid JSON on first use, not the whole audio libraries.
async function manifest(url) {
  // The service worker precaches the build's own JSON alongside the editor.
  if (url.startsWith('/')) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  }
  let cache;
  try {
    cache = await globalThis.caches?.open('bulka-manifests-v1');
  } catch {
    // Storage can be disabled even when the browser exposes CacheStorage.
  }
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!data || typeof data !== 'object') throw new Error('Invalid sample manifest');
    if (cache) await cache.put(url, new Response(JSON.stringify(data))).catch(() => {});
    return data;
  } catch (error) {
    const saved = await cache?.match(url);
    if (saved) return saved.json();
    throw error;
  }
}

async function loadPack(url, base, options) {
  try {
    const data = await manifest(url);
    await samples(data, base || data._base || new URL('.', new URL(url, location.href)).href, options);
  } catch (error) {
    // One unavailable pack must not disable synths, user samples or other banks.
    console.warn('Unavailable sample pack:', options.pack, error);
  }
}

export async function prebake() {
  // https://archive.org/details/SalamanderGrandPianoV3
  // License: CC-by http://creativecommons.org/licenses/by/3.0/ Author: Alexander Holm
  await Promise.all([
    registerSynthSounds(),
    registerZZFXSounds(),
    registerSamplesFromDB(),
    //registerSoundfonts(),
    // need dynamic import here, because importing @strudel/soundfonts fails on server:
    // => getting "window is not defined", as soon as "@strudel/soundfonts" is imported statically
    // seems to be a problem with soundfont2
    import('@strudel/soundfonts').then(({ registerSoundfonts }) => registerSoundfonts()),
    loadPack(`${baseNoTrailing}/piano.json`, `${baseCDN}/piano/`, { prebake: true, pack: 'piano' }),
    // https://github.com/sgossner/VCSL/
    // https://api.github.com/repositories/126427031/contents/
    // LICENSE: CC0 general-purpose
    loadPack(`${baseCDN}/vcsl.json`, `${baseCDN}/VCSL/`, { prebake: true, pack: 'vcsl' }),
    loadPack(`${baseCDN}/tidal-drum-machines.json`, `${baseCDN}/tidal-drum-machines/machines/`, {
      prebake: true,
      tag: 'drum-machines',
      pack: 'tidal-drum-machines',
    }),
    loadPack(`${baseNoTrailing}/uzu-drumkit.json`, `${baseCDN}/uzu-drumkit/`, {
      prebake: true,
      tag: 'drum-machines',
      pack: 'uzu-drumkit',
    }),
    loadPack(`${baseNoTrailing}/uzu-wavetables.json`, `${baseCDN}/uzu-wavetables/`, {
      prebake: true,
      pack: 'uzu-wavetables',
    }),
    loadPack(`${baseCDN}/mridangam.json`, `${baseCDN}/mrid/`, {
      prebake: true,
      tag: 'drum-machines',
      pack: 'mridangam',
    }),
    // Все Dirt-Samples через JSON (200+ банков, 2000+ семплов)
    loadPack(`${baseCDN}/Dirt-Samples/strudel.json`, `${baseCDN}/Dirt-Samples/`, {
      prebake: true,
      pack: 'Dirt-Samples',
    }),
    // GitHub паки (НЕ передаём baseUrl - используется _base из JSON для загрузки с GitHub)
    loadPack(`${baseNoTrailing}/samples/dough-amen/strudel.json`, '', {
      prebake: true,
      pack: 'dough-amen',
    }),
    loadPack(`${baseNoTrailing}/samples/dough-waveforms/strudel.json`, '', {
      prebake: true,
      pack: 'dough-waveforms',
    }),
    loadPack(`${baseNoTrailing}/samples/samples-flbass/strudel.json`, '', {
      prebake: true,
      pack: 'samples-flbass',
    }),
    loadPack(
      `${baseNoTrailing}/samples/sounds-repetition/strudel.json`,
      `${baseNoTrailing}/samples/sounds-repetition/`,
      {
        prebake: true,
        pack: 'sounds-repetition',
      },
    ),
    loadPack(`${baseNoTrailing}/samples/clean-breaks/strudel.json`, `${baseNoTrailing}/samples/clean-breaks/`, {
      prebake: true,
      pack: 'clean-breaks',
    }),
    loadPack(`${baseNoTrailing}/samples/felixroos/strudel.json`, `${baseNoTrailing}/samples/felixroos/`, {
      prebake: true,
      pack: 'felixroos',
    }),
    // Sparkway Drum Kit - UK Garage / Future Garage drum samples
    loadPack(
      `${baseNoTrailing}/samples/sparkway-drum-kit/strudel.json`,
      `${baseNoTrailing}/samples/sparkway-drum-kit/`,
      {
        prebake: true,
        tag: 'drum-machines',
        pack: 'sparkway-drum-kit',
      },
    ),
    // E-Pianos - Yamaha CP80, Wurlitzer, Hohner Pianet (CC-BY)
    loadPack(`${baseNoTrailing}/samples/e-pianos/strudel.json`, `${baseNoTrailing}/samples/e-pianos/`, {
      prebake: true,
      pack: 'e-pianos',
    }),
  ]);

  try {
    await aliasBank(await manifest(`${baseNoTrailing}/tidal-drum-machines-alias.json`));
  } catch (error) {
    console.warn('Unavailable drum machine aliases', error);
  }
}

const maxPan = noteToMidi('C8');
const panwidth = (pan, width) => pan * width + (1 - width) / 2;

Pattern.prototype.piano = function () {
  return this.fmap((v) => ({ ...v, clip: v.clip ?? 1 })) // set clip if not already set..
    .s('piano')
    .release(0.1)
    .fmap((value) => {
      const midi = valueToMidi(value);
      // pan by pitch
      const pan = panwidth(Math.min(Math.round(midi) / maxPan, 1), 0.5);
      return { ...value, pan: (value.pan || 1) * pan };
    });
};
