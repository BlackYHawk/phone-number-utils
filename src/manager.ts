import * as fs from 'fs'
import * as path from 'path'
import type { LookupResult } from './types'
import { PhoneDatReader } from './reader'
import { lookupPhone } from './lookup'

const DEFAULT_DAT_PATH = path.resolve(process.cwd(), 'phone.dat')
const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export class PhoneDatManager {
  private buffer: ArrayBuffer | null = null
  private url: string | null = null
  private etag: string | null = null
  private lastModified: string | null = null

  async load(datPath: string = DEFAULT_DAT_PATH): Promise<void> {
    const absolutePath = path.isAbsolute(datPath) ? datPath : path.resolve(process.cwd(), datPath)
    const fileBuffer = fs.readFileSync(absolutePath)
    this.validateBuffer(fileBuffer.buffer as ArrayBuffer)
    this.buffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength,
    ) as ArrayBuffer
    this.url = null
    this.etag = null
    this.lastModified = null
  }

  async loadFromUrl(url: string): Promise<void> {
    const headers: Record<string, string> = {}
    if (this.etag) headers['If-None-Match'] = this.etag
    if (this.lastModified) headers['If-Modified-Since'] = this.lastModified

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(30000),
    })

    if (response.status === 304) {
      // Not modified — keep existing data
      return
    }

    if (!response.ok) {
      throw new Error(`Failed to download phone.dat: ${response.status} ${response.statusText}`)
    }

    const arrayBuffer = await response.arrayBuffer()

    if (arrayBuffer.byteLength > MAX_FILE_SIZE) {
      throw new Error(`phone.dat file too large: ${arrayBuffer.byteLength} bytes (max ${MAX_FILE_SIZE})`)
    }

    if (arrayBuffer.byteLength < 8) {
      throw new Error(`phone.dat file too small: ${arrayBuffer.byteLength} bytes`)
    }

    this.validateBuffer(arrayBuffer)
    this.buffer = arrayBuffer
    this.url = url
    this.etag = response.headers.get('ETag') ?? null
    this.lastModified = response.headers.get('Last-Modified') ?? null
  }

  async reload(): Promise<void> {
    if (!this.url) {
      throw new Error('No URL configured — call loadFromUrl first')
    }
    await this.loadFromUrl(this.url)
  }

  getVersion(): string | null {
    if (!this.buffer) return null
    const reader = new PhoneDatReader(this.buffer)
    return reader.readHeader().version
  }

  isLoaded(): boolean {
    return this.buffer !== null
  }

  lookup(phoneNumber: string): LookupResult | null {
    if (!this.buffer) {
      throw new Error('phone.dat not loaded — call load() or loadFromUrl() first')
    }
    return lookupPhone(this.buffer, phoneNumber)
  }

  private validateBuffer(buffer: ArrayBuffer): void {
    const view = new DataView(buffer)
    // Verify version bytes are non-empty ASCII printable
    const versionBytes = new Uint8Array(buffer, 0, 4)
    for (let i = 0; i < 4; i++) {
      const b = versionBytes[i]
      if (b < 32 || b > 126) {
        throw new Error('Invalid phone.dat: version bytes are not printable ASCII')
      }
    }
    // Verify first offset is within bounds
    const firstOffset = view.getUint32(4, true)
    if (firstOffset < 8 || firstOffset >= buffer.byteLength) {
      throw new Error(`Invalid phone.dat: first offset ${firstOffset} out of bounds`)
    }
  }
}

// Singleton instance
export const phoneDatManager = new PhoneDatManager()
