import js from '@eslint/js';
import tsPlugin from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import googleConfig from 'eslint-config-google';
import jsdoc from 'eslint-plugin-jsdoc';

export default [
  // mengabaikan folder hasil build atau dependensi
  {
    ignores: ['dist/', 'node_modules/', 'build/', 'prisma/',
      'prisma.config.ts', '.agents/', '.claude/', '.cursor/', '.devin/'],
  },

  // menerapkan rekomendasi JavaScript bawaan ESLint
  js.configs.recommended,

  // Gabungkan aturan Google dan TypeScript
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
      },
      globals: {
        process: 'readonly',
        console: 'readonly',
        Buffer: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        URL: 'readonly',
        fetch: 'readonly',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'jsdoc': jsdoc,
    },
    rules: {
      // Mengambil semua aturan bawaan dari Google Config
      ...googleConfig.rules,
      // Matikan aturan JSDoc Google terlalu ketat untuk TS
      'require-jsdoc': 'off',
      'valid-jsdoc': 'off',
      'linebreak-style': 'off',
      'object-curly-spacing': ['error', 'always'],
      'jsdoc/require-jsdoc': 'warn',
      'jsdoc/check-alignment': 'error',
      'jsdoc/check-indentation': 'warn',

      // Penyesuaian gaya dengan kode yang sudah berjalan di tim:
      // indentasi 2 spasi polos, operator ternary di awal baris,
      // batas baris 100 karakter, Router() bukan konstruktor.
      'indent': ['error', 2, { 'SwitchCase': 1 }],
      'operator-linebreak': ['error', 'after',
        { 'overrides': { '?': 'before', ':': 'before' } }],
      'max-len': ['error', { 'code': 100, 'ignoreUrls': true,
        'ignoreTemplateLiterals': true, 'ignorePattern': '^import ' }],
      'new-cap': ['error', { 'capIsNewExceptions': ['Router'] }],
      'quotes': ['warn', 'single', { 'avoidEscape': true }],
      // Pemeriksaan nama tak terdefinisi dilakukan compiler TypeScript.
      'no-undef': 'off',

      // Mengambil rekomendasi aturan untuk TypeScript
      ...tsPlugin.configs.recommended.rules,

      // Penyesuaian khusus TypeScript agar tidak konflik dengan aturan Google:
      'no-unused-vars': 'off', // Matikan bawaan JS
      '@typescript-eslint/no-unused-vars': ['error', {
        'argsIgnorePattern': '^_',
        'varsIgnorePattern': '^_',
        'destructuredArrayIgnorePattern': '^_',
      }],
    },
  },
];
