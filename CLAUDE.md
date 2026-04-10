# CLAUDE.md

此文件为 Claude Code 的项目说明文件，定义项目架构和开发规范。

## 项目概述

phone-number-cn 是一个手机号码归属地和运营商查询工具库，使用二进制 `.dat` 文件存储数据，支持本地文件和远程 URL 加载。

## 技术栈

- **语言**：TypeScript
- **测试**：Vitest
- **构建**：TypeScript Compiler (tsc)
- **格式**：Prettier

## 构建命令

```bash
npm run build   # TypeScript 编译
npm run test    # 运行测试
npm run lint    # ESLint 检查
npm run typecheck # 类型检查
```

## 核心模块

### src/index.ts
入口文件，导出便捷 `lookup()` 函数，自动加载当前目录下的 `phone.dat` 文件。

### src/types.ts
类型定义，包含 `PhoneType` 枚举、`LookupResult`、`PhoneDatHeader` 等接口。

### src/reader.ts
`PhoneDatReader` 类负责读取二进制 .dat 文件格式：
- **Header**：前 4 字节为版本号（UTF-8），后 4 字节为第一条记录的偏移量
- **索引区**：每条记录 9 字节（4 字节前缀 + 4 字节内容偏移 + 1 字节运营商类型）
- **数据区**：存储实际内容，格式为 `省|市|邮编|区号`，以 `\0` 结尾

### src/lookup.ts
`lookupPhone()` 函数实现二分查找，支持：
- 自动去除 +86 国家代码
- 提取前 7 位数字进行匹配
- 返回归属地信息和运营商类型

### src/manager.ts
`PhoneDatManager` 类管理数据加载：
- `load()`：从本地文件加载
- `loadFromUrl()`：从远程 URL 加载（支持 ETag/Last-Modified 缓存）
- `lookup()`：查询号码

## 数据文件格式（.dat）

```
[版本号: 4字节][首条记录偏移: 4字节][索引区][数据区]
```

索引区每条记录：
| 字段 | 长度 | 说明 |
|------|------|------|
| phonePrefix | 4字节 uint32 | 手机号前缀 |
| recordOffset | 4字节 uint32 | 内容在数据区的偏移 |
| phoneType | 1字节 | 运营商类型 |

数据区内容格式：`省|市|邮编|区号\0`

## 开发规范

### 代码风格
- 使用 Prettier 自动格式化
- ESLint 检查 TypeScript 代码
- 遵循 `src/` 目录结构组织代码

### 测试
- 使用 Vitest 进行单元测试
- 测试文件位于 `test/` 目录
- 运行 `npm test` 执行全部测试

### 提交规范
使用 Conventional Commits 格式：
```
<type>: <description>

feat: 添加新功能
fix: 修复问题
docs: 文档更新
test: 测试相关
chore: 构建/工具
```

## 脚本

### scripts/excel-to-dat.ts
将 Excel 文件（phone.xlsx）转换为二进制 .dat 格式。

### scripts/dat-to-excel.ts
将二进制 .dat 文件导出为 Excel 格式。

## 注意事项

- .dat 文件使用小端序（little-endian）存储多字节整数
- 数据文件最大 50MB
- 远程加载超时时间为 30 秒
- 便捷 `lookup()` 函数默认查找当前目录下的 `phone.dat`
