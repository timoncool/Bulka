// Renders the donation pages of the site (website/src/pages/learn/donate.mdx in Russian, en/learn/donate.mdx in
// English) and website/public/donate-img from the donation page every studio site shares (studio-hub/site/donate).
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const DONATE_MODULE = join(process.env.STUDIO_HUB_DIR || join(root, '..', 'studio-hub'), 'site', 'donate', 'donate.mjs');
if (!existsSync(DONATE_MODULE)) throw new Error(`[ERROR] ${DONATE_MODULE} not found: set STUDIO_HUB_DIR to the studio-hub checkout`);
const { donateMarkdown, syncDonateImages } = await import(pathToFileURL(DONATE_MODULE).href);

const pages = join(root, 'website', 'src', 'pages');
const PAGES = [
  { lang: 'ru', file: join(pages, 'learn', 'donate.mdx'), title: 'Поддержать разработку', layout: '../../layouts/MainLayout.astro' },
  { lang: 'en', file: join(pages, 'en', 'learn', 'donate.mdx'), title: 'Support the work', layout: '../../../layouts/MainLayout.astro' },
];
const methods = {};
for (const { lang, file, title, layout } of PAGES) {
  const actions = {};
  const md = donateMarkdown(lang, {
    imgBase: '/donate-img/',
    cta({ block, label, url }) {
      actions[block] = { label, url, choices: [] };
      return '<Payment lang="' + lang + '" method="' + block + '" />';
    },
  });
  // Keep quick currency and tier links in sync with the studio page.
  const body = md.replace(/^(.+?:) (\[.+)\n\n(<Payment .*?method="(\w+)" \/>)/gm,
    (_, prompt, links, tag, key) => {
      actions[key].prompt = prompt;
      actions[key].choices = Array.from(links.matchAll(/\[([^\]]+)\]\((https:[^)]+)\)/g),
        ([, label, url]) => ({ label, url }));
      if (!actions[key].choices.length) throw new Error('Invalid donation choices: ' + key);
      return tag;
    }).replace(/^- \*\*(.+?):\*\* \x60(\w+)\x60$/gm, (_, name, address) => {
      if (!existsSync(join(root, 'website/public/wallet-qr', address + '.png'))) {
        throw new Error('Generate and verify the new wallet QR before publishing: ' + name);
      }
      return '<Wallet client:visible lang="' + lang + '" name="' + name + '" address="' + address + '" />';
    });
  methods[lang] = actions;
  const components = layout.replace('layouts/MainLayout.astro', 'components/Donation.jsx');
  writeFileSync(file, '---\ntitle: ' + title + '\nlayout: ' + layout + '\n---\n\n' +
    "import { Payment, Wallet } from '" + components + "';\n\n" + body, 'utf8');
  console.log(`[OK] ${file}`);
}
writeFileSync(join(pages, '../components/donation.json'), JSON.stringify(methods, null, 2) + '\n');
console.log(`[OK] website/public/donate-img (${syncDonateImages(join(root, 'website', 'public')).length} pictures)`);
// The same donation block on GitHub: the Sponsor button, DONATE.<lang>.md and the README widget (README.md is Russian).
const { writeGithubDonate, readmesOf } = await import(pathToFileURL(join(dirname(DONATE_MODULE), 'github.mjs')).href);
const github = writeGithubDonate(root, { donatePage: 'https://bulka.app/learn/donate', readmes: readmesOf(root, 'ru'), imgBase: 'website/public/donate-img/' });
console.log(`[OK] .github/FUNDING.yml, DONATE (${github.langs.join(', ')}), README donation widget`);
