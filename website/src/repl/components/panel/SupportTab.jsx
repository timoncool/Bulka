import { Payment, Wallet } from '../../../components/Donation.jsx';
import { currentLang, t } from '../../../i18n/index.mjs';

// Вкладка «Поддержать» — варианты доната автора (как в остальных его приложениях).
const CRYPTO = [
  { name: 'BTC — Bitcoin', addr: '1E7dHL22RpyhJGVpcvKdbyZgksSYkYeEBC' },
  { name: 'ETH — Ethereum (ERC20)', addr: '0xb5db65adf478983186d4897ba92fe2c25c594a0c' },
  { name: 'USDT — Tether (TRC20)', addr: 'TQST9Lp2TjK6FiVkn4fwfGUee7NmkxEE7C' },
];

export function SupportTab() {
  const lang = currentLang() === 'en' ? 'en' : 'ru';
  return (
    <div className="text-foreground p-4 space-y-4 w-full max-w-2xl">
      <h3 className="text-base font-medium">{t('support.title')}</h3>
      {currentLang() === 'en' ? (
        <p className="text-sm opacity-80">
          I'm Ilya (
          <a className="underline" href="https://t.me/nerual_dreming" target="_blank" rel="noopener">
            Nerual Dreming
          </a>
          ,{' '}
          <a className="underline" href="https://x.com/nerualdreming" target="_blank" rel="noopener">
            X
          </a>
          ) and I make open source AI tools you can run locally: free, no cloud, no subscriptions. Bulka is free too.
          Servers, domains, test hardware and time are not. Donations let me keep building instead of looking for a way
          to pay the bills.
        </p>
      ) : (
        <p className="text-sm opacity-80">
          Я Илья (
          <a className="underline" href="https://t.me/nerual_dreming" target="_blank" rel="noopener">
            Nerual Dreming
          </a>
          ,{' '}
          <a className="underline" href="https://x.com/nerualdreming" target="_blank" rel="noopener">
            X
          </a>
          ) — делаю опенсорс AI-инструменты, которые можно запускать локально: бесплатно, без облака и подписок. Bulka
          тоже бесплатна. Серверы, домены, железо для тестов и время — нет. Донат позволяет мне пилить дальше, а не
          искать, на что жить.
        </p>
      )}

      <h4>{lang === 'en' ? 'One-time donation' : 'Разовый донат'}</h4>
      <Payment method="lava" lang={lang} />
      <Payment method="dalink" lang={lang} />
      <h4>{lang === 'en' ? 'Monthly support' : 'Ежемесячная поддержка'}</h4>
      <Payment method="lavasub" lang={lang} />
      <Payment method="boosty" lang={lang} />
      <a className="underline" href={lang === 'en' ? '/en/learn/donate/' : '/learn/donate/'} target="_blank" rel="noopener noreferrer">
        {lang === 'en' ? 'Payment methods and instructions ↗' : 'Способы оплаты и инструкции ↗'}
      </a>

      <div className="grid gap-2 p-3 rounded-md border border-foreground/20">
        <span className="text-sm font-medium">{t('support.crypto')}</span>
        {CRYPTO.map((c) => (
          <Wallet key={c.addr} lang={lang} name={c.name} address={c.addr} />
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <div className="p-2 rounded border border-foreground/15 text-center">
          <div className="font-medium">$5</div>
          <div className="opacity-60">{t('support.tier5')}</div>
        </div>
        <div className="p-2 rounded border border-foreground/15 text-center">
          <div className="font-medium">$25</div>
          <div className="opacity-60">{t('support.tier25')}</div>
        </div>
        <div className="p-2 rounded border border-foreground/15 text-center">
          <div className="font-medium">$100</div>
          <div className="opacity-60">{t('support.tier100')}</div>
        </div>
        <div className="p-2 rounded border border-foreground/15 text-center">
          <div className="font-medium">$500</div>
          <div className="opacity-60">{t('support.tier500')}</div>
        </div>
      </div>

      <p className="text-xs opacity-50">{t('support.thanks')}</p>
    </div>
  );
}
