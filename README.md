# phone-number-cn

手机号码归属地和运营商查询工具库，支持从 `.dat` 文件高效读取数据。

## 功能特性

- **号码查询**：根据手机号查询归属地（省/市）、区号、邮编
- **运营商识别**：识别中国移动、中国联通、中国电信及虚拟运营商
- **高效存储**：使用二进制 `.dat` 文件存储，支持大文件快速读取
- **URL 远程加载**：支持从远程 URL 加载数据文件（带 ETag/Last-Modified 缓存）
- **零外部依赖**：核心模块无第三方依赖

## 安装

```bash
npm install phone-number-cn
```

## 数据文件

使用 `phone.dat` 文件（由 `phone.xlsx` 转换而来）。

转换脚本位于 `scripts/` 目录：
- `excel-to-dat.ts`：将 Excel 文件转换为二进制 .dat 格式
- `dat-to-excel.ts`：将二进制 .dat 文件导出为 Excel 格式

## 使用方法

### 便捷用法（推荐）

自动查找并加载当前目录下的 `phone.dat` 文件：

```typescript
import { lookup } from 'phone-number-cn'

const result = lookup('13800138000')
if (result) {
  console.log(result.content.province)  // 省
  console.log(result.content.city)     // 市
  console.log(result.content.areaCode) // 区号
  console.log(result.content.zipCode)  // 邮编
  console.log(result.phoneType)        // 运营商类型
}
```

### 手动加载文件

```typescript
import { PhoneDatManager } from 'phone-number-cn'

const manager = new PhoneDatManager()
await manager.load('path/to/phone.dat')

const result = manager.lookup('13800138000')
```

### 远程 URL 查询

```typescript
const manager = new PhoneDatManager()
await manager.loadFromUrl('https://example.com/phone.dat')

const result = manager.lookup('13800138000')
```

### 低级 API

```typescript
import { lookupPhone } from 'phone-number-cn'

const result = lookupPhone(buffer, '13800138000')
```

## API

### lookup(phoneNumber)

便捷函数，自动加载 `phone.dat` 并查询号码信息。

| 参数 | 类型 | 说明 |
|------|------|------|
| `phoneNumber` | `string` | 手机号（支持带 +86 前缀） |

返回 `LookupResult | null`

### PhoneDatManager

| 方法 | 说明 |
|------|------|
| `load(datPath)` | 从本地文件加载数据 |
| `loadFromUrl(url)` | 从远程 URL 加载数据 |
| `reload()` | 重新加载远程数据（使用缓存） |
| `lookup(phoneNumber)` | 查询号码信息 |
| `getVersion()` | 获取数据版本 |
| `isLoaded()` | 检查是否已加载 |

### LookupResult

```typescript
interface LookupResult {
  phonePrefix: number      // 手机号前缀
  content: {
    province: string       // 省
    city: string           // 市
    zipCode: string        // 邮编
    areaCode: string       // 区号
  }
  phoneType: PhoneType     // 运营商类型
}
```

### PhoneType 运营商类型

| 值 | 名称 |
|----|------|
| 1 | 中国移动 |
| 2 | 中国联通 |
| 3 | 中国电信 |
| 4 | 电信虚拟运营商 |
| 5 | 联通虚拟运营商 |
| 6 | 移动虚拟运营商 |
| 7 | 中国广电 |
| 8 | 广电虚拟运营商 |

## 开发

```bash
# 构建
npm run build

# 运行测试
npm test

# 类型检查
npm run typecheck

# 代码检查
npm run lint
```

## 项目结构

```
phone-number-cn/
├── src/
│   ├── index.ts       # 入口文件，导出便捷lookup函数
│   ├── types.ts       # 类型定义
│   ├── reader.ts      # .dat 文件读取器
│   ├── lookup.ts      # 手机号查询逻辑
│   └── manager.ts     # 数据管理器（支持本地/远程加载）
├── scripts/
│   ├── excel-to-dat.ts  # Excel → .dat 转换
│   └── dat-to-excel.ts  # .dat → Excel 转换
└── test/
    ├── reader.test.ts
    ├── lookup.test.ts
    └── manager.test.ts
```

## 协议

Apache License 2.0 - 详见 [LICENSE](LICENSE) 文件

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=BlackYHawk/phone-number-utils&type=date&legend=top-left)](https://www.star-history.com/#BlackYHawk/phone-number-utils&type=date&legend=top-left)
