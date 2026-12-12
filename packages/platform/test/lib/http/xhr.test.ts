import './setup'
import { expect, it } from 'vite-plus/test'

import { createCORSXMLHttpRequestConstructor } from '../../../lib/http/xhr'

it('dispatches upload and response progress to separate listeners and handlers in order', async () => {
  const XHR = createCORSXMLHttpRequestConstructor(async () => new Response('ok'))
  const xhr = new XHR()
  const events: string[] = []
  for (const [name, target] of [
    ['upload', xhr.upload],
    ['response', xhr],
  ] as const) {
    target.addEventListener('progress', () => events.push(name))
    target.onprogress = function (event) {
      events.push(`${name}:${event.loaded}:${this === target}`)
    }
  }
  const done = new Promise<void>(resolve => {
    xhr.onloadend = () => resolve()
  })
  xhr.open('POST', '/test')
  xhr.send('hello')
  await done
  expect(events).toEqual(['upload', 'upload:5:true', 'response', 'response:2:true'])
  expect(xhr.responseText).toBe('ok')
})