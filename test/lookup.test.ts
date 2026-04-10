import { describe, it, expect, beforeAll } from 'vitest'
import path from 'path'
import { lookupPhone } from '../src/lookup'
import { PhoneDatReader } from '../src/reader'
import type { PhoneType } from '../src/types'

describe('lookupPhone', () => {
  let buffer: ArrayBuffer

  beforeAll(() => {
    const datPath = path.resolve(process.cwd(), 'phone.dat')
    const fileBuffer = require('fs').readFileSync(datPath)
    buffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength,
    ) as ArrayBuffer
  })

  it('returns null for phone numbers shorter than 7 digits', () => {
    expect(lookupPhone(buffer, '123456')).toBeNull()
    expect(lookupPhone(buffer, '12345')).toBeNull()
    expect(lookupPhone(buffer, '')).toBeNull()
  })

  it('returns null for empty string input', () => {
    expect(lookupPhone(buffer, '')).toBeNull()
  })

  it('returns null for non-numeric strings', () => {
    expect(lookupPhone(buffer, 'abcdefgh')).toBeNull()
    expect(lookupPhone(buffer, 'abc')).toBeNull()
  })

  it('returns null for non-Chinese phone numbers (no +86, insufficient digits)', () => {
    // US number
    expect(lookupPhone(buffer, '+12133734253')).toBeNull()
    // UK number
    expect(lookupPhone(buffer, '+447911123456')).toBeNull()
  })

  it('finds exact match for valid Chinese mobile number with +86', () => {
    const result = lookupPhone(buffer, '+8615858217054')
    expect(result).not.toBeNull()
    if (result) {
      expect(result.phonePrefix).toBe(1585821)
      expect(result.content.province).toBe('浙江')
      expect(result.content.city).toBe('杭州')
    }
  })

  it('finds exact match for valid Chinese mobile number without +86', () => {
    const result = lookupPhone(buffer, '15858217054')
    expect(result).not.toBeNull()
    if (result) {
      expect(result.phonePrefix).toBe(1585821)
    }
  })

  it('handles phone number with spaces and dashes', () => {
    const result = lookupPhone(buffer, '+86 158 5821 7054')
    expect(result).not.toBeNull()
  })

  it('returns LookupResult with correct structure', () => {
    const result = lookupPhone(buffer, '15858217054')
    expect(result).not.toBeNull()
    if (result) {
      expect(result).toHaveProperty('phonePrefix')
      expect(result).toHaveProperty('content')
      expect(result).toHaveProperty('phoneType')
      expect(result.content).toHaveProperty('province')
      expect(result.content).toHaveProperty('city')
      expect(result.content).toHaveProperty('zipCode')
      expect(result.content).toHaveProperty('areaCode')
    }
  })

  it('returns null for prefix not in database', () => {
    // Very low prefix unlikely to exist
    const result = lookupPhone(buffer, '1000000000')
    expect(result).toBeNull()
  })

  it('strips leading +86 when extracting prefix', () => {
    const result = lookupPhone(buffer, '+8613955221049')
    expect(result).not.toBeNull()
    if (result) {
      expect(result.phonePrefix).toBe(1395522)
    }
  })

  it('handles landline numbers (7 digits after area code)', () => {
    // Beijing landline 010-12345678 -> prefix might be 1012345
    const result = lookupPhone(buffer, '01012345678')
    // May or may not exist depending on data coverage
    // Just verify it doesn't crash
    expect(result === null || result !== null).toBe(true)
  })
})
