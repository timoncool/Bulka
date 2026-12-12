import { useState } from 'react';
import methods from './donation.json';
import './donation.css';

const providers = { lava: 'Lava', lavasub: 'Lava', dalink: 'Dalink', boosty: 'Boosty' };

export function Payment({ method, lang }) {
  const { label, url, choices, prompt } = methods[lang][method];
  return (
    <div className="bulka-pay not-prose" id={method === 'lavasub' ? 'lava-sub' : method}>
      <a className="pay-main" href={url} target="_blank" rel="noopener noreferrer">
        {label} · {providers[method]} ↗
      </a>
      {prompt && <span>{prompt}</span>}
      {choices.map((choice) => (
        <a key={choice.url} href={choice.url} target="_blank" rel="noopener noreferrer">
          {choice.label}
        </a>
      ))}
    </div>
  );
}

export function Wallet({ lang, name, address }) {
  const [status, setStatus] = useState('');
  const [show, setShow] = useState(false);
  const en = lang === 'en';
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setStatus(en ? 'Copied' : 'Скопировано');
    } catch {
      setStatus(en ? 'Select the address to copy manually' : 'Выделите адрес и скопируйте вручную');
    }
    setTimeout(() => setStatus(''), 3000);
  }
  return (
    <div className="bulka-pay not-prose">
      <strong>{name}</strong>
      <code>{address}</code>
      <button type="button" onClick={copy}>{en ? 'Copy' : 'Копировать'}</button>
      <button type="button" aria-expanded={show} onClick={() => setShow(!show)}>
        {show ? (en ? 'Hide QR' : 'Скрыть QR') : (en ? 'Show QR code' : 'Показать QR-код')}
      </button>
      <span role="status">{status}</span>
      {show && <div style={{ width: '100%' }}><img src={'/wallet-qr/' + address + '.png'} width="220" height="220" alt={'QR · ' + name} /></div>}
    </div>
  );
}
