# API模块化迁移计划

## 已在apis目录中实现的功能

1. **系统相关**
   - 健康检查: `/api/health` (已在 `/apis/system/healthCheck.js` 实现)

2. **认证相关**
   - 登录: `/api/auth/login` (已在 `/apis/auth/login.js` 实现)

3. **用户管理**
   - 获取用户列表: `/api/users` (已在 `/apis/users/getUsers.js` 实现)
   - 创建用户: `/api/users` (已在 `/apis/users/createUser.js` 实现)
   - 更新用户: `/api/users/:userId` (已在 `/apis/users/updateUser.js` 实现)
   - 删除用户: `/api/users/:userId` (已在 `/apis/users/deleteUser.js` 实现)

4. **风险预警**
   - 获取风险预警列表: `/api/risk-warnings` (已在 `/apis/risk/getRiskWarnings.js` 实现)
   - 创建风险预警: `/api/risk-warnings` (已在 `/apis/risk/createRiskWarning.js` 实现)
   - 获取风险预警详情: `/api/risk-warnings/:id` (已在 `/apis/risk/getRiskWarningById.js` 实现)
   - 更新风险预警: `/api/risk-warnings/:id` (已在 `/apis/risk/updateRiskWarning.js` 实现)
   - 删除风险预警: `/api/risk-warnings/:id` (已在 `/apis/risk/deleteRiskWarning.js` 实现)
   - 更新风险预警状态: `/api/risk-warnings/:id/status` (已在 `/apis/risk/updateRiskWarningStatus.js` 实现)
   - 获取风险级别列表: `/api/risk-levels` (已在 `/apis/risk/getRiskLevels.js` 实现)
   - 获取风险状态列表: `/api/risk-statuses` (已在 `/apis/risk/getRiskStatuses.js` 实现)
   - 获取风险统计数据: `/api/risk-warnings/statistics` (已在 `/apis/risk/getRiskStatistics.js` 实现)
   - 获取预警状态历史记录: `/api/risk-warnings/:warningId/status-history` (已在 `/apis/risk/getRiskStatusHistory.js` 实现)
   - 添加预警状态历史记录: `/api/risk-warnings/status-history` (已在 `/apis/risk/addRiskStatusHistory.js` 实现)

5. **附件管理**
   - 获取附件列表: `/api/attachments/:warningId` (已在 `/apis/attachments/getAttachments.js` 实现)
   - 上传附件: `/api/risk-warnings/:warningId/attachments` (已在 `/apis/attachments/uploadAttachment.js` 实现)
   - 下载附件: `/api/attachments/:attachmentId/download` (已在 `/apis/attachments/downloadAttachment.js` 实现)
   - 预览附件: `/api/attachments/:attachmentId/preview` (已在 `/apis/attachments/previewAttachment.js` 实现)
   - 删除附件: `/api/attachments/:attachmentId` (已在 `/apis/attachments/deleteAttachment.js` 实现)

## 需要从api.js迁移的功能

1. **用户管理补充**
   - 获取用户个人资料: `/api/user/profile`
   - 更新用户个人资料: `/api/user/profile`
   - 修改密码: `/api/user/change-password`

2. **部门和单位相关**
   - 获取部门列表: `/api/police-personnel/departments`
   - 获取单位列表: `/api/police-personnel/units`
   - 根据ID获取人员信息: `/api/police-personnel/:id`

## 迁移策略

### 1. 用户个人资料相关API

| 功能 | 路径 | 目标文件 |
|------|------|----------|
| 获取用户个人资料 | `/api/user/profile` | `/apis/users/getProfile.js` |
| 更新用户个人资料 | `/api/user/profile` | `/apis/users/updateProfile.js` |
| 修改密码 | `/api/user/change-password` | `/apis/users/changePassword.js` |

### 2. 部门和单位相关API

| 功能 | 路径 | 目标文件 |
|------|------|----------|
| 获取部门列表 | `/api/police-personnel/departments` | `/apis/departments/getDepartments.js` |
| 获取单位列表 | `/api/police-personnel/units` | `/apis/departments/getUnits.js` |
| 根据ID获取人员信息 | `/api/police-personnel/:id` | `/apis/departments/getPersonnelById.js` |

## 文件命名规范

1. **文件命名**: 采用驼峰式命名，描述性强，如 `getUsers.js`, `updateUser.js`
2. **目录组织**: 按功能模块划分目录，如 `/apis/users/`, `/apis/risk/`
3. **模块导出**: 所有模块导出一个函数，接收 router 和数据库连接池参数
4. **注释规范**: 包含 Swagger 文档注释，说明 API 功能、参数和响应

## 迁移步骤

1. 创建所需的目录结构（如 `/apis/departments/`）
2. 为每个需要迁移的 API 端点创建对应的文件
3. 从 api.js 提取代码，按照模块化 API 的设计模式重构
4. 确保所有引用正确更新
5. 修改 routes/index.js，移除对 api.js 的引用
6. 测试所有 API 端点确保功能正常
7. 删除 api.js 文件