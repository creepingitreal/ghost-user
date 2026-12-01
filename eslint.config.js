import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import globals from 'globals'
import prettier from 'eslint-config-prettier'

export default [
  { ignores: ['dist/**', 'docs/**', 'node_modules/**', 'public/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: {
      // `catch {}` guards storage that may be unavailable; `{ x, ...rest }` drops a key on purpose.
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  // Layout is Prettier's job: this turns off every ESLint rule that would clash with it.
  prettier,
  {
    files: ['*.config.js', 'vite-plugins/**', 'e2e/**', '**/*.test.js'],
    languageOptions: { globals: { ...globals.node } },
  },
]
