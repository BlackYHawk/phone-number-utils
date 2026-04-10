import { describe, it, expect, beforeAll, afterEach, vi } from 'vitest'
import path from 'path'
import { PhoneDatManager } from '../src/manager'
import { PhoneType } from '../src/types'

describe('PhoneDatManager', () => {
  let manager: PhoneDatManager

  beforeAll(() => {
    manager = new PhoneDatManager()
  })

  afterEach(() => {
    // Reset manager state after each test
    manager = new PhoneDatManager()
  })

  describe('load', () => {
    it('loads phone.dat from local file path', async () => {
      const datPath = path.resolve(process.cwd(), 'phone.dat')
      await manager.load(datPath)
      expect(manager.isLoaded()).toBe(true)
    })

    it('getVersion returns correct version string', async () => {
      const datPath = path.resolve(process.cwd(), 'phone.dat')
      await manager.load(datPath)
      expect(manager.getVersion()).toBe('2604')
    })

    it('lookup returns result for valid phone number', async () => {
      const datPath = path.resolve(process.cwd(), 'phone.dat')
      await manager.load(datPath)
      const result = manager.lookup('1585821')
      expect(result).not.toBeNull()
      if (result) {
        expect(result.phonePrefix).toBe(1585821)
        expect(result.content.province).toBe('浙江')
        expect(result.content.city).toBe('杭州')
      }
    })

    it('lookup throws error when not loaded', () => {
      expect(() => manager.lookup('15858217054')).toThrow('phone.dat not loaded')
    })

    it('isLoaded returns false before load', () => {
      expect(manager.isLoaded()).toBe(false)
    })

    it('isLoaded returns true after load', async () => {
      const datPath = path.resolve(process.cwd(), 'phone.dat')
      await manager.load(datPath)
      expect(manager.isLoaded()).toBe(true)
    })

    it('throws error for non-existent file', async () => {
      await expect(manager.load('/non/existent/path.dat')).rejects.toThrow()
    })

    it('throws error for invalid buffer (bad version bytes)', async () => {
      // Create an invalid buffer with non-printable version bytes
      const invalidBuffer = Buffer.alloc(100)
      invalidBuffer.write('XX', 0, 2) // Non-printable chars
      invalidBuffer.writeUInt32LE(8, 4) // Valid offset
      const tmpPath = path.resolve(process.cwd(), 'phone_invalid_test.dat')
      require('fs').writeFileSync(tmpPath, invalidBuffer)
      try {
        await expect(manager.load(tmpPath)).rejects.toThrow('Invalid phone.dat')
      } finally {
        require('fs').unlinkSync(tmpPath)
      }
    })

    it('throws error when first offset is out of bounds', async () => {
      const invalidBuffer = Buffer.alloc(100)
      invalidBuffer.write('2312', 0, 4)
      invalidBuffer.writeUInt32LE(200, 4) // Offset beyond buffer size
      const tmpPath = path.resolve(process.cwd(), 'phone_bad_offset_test.dat')
      require('fs').writeFileSync(tmpPath, invalidBuffer)
      try {
        await expect(manager.load(tmpPath)).rejects.toThrow('first offset')
      } finally {
        require('fs').unlinkSync(tmpPath)
      }
    })
  })

  it('returns null for unknown prefix', async () => {
    const datPath = path.resolve(process.cwd(), 'phone.dat')
    await manager.load(datPath)
    const result = manager.lookup('19999999999')
    expect(result).toBeNull()
  })

  it('returns correct phoneType for known prefixes', async () => {
    const datPath = path.resolve(process.cwd(), 'phone.dat')
    await manager.load(datPath)
    const result = manager.lookup('15858217054')
    expect(result).not.toBeNull()
    if (result) {
      expect(Object.values(PhoneType).includes(result.phoneType)).toBe(true)
    }
  })

  describe('performance', () => {
    it('single lookup query time', async () => {
      const datPath = path.resolve(process.cwd(), 'phone.dat')
      await manager.load(datPath)

      const start = performance.now()
      manager.lookup('15858217054')
      const end = performance.now()

      const duration = end - start
      console.log(`Single lookup duration: ${duration.toFixed(3)}ms`)
      expect(duration).toBeLessThan(10)
    })

    it('1000 lookups average time', async () => {
      const datPath = path.resolve(process.cwd(), 'phone.dat')
      await manager.load(datPath)

      const numbers = [
        '15858217054', '13955221049', '18600000001', '15012345678',
        '13123456789', '18012345678', '17712345678', '13612345678',
      ]

      const start = performance.now()
      for (let i = 0; i < 1000; i++) {
        manager.lookup(numbers[i % numbers.length])
      }
      const end = performance.now()

      const avgDuration = (end - start) / 1000
      console.log(`Average lookup time: ${avgDuration.toFixed(3)}ms`)
      expect(avgDuration).toBeLessThan(1)
    })
  })
})
