import { expect, test } from 'vitest'
import worker from '../www/worker.ts'

test('an address with www leads to the same page without it, for good', () => {
  const answer = (url: string) => worker.fetch(new Request(url))
  expect(answer('http://www.candlespan.com/docs/react/?a=1&b=%20').headers.get('location')).toBe('https://candlespan.com/docs/react/?a=1&b=%20')
  expect(answer('https://www.candlespan.com//other.example/').headers.get('location')).toBe('https://candlespan.com//other.example/')
  expect(answer('https://www.candlespan.com/').status).toBe(301)
})
