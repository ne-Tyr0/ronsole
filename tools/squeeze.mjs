// The games' own files are published as they are written. After a build, the copies in dist lose their
// comments and long names, which about halves the code a visitor downloads. The sources stay untouched.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'lightningcss';
import { minifySync } from 'rolldown/utils';

export default function squeeze() {
  return {
    name: 'squeeze',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = join(fileURLToPath(dir), 'games');
        let before = 0, after = 0;
        for (const file of await readdir(root, { recursive: true, withFileTypes: true }).catch(() => [])) {
          const type = extname(file.name);
          if (!file.isFile() || (type !== '.js' && type !== '.css')) continue;
          const path = join(file.parentPath, file.name);
          const text = await readFile(path, 'utf8');
          let small;
          if (type === '.css') small = transform({ filename: path, code: Buffer.from(text), minify: true }).code.toString();
          else {
            // Plain scripts share their top-level names with each other, so only modules may lose them
            const { code, errors } = minifySync(path, text, { module: /^\s*(import|export)\b/m.test(text) });
            if (errors.length) throw new Error(`${path}: ${errors[0].message}`);
            small = code;
          }
          before += text.length;
          after += small.length;
          await writeFile(path, small);
        }
        logger.info(`games: ${Math.round(before / 1024)} KB of code down to ${Math.round(after / 1024)} KB`);
      },
    },
  };
}
