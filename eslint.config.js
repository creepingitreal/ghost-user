import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import globals from 'globals'
import prettier from 'eslint-config-prettier'

export default withVueTs(
  // 'js' keeps the not-yet-converted components lintable during the TypeScript migration
  { scriptLangs: ['ts', 'js'] },
  { ignores: ['dist/**', 'docs/**', 'node_modules/**', 'public/**', 'test-results/**', 'playwright-report/**'] },
  js.configs.recommended,
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser },
    },
    rules: {
      // `catch {}` guards storage that may be unavailable; `{ x, ...rest }` drops a key on purpose.
      'no-empty': ['error', { allowEmptyCatch: true }],
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  // Layout is Prettier's job: this turns off every ESLint rule that would clash with it.
  prettier,
  {
    files: ['*.config.js', 'vite-plugins/**', 'e2e/**', '**/*.test.{js,ts}'],
    languageOptions: { globals: { ...globals.node } },
  },
)
