import * as fs from 'fs'
import * as path from 'path'
import type { LookupResult } from './types'
import { phoneDatManager } from './manager'

const DEFAULT_DAT_PATH = 'phone.dat'

let initialized = false
let initPromise: Promise<void> | null = null

function ensureInitialized(): void {
  if (initialized) return

  // Prevent concurrent initialization
  if (!initPromise) {
    initPromise = (async () => {
      const datPath = path.resolve(process.cwd(), DEFAULT_DAT_PATH)
      if (fs.existsSync(datPath)) {
        await phoneDatManager.load(datPath)
      }
      initialized = true
    })()
  }

  // Block until done (throw away promise but don't await)
  initPromise.catch(() => {
    initPromise = null
    initialized = false
  })
}

/**
 * 根据手机号查询运营商、归属地等信息
 * 默认使用当前目录下的 phone.dat 文件
 */
export function lookup(phoneNumber: string): LookupResult | null {
  ensureInitialized()
  return phoneDatManager.lookup(phoneNumber)
}

export {
  PhoneDatManager,
  phoneDatManager,
} from './manager'

export {
  lookupPhone,
} from './lookup'

export {
  PhoneType,
  PhoneTypeNames,
  type PhoneDatHeader,
  type PhoneRecord,
  type RecordContent,
  type LookupResult,
} from './types'
