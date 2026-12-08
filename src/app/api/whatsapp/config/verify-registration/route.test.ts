import { beforeEach, describe, expect, it, vi } from 'vitest'

let storedConfig: Record<string, unknown> | null = null
const configUpdates: { patch: Record<string, unknown>; filters: [string, string, unknown][] }[] = []

function makeSupabaseMock() {
  function builder(table: string) {
    const filters: [string, string, unknown][] = []
    let patch: Record<string, unknown> | null = null
    const b: Record<string, unknown> = {}
    b.select = vi.fn(() => b)
    b.eq = vi.fn((column: string, value: unknown) => {
      filters.push(['eq', column, value])
      return b
    })
    b.is = vi.fn((column: string, value: unknown) => {
      filters.push(['is', column, value])
      return b
    })
    b.update = vi.fn((row: Record<string, unknown>) => {
      patch = row
      return b
    })
    b.maybeSingle = vi.fn(async () =>
      table === 'profiles'
        ? { data: { account_id: 'acct-1' }, error: null }
        : { data: storedConfig, error: null },
    )
    b.then = (resolve: (v: unknown) => unknown) => {
      if (table === 'whatsapp_config' && patch) configUpdates.push({ patch, filters })
      return resolve({ data: null, error: null })
    }
    return b
  }
  return {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } }, error: null })) },
    from: vi.fn((table: string) => builder(table)),
  }
}

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn(async () => makeSupabaseMock()) }))
vi.mock('@/lib/whatsapp/encryption', () => ({ decrypt: vi.fn(() => 'plaintext-token') }))

const meta = vi.hoisted(() => ({
  verifyPhoneNumber: vi.fn(),
  getSubscribedApps: vi.fn(async () => [{ id: 'app-1' }]),
}))
vi.mock('@/lib/whatsapp/meta-api', () => meta)

import { GET } from './route'
import { __resetRateLimitForTests } from '@/lib/rate-limit'

const CONFIG = {
  id: 'cfg-1',
  phone_number_id: '111222333',
  waba_id: '444555666',
  access_token: 'enc-token',
  registered_at: null as string | null,
  last_registration_error: null,
  subscribed_apps_at: '2026-12-01T00:00:00.000Z',
}

beforeEach(() => {
  __resetRateLimitForTests()
  storedConfig = { ...CONFIG }
  configUpdates.length = 0
  meta.verifyPhoneNumber.mockReset()
})

describe('GET /api/whatsapp/config/verify-registration', () => {
  it('counts a number Meta reports on the Cloud API as registered and fills in registered_at', async () => {
    meta.verifyPhoneNumber.mockResolvedValue({ id: '111222333', status: 'CONNECTED', platform_type: 'CLOUD_API' })

    const body = await (await GET()).json()

    expect(body.live).toBe(true)
    expect(body.checks).toMatchObject({ locally_marked_registered: false, meta_reports_cloud_api: true })
    expect(body.registered_at).toEqual(expect.any(String))
    expect(configUpdates).toHaveLength(1)
    expect(configUpdates[0].patch).toMatchObject({ registered_at: body.registered_at, last_registration_error: null })
    // Only the caller's row, and only while it is still empty.
    expect(configUpdates[0].filters).toEqual(expect.arrayContaining([['eq', 'id', 'cfg-1'], ['is', 'registered_at', null]]))
  })

  it('stays not live, and writes nothing, when Meta does not report the Cloud API and wacrm never registered it', async () => {
    meta.verifyPhoneNumber.mockResolvedValue({ id: '111222333', platform_type: 'NOT_APPLICABLE' })

    const body = await (await GET()).json()

    expect(body.live).toBe(false)
    expect(body.checks).toMatchObject({ locally_marked_registered: false, meta_reports_cloud_api: false })
    expect(body.registered_at).toBeNull()
    expect(configUpdates).toHaveLength(0)
  })

  it('keeps an existing registered_at as it is', async () => {
    storedConfig = { ...CONFIG, registered_at: '2026-01-01T00:00:00.000Z' }
    meta.verifyPhoneNumber.mockResolvedValue({ id: '111222333', platform_type: 'CLOUD_API' })

    const body = await (await GET()).json()

    expect(body.live).toBe(true)
    expect(body.registered_at).toBe('2026-01-01T00:00:00.000Z')
    expect(configUpdates).toHaveLength(0)
  })
})
