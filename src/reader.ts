import type { PhoneDatHeader, PhoneRecord, RecordContent, PhoneType } from './types'

export class PhoneDatReader {
  private view: DataView

  // Header constants
  private readonly HEADER_LENGTH = 8
  private readonly RECORD_LENGTH = 9 // 4 + 4 + 1

  constructor(private buffer: ArrayBuffer) {
    this.view = new DataView(buffer)
  }

  readHeader(): PhoneDatHeader {
    const version = Buffer.from(this.buffer, 0, 4).toString('utf8')
    const firstOffset = this.view.getUint32(4, true) // little-endian
    return { version, firstPhoneRecordOffset: firstOffset }
  }

  getRecordCount(): number {
    const header = this.readHeader()
    const dataSectionSize = this.buffer.byteLength - header.firstPhoneRecordOffset
    return Math.floor(dataSectionSize / this.RECORD_LENGTH)
  }

  getRecord(index: number): PhoneRecord {
    const header = this.readHeader()
    const offset = header.firstPhoneRecordOffset + index * this.RECORD_LENGTH
    const phonePrefix = this.view.getUint32(offset, true)
    const recordOffset = this.view.getUint32(offset + 4, true)
    const phoneType = this.view.getUint8(offset + 8) as PhoneType
    return { phonePrefix, recordOffset, phoneType }
  }

  getRecordContent(recordOffset: number): RecordContent {
    const header = this.readHeader()
    const start = recordOffset
    // Find null terminator (search from start until firstPhoneRecordOffset)
    let end = start
    while (end < header.firstPhoneRecordOffset && this.view.getUint8(end) !== 0) {
      end++
    }
    const content = Buffer.from(this.buffer, start, end - start).toString('utf8')
    const [province, city, zipCode, areaCode] = content.split('|')
    return { province, city, zipCode, areaCode }
  }
}
