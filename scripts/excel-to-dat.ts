/**
 * excel-to-dat.ts
 * Converts Excel (.xlsx) file back to phone.dat binary format
 *
 * Expected Excel columns: prefix, province, city, zipCode, areaCode, carrier
 *
 * Usage: npx tsx scripts/excel-to-dat.ts [input.xlsx] [output.dat]
 */

import * as fs from 'fs'
import * as path from 'path'
import * as XLSX from 'xlsx'

const PhoneTypeToId: Record<string, number> = {
  '中国移动': 1,
  '中国联通': 2,
  '中国电信': 3,
  '电信虚拟运营商': 4,
  '联通虚拟运营商': 5,
  '移动虚拟运营商': 6,
  '中国广电': 7,
  '广电虚拟运营商': 8,
}

const HEADER_LENGTH = 8
const RECORD_LENGTH = 9
const DEFAULT_VERSION = '2604'

interface ExcelRow {
  prefix: number
  province: string
  city: string
  zipCode: string
  areaCode: string
  carrier: string
}

function main() {
  const inputPath = path.resolve(process.argv[2] || './phone.xlsx')
  const outputPath = path.resolve(process.argv[3] || './phone.dat')

  console.log(`Reading: ${inputPath}`)
  const workbook = XLSX.readFile(inputPath)
  const sheetName = workbook.SheetNames[0]
  const worksheet = workbook.Sheets[sheetName]
  const rows = XLSX.utils.sheet_to_json<ExcelRow>(worksheet)

  console.log(`Total rows: ${rows.length}`)

  // Sort by prefix ascending (required for binary search)
  rows.sort((a, b) => a.prefix - b.prefix)

  // Build deduplicated string pool (original format uses string sharing)
  // Map: stringKey -> offset in data section
  const stringPool = new Map<string, number>()
  const uniqueStrings: string[] = []
  let dataSize = 0

  // First pass: calculate unique strings and total size (with null terminator)
  for (const row of rows) {
    const key = `${row.province}|${row.city}|${row.zipCode}|${row.areaCode}`
    if (!stringPool.has(key)) {
      stringPool.set(key, dataSize)
      uniqueStrings.push(key)
      dataSize += Buffer.byteLength(key, 'utf8') + 1 // +1 for null terminator
    }
  }

  console.log(`Unique strings: ${uniqueStrings.length}`)

  // Build data section with deduplicated strings (null-terminated)
  const dataSection = Buffer.alloc(dataSize)
  let offset = 0
  for (const str of uniqueStrings) {
    const len = Buffer.from(str, 'utf8').copy(dataSection, offset)
    offset += len
    dataSection[offset] = 0 // null terminator
    offset += 1
  }

  // Align firstOffset to 4 bytes
  let firstOffset = dataSection.length
  while (firstOffset % 4 !== 0) {
    firstOffset++
  }

  // Pad data section to 4-byte alignment
  const paddedDataSize = dataSize % 4 === 0 ? dataSize : dataSize + (4 - dataSize % 4)

  // Build records section - pre-allocate for efficiency
  // Note: recordOffset must be absolute position in file (data section starts at byte 8)
  const recordsSection = Buffer.alloc(rows.length * RECORD_LENGTH)
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    const key = `${row.province}|${row.city}|${row.zipCode}|${row.areaCode}`
    const recordOffset = stringPool.get(key)! + HEADER_LENGTH // +8 for header
    const carrier = row.carrier || '未知'
    const phoneType = PhoneTypeToId[carrier] || 0

    const pos = i * RECORD_LENGTH
    recordsSection.writeUInt32LE(row.prefix, pos)
    recordsSection.writeUInt32LE(recordOffset, pos + 4)
    recordsSection.writeUInt8(phoneType, pos + 8)
  }

  // Build header: version (4 bytes) + firstOffset (4 bytes)
  const headerBuf = Buffer.alloc(HEADER_LENGTH)
  headerBuf.write(DEFAULT_VERSION, 0, 4, 'utf8')
  // firstOffset = header(8) + padded data size
  headerBuf.writeUInt32LE(HEADER_LENGTH + paddedDataSize, 4)

  // Build final buffer: [header][data section (padded)][records]
  const paddingSize = paddedDataSize - dataSize
  const paddedData = Buffer.concat([dataSection, Buffer.alloc(paddingSize)])
  const result = Buffer.concat([headerBuf, paddedData, recordsSection])

  console.log(`Writing ${result.length} bytes to: ${outputPath}`)
  fs.writeFileSync(outputPath, result)

  // Verify
  const verifyBuf = fs.readFileSync(outputPath)
  const verifyVersion = verifyBuf.slice(0, 4).toString('utf8')
  const verifyOffset = verifyBuf.readUInt32LE(4)
  const verifyCount = Math.floor((verifyBuf.length - verifyOffset) / RECORD_LENGTH)
  console.log(`Verify: version=${verifyVersion}, firstOffset=${verifyOffset}, recordCount=${verifyCount}`)

  console.log('Done!')
}

main()
