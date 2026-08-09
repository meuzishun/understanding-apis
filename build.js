#!/usr/bin/env node
/* Folds the split sources back into one self-contained page.
   The artifact host wraps the output in <html>/<head>/<body> and blocks
   every external request, so dist/index.html is emitted as a fragment
   with the CSS and the bundled JS inlined. It also opens fine on file://. */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

/* CSS: inline each <link> in the order the document lists them */
const sheets = [...src.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
if (!sheets.length) throw new Error('no stylesheets found in index.html');
const css = sheets
  .map(href => '/* ' + href + ' */\n' + fs.readFileSync(path.join(root, href), 'utf8').trim())
  .join('\n\n');

/* JS: one IIFE, no imports left to resolve */
const js = execFileSync('npx', [
  'esbuild', 'js/app.js', '--bundle', '--format=iife', '--target=es2020'
], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 24 });

const title = src.match(/<title>([\s\S]*?)<\/title>/)[1];
const body = src
  .replace(/[\s\S]*<body>/, '')
  .replace(/<script type="module"[\s\S]*/, '')
  .trim();

const out = [
  '<title>' + title + '</title>',
  '',
  '<style>',
  css,
  '</style>',
  '',
  body,
  '',
  '<script>',
  js.trim(),
  '</script>',
  ''
].join('\n');

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'index.html'), out);
console.log('dist/index.html  ' + (out.length / 1024).toFixed(1) + ' kB  ' +
  '(' + sheets.length + ' stylesheets, ' + (js.length / 1024).toFixed(1) + ' kB js)');
