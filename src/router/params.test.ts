import { it, expect } from 'vitest'
import { routeParam } from './params'

it('reads a route param as one string, or undefined when absent', () => {
  expect(routeParam('basic')).toBe('basic')
  expect(routeParam(['basic', 'x'])).toBe('basic')
  expect(routeParam('')).toBeUndefined()
  expect(routeParam(undefined)).toBeUndefined()
})
