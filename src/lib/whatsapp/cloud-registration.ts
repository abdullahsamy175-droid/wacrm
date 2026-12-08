import type { MetaPhoneInfo } from './meta-api'

/**
 * Whether Meta reports the number as registered on the Cloud API
 * (`platform_type` from GET /{phone_number_id}).
 *
 * Meta is retiring the 6-digit two-step verification PIN for eligible
 * Cloud API numbers: WhatsApp Manager no longer shows the option, so
 * there is no PIN to give /register. Such a number is already
 * registered on Meta's side; wacrm reads that here instead of only
 * trusting its own `registered_at` (set after a /register with a PIN).
 */
export function isCloudApiRegistered(
  info: Pick<MetaPhoneInfo, 'platform_type'> | null | undefined
): boolean {
  return info?.platform_type === 'CLOUD_API'
}
