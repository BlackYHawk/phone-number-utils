/**
 * dat-to-excel.ts
 * Converts phone.dat binary file to Excel (.xlsx) format
 *
 * Usage: npx tsx scripts/dat-to-excel.ts [phone.dat] [output.xlsx]
 */

import * as fs from 'fs'
import * as path from 'path'
import * as XLSX from 'xlsx'

interface PhoneDatHeader {
  version: string
  firstPhoneRecordOffset: number
}

interface PhoneRecord {
  phonePrefix: number
  recordOffset: number
  phoneType: number
}

const HEADER_LENGTH = 8
const RECORD_LENGTH = 9

const PhoneTypeNames: Record<number, string> = {
  1: '中国移动',
  2: '中国联通',
  3: '中国电信',
  4: '电信虚拟运营商',
  5: '联通虚拟运营商',
  6: '移动虚拟运营商',
  7: '中国广电',
  8: '广电虚拟运营商',
}

function readHeader(buffer: Buffer): PhoneDatHeader {
  const version = buffer.slice(0, 4).toString('utf8')
  const firstOffset = buffer.readUInt32LE(4)
  return { version, firstPhoneRecordOffset: firstOffset }
}

function getRecordCount(buffer: Buffer, header: PhoneDatHeader): number {
  const dataSectionSize = buffer.length - header.firstPhoneRecordOffset
  return Math.floor(dataSectionSize / RECORD_LENGTH)
}

function getRecord(buffer: Buffer, header: PhoneDatHeader, index: number): PhoneRecord {
  const offset = header.firstPhoneRecordOffset + index * RECORD_LENGTH
  const phonePrefix = buffer.readUInt32LE(offset)
  const recordOffset = buffer.readUInt32LE(offset + 4)
  const phoneType = buffer.readUInt8(offset + 8)
  return { phonePrefix, recordOffset, phoneType }
}

function getRecordContent(buffer: Buffer, header: PhoneDatHeader, recordOffset: number): { province: string; city: string; zipCode: string; areaCode: string } {
  const start = recordOffset
  let end = start
  while (end < header.firstPhoneRecordOffset && buffer[end] !== 0) {
    end++
  }
  const content = buffer.slice(start, end).toString('utf8')
  const [province, city, zipCode, areaCode] = content.split('|')
  return { province, city, zipCode, areaCode }
}

function main() {
  const inputPath = path.resolve(process.argv[2] || './phone.dat')
  const outputPath = path.resolve(process.argv[3] || './phone.xlsx')

  console.log(`Reading: ${inputPath}`)
  const buffer = fs.readFileSync(inputPath)

  const header = readHeader(buffer)
  console.log(`Version: ${header.version}`)
  console.log(`First record offset: ${header.firstPhoneRecordOffset}`)

  const count = getRecordCount(buffer, header)
  console.log(`Total records: ${count}`)

  const rows: { prefix: number; province: string; city: string; zipCode: string; areaCode: string; carrier: string }[] = []

  for (let i = 0; i < count; i++) {
    const record = getRecord(buffer, header, i)
    const content = getRecordContent(buffer, header, record.recordOffset)
    const carrier = PhoneTypeNames[record.phoneType] ?? '未知'

    rows.push({
      prefix: record.phonePrefix,
      province: content.province,
      city: content.city,
      zipCode: content.zipCode,
      areaCode: content.areaCode,
      carrier,
    })

    if ((i + 1) % 100000 === 0) {
      console.log(`Processed ${i + 1} / ${count} records...`)
    }
  }

  console.log(`Writing ${rows.length} rows to: ${outputPath}`)
  const worksheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, 'phone')
  XLSX.writeFile(workbook, outputPath)

  console.log('Done!')
}

main()
