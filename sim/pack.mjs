// Export the same local replay for someone who only wants a single file.
// This needs the checked-in browser files and a stock Node installation.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
export function standalone() {
  const html = read('Follow.html')
    .replace(/<a href="(?:Supper\.html|Gallery\.html#milestones)">[^<]+<\/a>/g, '')
    .replace(' href="Gallery.html#milestones" title="Open the city gallery"', '')
    .replace(
      /<link rel="stylesheet" href="follow\/view\.css"\s*\/?>/,
      () => '<style>\n' + read('follow/view.css') + '\n</style>',
    )
    .replace(/<script src="(follow\/(?:models\/)?[\w.-]+\.js)"><\/script>/g, (_, src) => {
      const script = read(src);
      if (/<\/script\b/i.test(script)) throw new Error('Unexpected closing tag in ' + src);
      return '<script>\n' + script + '\n</script>';
    });
  if (/(?:src|href)="(?!#)[^"]+"/.test(html)) throw new Error('External file reference in portable page');
  return html;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dir = new URL('../.cache/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  const page = standalone();
  writeFileSync(new URL('Kasumi-Follow.html', dir), page);
  console.log('Wrote .cache/Kasumi-Follow.html (' + Buffer.byteLength(page) + ' bytes)');
}
