import { describe, it, expect, beforeAll } from 'vitest'
import path from 'path'
import { PhoneDatReader } from '../src/reader'
import type { PhoneType } from '../src/types'

describe('PhoneDatReader', () => {
  let reader: PhoneDatReader
  let buffer: ArrayBuffer

  beforeAll(() => {
    const datPath = path.resolve(process.cwd(), 'phone.dat')
    const fileBuffer = require('fs').readFileSync(datPath)
    buffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength,
    ) as ArrayBuffer
    reader = new PhoneDatReader(buffer)
  })

  describe('readHeader', () => {
    it('reads version as 4-byte ASCII string', () => {
      const header = reader.readHeader()
      expect(header.version).toBe('2604')
    })

    it('reads firstPhoneRecordOffset as uint32 little-endian', () => {
      const header = reader.readHeader()
      expect(header.firstPhoneRecordOffset).toBeGreaterThan(8)
      expect(header.firstPhoneRecordOffset).toBeLessThan(buffer.byteLength)
    })
  })

  describe('getRecordCount', () => {
    it('returns positive integer count', () => {
      const count = reader.getRecordCount()
      expect(count).toBeGreaterThan(0)
    })

    it('count matches (byteLength - firstOffset) / 9', () => {
      const header = reader.readHeader()
      const expectedCount = Math.floor(
        (buffer.byteLength - header.firstPhoneRecordOffset) / 9,
      )
      expect(reader.getRecordCount()).toBe(expectedCount)
    })
  })

  describe('getRecord', () => {
    it('returns record with phonePrefix, recordOffset, phoneType', () => {
      const record = reader.getRecord(0)
      expect(record).toHaveProperty('phonePrefix')
      expect(record).toHaveProperty('recordOffset')
      expect(record).toHaveProperty('phoneType')
    })

    it('phonePrefix is a non-negative integer', () => {
      const record = reader.getRecord(0)
      expect(record.phonePrefix).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(record.phonePrefix)).toBe(true)
    })

    it('recordOffset is within valid range', () => {
      const record = reader.getRecord(0)
      expect(record.recordOffset).toBeGreaterThanOrEqual(8)
      expect(record.recordOffset).toBeLessThan(reader.readHeader().firstPhoneRecordOffset)
    })

    it('phoneType is valid enum value (1-8)', () => {
      const record = reader.getRecord(0)
      expect(record.phoneType).toBeGreaterThanOrEqual(1)
      expect(record.phoneType).toBeLessThanOrEqual(8)
    })

    it('phonePrefix values are ascending (sorted)', () => {
      const count = reader.getRecordCount()
      let lastPrefix = -1
      for (let i = 0; i < Math.min(count, 1000); i++) {
        const record = reader.getRecord(i)
        expect(record.phonePrefix).toBeGreaterThanOrEqual(lastPrefix)
        lastPrefix = record.phonePrefix
      }
    })

    it('last record is within bounds', () => {
      const count = reader.getRecordCount()
      const lastRecord = reader.getRecord(count - 1)
      expect(lastRecord).toBeDefined()
    })
  })

  describe('getRecordContent', () => {
    it('returns object with province, city, zipCode, areaCode', () => {
      const record = reader.getRecord(0)
      const content = reader.getRecordContent(record.recordOffset)
      expect(content).toHaveProperty('province')
      expect(content).toHaveProperty('city')
      expect(content).toHaveProperty('zipCode')
      expect(content).toHaveProperty('areaCode')
    })

    it('province and city are non-empty strings', () => {
      const record = reader.getRecord(0)
      const content = reader.getRecordContent(record.recordOffset)
      expect(typeof content.province).toBe('string')
      expect(typeof content.city).toBe('string')
      expect(content.province.length).toBeGreaterThan(0)
      expect(content.city.length).toBeGreaterThan(0)
    })

    it('zipCode and areaCode are strings (may be empty)', () => {
      const record = reader.getRecord(0)
      const content = reader.getRecordContent(record.recordOffset)
      expect(typeof content.zipCode).toBe('string')
      expect(typeof content.areaCode).toBe('string')
    })

    it('recordOffset 0 returns valid first record content', () => {
      const header = reader.readHeader()
      const firstRecord = reader.getRecord(0)
      const content = reader.getRecordContent(firstRecord.recordOffset)
      expect(content.province.length).toBeGreaterThan(0)
    })
  })
})
