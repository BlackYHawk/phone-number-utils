import type { LookupResult } from './types'
import { PhoneDatReader } from './reader'

export function lookupPhone(buffer: ArrayBuffer, phoneNumber: string): LookupResult | null {
  if (!phoneNumber || phoneNumber.length < 7) {
    return null
  }

  // Strip +86 country code first, then extract first 7 digits (Python-style)
  const digitsOnly = phoneNumber.replace(/\D/g, '')
  const withoutCountryCode = digitsOnly.startsWith('86') ? digitsOnly.slice(2) : digitsOnly
  const prefixStr = withoutCountryCode.slice(0, 7)
  if (prefixStr.length < 7) {
    return null
  }
  const targetPrefix = parseInt(prefixStr, 10)

  const reader = new PhoneDatReader(buffer)
  const count = reader.getRecordCount()

  if (count === 0) {
    return null
  }

  // Binary search
  let left = 0
  let right = count - 1

  while (left <= right) {
    const mid = Math.floor((left + right) / 2)
    const record = reader.getRecord(mid)

    if (record.phonePrefix > targetPrefix) {
      right = mid - 1
    } else if (record.phonePrefix < targetPrefix) {
      left = mid + 1
    } else {
      // Exact match found
      const content = reader.getRecordContent(record.recordOffset)
      return {
        phonePrefix: record.phonePrefix,
        content,
        phoneType: record.phoneType,
      }
    }
  }

  // No exact match
  return null
}
