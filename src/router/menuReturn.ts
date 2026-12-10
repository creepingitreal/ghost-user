import { ref } from 'vue'
import type { RouteLocationNormalized, RouteLocationRaw, RouteRecordNameGeneric } from 'vue-router'

const MENU_ROUTES = new Set<RouteRecordNameGeneric>([
  'about',
  'how-to-play',
  'guide',
  'guide-tips',
  'guide-example',
  'guide-templates',
])

export function isMenuRoute(name: RouteRecordNameGeneric | undefined): boolean {
  return MENU_ROUTES.has(name)
}

/** Last page outside the menu pages; their Back returns here, so moving between menu pages can't loop. */
const lastPage = ref<string | null>(null)

export function rememberPage(to: RouteLocationNormalized): void {
  if (!isMenuRoute(to.name) && to.name !== 'not-found') lastPage.value = to.fullPath
}

export function menuReturn(): RouteLocationRaw {
  return lastPage.value ?? { name: 'splash' }
}

export function resetMenuReturn(): void {
  lastPage.value = null
}
