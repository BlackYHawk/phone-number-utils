export enum PhoneType {
  ChinaMobile = 1,
  ChinaUnicom = 2,
  ChinaTelecom = 3,
  ChinaTelecomVirtual = 4,
  ChinaUnicomVirtual = 5,
  ChinaMobileVirtual = 6,
  ChinaBroadcasting = 7,
  ChinaBroadcastingVirtual = 8,
}

export const PhoneTypeNames: Record<PhoneType, string> = {
  [PhoneType.ChinaMobile]: '中国移动',
  [PhoneType.ChinaUnicom]: '中国联通',
  [PhoneType.ChinaTelecom]: '中国电信',
  [PhoneType.ChinaTelecomVirtual]: '电信虚拟运营商',
  [PhoneType.ChinaUnicomVirtual]: '联通虚拟运营商',
  [PhoneType.ChinaMobileVirtual]: '移动虚拟运营商',
  [PhoneType.ChinaBroadcasting]: '中国广电',
  [PhoneType.ChinaBroadcastingVirtual]: '广电虚拟运营商',
}

export interface PhoneDatHeader {
  version: string
  firstPhoneRecordOffset: number
}

export interface PhoneRecord {
  phonePrefix: number
  recordOffset: number
  phoneType: PhoneType
}

export interface RecordContent {
  province: string
  city: string
  zipCode: string
  areaCode: string
}

export interface LookupResult {
  phonePrefix: number
  content: RecordContent
  phoneType: PhoneType
}
