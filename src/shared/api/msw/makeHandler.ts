import type { HttpHandler, HttpResponseResolver } from 'msw/http'
import { http } from 'msw/http'

import type { AnyEndpoint } from '../endpoint'

export function makeHandler(endpoint: AnyEndpoint, resolver: HttpResponseResolver): HttpHandler {
  switch (endpoint.method) {
    case 'GET':
      return http.get(endpoint.path, resolver)
    case 'POST':
      return http.post(endpoint.path, resolver)
    case 'PUT':
      return http.put(endpoint.path, resolver)
    case 'PATCH':
      return http.patch(endpoint.path, resolver)
    case 'DELETE':
      return http.delete(endpoint.path, resolver)
  }
}
