# 队伍管理系统后端API文档

本文档详细介绍了队伍管理系统后端提供的所有API接口，包括认证、用户管理、风险预警、标签管理、附件管理等功能模块。

## 目录

- [认证相关接口](#认证相关接口)
- [用户管理接口](#用户管理接口)
- [风险预警接口](#风险预警接口)
- [附件管理接口](#附件管理接口)
- [标签管理接口](#标签管理接口)
- [民警标签接口](#民警标签接口)
- [系统接口](#系统接口)

## 通用信息

### 基础URL

```
http://localhost:3000/api
```

### 认证方式

系统使用JWT（JSON Web Token）进行认证。除登录接口外，所有接口都需要在请求头中携带有效的JWT令牌：

```
Authorization: Bearer {token}
```

### 响应格式

所有API接口返回统一的JSON格式响应：

#### 成功响应

```json
{
  "success": true,
  "message": "操作成功",
  "data": { ... }
}
```

#### 错误响应

```json
{
  "success": false,
  "message": "错误信息",
  "error": { ... }
}
```

## 认证相关接口

### 用户登录

**接口路径**：`/auth/login`
**请求方法**：`POST`
**认证要求**：无需认证

**请求体**：
```json
{
  "username": "admin",
  "password": "password123"
}
```

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 | 示例 |
|--------|------|------|------|------|
| username | string | 是 | 用户名 | admin |
| password | string | 是 | 密码 | password123 |

**响应示例**：
```json
{
  "success": true,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "role": "SA",
      "department_id": 1,
      "police_id": 1,
      "police_name": "张三"
    }
  }
}
```

**错误响应**：
- 400: 参数验证失败
- 401: 用户名或密码错误
- 403: 账号已被禁用
- 500: 服务器内部错误

## 用户管理接口

### 获取用户列表

**接口路径**：`/users`
**请求方法**：`GET`
**认证要求**：需要认证（管理员权限）

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 | 默认值 |
|--------|------|------|------|--------|
| page | integer | 否 | 页码 | 1 |
| pageSize | integer | 否 | 每页数量 | 10 |
| keyword | string | 否 | 搜索关键词（用户名、真实姓名） | - |
| departmentId | integer | 否 | 部门ID | - |

**响应示例**：
```json
{
  "success": true,
  "message": "获取用户列表成功",
  "data": {
    "list": [
      {
        "userId": 1,
        "username": "admin",
        "realName": "管理员",
        "role": "SA",
        "status": 1,
        "departmentId": 1,
        "departmentName": "IT部门",
        "created_at": "2023-01-01 00:00:00",
        "updated_at": "2023-01-01 00:00:00"
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 10,
      "total": 1
    }
  }
}
```

### 创建用户

**接口路径**：`/users`
**请求方法**：`POST`
**认证要求**：需要认证（管理员权限）

**请求体**：
```json
{
  "username": "newuser",
  "password": "password123",
  "police_id": 1,
  "role": "IA"
}
```

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| username | string | 是 | 用户名 |
| password | string | 是 | 初始密码 |
| police_id | integer | 否 | 关联的民警ID |
| role | string | 是 | 角色：SA（系统管理员）、IA（风险处理者） |

**错误响应**：
- 400: 参数错误
- 401: 未授权访问
- 403: 权限不足
- 409: 用户名已存在
- 500: 服务器内部错误

### 更新用户信息

**接口路径**：`/users/{userId}`
**请求方法**：`PUT`
**认证要求**：需要认证（管理员权限）

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| userId | integer | 是 | 用户ID（路径参数） |
| role | string | 否 | 角色：SA（系统管理员）、IA（风险处理者） |
| status | string | 否 | 状态：active（启用）、inactive（禁用） |
| police_id | integer | 否 | 关联的民警ID |

**错误响应**：
- 400: 参数错误
- 401: 未授权访问
- 403: 权限不足
- 404: 用户不存在
- 500: 服务器内部错误

### 删除用户

**接口路径**：`/users/{userId}`
**请求方法**：`DELETE`
**认证要求**：需要认证（管理员权限）

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| userId | integer | 是 | 用户ID（路径参数） |

### 获取用户个人信息

**接口路径**：`/user/profile`
**请求方法**：`GET`
**认证要求**：需要认证

### 更新个人信息

**接口路径**：`/user/profile`
**请求方法**：`PUT`
**认证要求**：需要认证

### 修改密码

**接口路径**：`/user/change-password`
**请求方法**：`PUT`
**认证要求**：需要认证

## 风险预警接口

### 获取风险预警列表

**接口路径**：`/risk-warnings`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 | 默认值 |
|--------|------|------|------|--------|
| page | integer | 否 | 页码 | 1 |
| pageSize | integer | 否 | 每页数量 | 10 |
| keyword | string | 否 | 搜索关键词 | - |
| status | string | 否 | 预警状态 | - |
| riskLevel | string | 否 | 风险级别 | - |
| departmentId | integer | 否 | 部门ID | - |
| startDate | string | 否 | 开始日期（格式：YYYY-MM-DD） | - |
| endDate | string | 否 | 结束日期（格式：YYYY-MM-DD） | - |

### 创建风险预警

**接口路径**：`/risk-warnings`
**请求方法**：`POST`
**认证要求**：需要认证

**请求体**：
```json
{
  "title": "高风险预警",
  "description": "这是一个高风险预警描述",
  "riskLevel": "high",
  "departmentId": 1,
  "warningNo": "RW202301010001",
  "relatedPerson": "张三",
  "relatedPhone": "13800138000",
  "address": "北京市朝阳区",
  "latitude": 39.9042,
  "longitude": 116.4074
}
```

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| title | string | 是 | 预警标题 |
| description | string | 是 | 预警描述 |
| riskLevel | string | 是 | 风险级别 |
| departmentId | integer | 是 | 部门ID |
| warningNo | string | 否 | 预警编号（如果未提供，系统会自动生成） |
| relatedPerson | string | 否 | 相关人员 |
| relatedPhone | string | 否 | 相关电话 |
| address | string | 否 | 地址 |
| latitude | number | 否 | 纬度 |
| longitude | number | 否 | 经度 |

### 获取单个预警详情

**接口路径**：`/risk-warnings/{id}`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| id | integer | 是 | 预警ID（路径参数） |

### 更新风险预警

**接口路径**：`/risk-warnings/{id}`
**请求方法**：`PUT`
**认证要求**：需要认证

### 删除风险预警

**接口路径**：`/risk-warnings/{id}`
**请求方法**：`DELETE`
**认证要求**：需要认证

### 更新风险预警状态

**接口路径**：`/risk-warnings/{id}/status`
**请求方法**：`PUT`
**认证要求**：需要认证

**请求体**：
```json
{
  "status": "processed"
}
```

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| id | integer | 是 | 预警ID（路径参数） |
| status | string | 是 | 新状态 |

### 获取预警统计数据

**接口路径**：`/risk-warnings/statistics`
**请求方法**：`GET`
**认证要求**：需要认证

### 获取风险级别列表

**接口路径**：`/risk-levels`
**请求方法**：`GET`
**认证要求**：需要认证

### 获取风险状态列表

**接口路径**：`/risk-statuses`
**请求方法**：`GET`
**认证要求**：需要认证

### 获取预警状态历史记录

**接口路径**：`/risk-warnings/{warningId}/status-history`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| warningId | integer | 是 | 预警ID（路径参数） |

### 添加预警状态历史记录

**接口路径**：`/risk-warnings/status-history`
**请求方法**：`POST`
**认证要求**：需要认证

## 附件管理接口

### 上传附件

**接口路径**：`/risk-warnings/{warningId}/attachments`
**请求方法**：`POST`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| warningId | integer | 是 | 预警ID（路径参数） |
| file | binary | 是 | 文件（multipart/form-data格式） |
| description | string | 否 | 文件描述 |

**支持的文件类型**：jpg, jpeg, png, pdf, doc, docx, xls, xlsx, txt
**文件大小限制**：10MB

### 获取附件列表

**接口路径**：`/risk-warnings/{warningId}/attachments`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| warningId | integer | 是 | 预警ID（路径参数） |

### 下载附件

**接口路径**：`/attachments/{attachmentId}/download`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| attachmentId | integer | 是 | 附件ID（路径参数） |

### 预览附件

**接口路径**：`/attachments/{attachmentId}/preview`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| attachmentId | integer | 是 | 附件ID（路径参数） |

**注意**：仅支持图片类型文件预览（jpg, jpeg, png, gif, bmp）

### 删除附件

**接口路径**：`/attachments/{attachmentId}`
**请求方法**：`DELETE`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| attachmentId | integer | 是 | 附件ID（路径参数） |

## 标签管理接口

### 获取标签列表

**接口路径**：`/tags`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| categoryId | integer | 否 | 按分类筛选 |

**响应示例**：
```json
{
  "success": true,
  "message": "获取标签列表成功",
  "data": [
    {
      "id": 1,
      "name": "标签1",
      "color": "#FF0000",
      "description": "标签描述",
      "categoryId": 1,
      "sortOrder": 1,
      "createTime": "2023-01-01 00:00:00",
      "updateTime": "2023-01-01 00:00:00",
      "categoryName": "分类1"
    }
  ]
}
```

### 创建标签

**接口路径**：`/tags`
**请求方法**：`POST`
**认证要求**：需要认证

### 更新标签

**接口路径**：`/tags/{tagId}`
**请求方法**：`PUT`
**认证要求**：需要认证

### 删除标签

**接口路径**：`/tags/{tagId}`
**请求方法**：`DELETE`
**认证要求**：需要认证

### 获取标签分类列表

**接口路径**：`/tag-categories`
**请求方法**：`GET`
**认证要求**：需要认证

**响应示例**：
```json
{
  "success": true,
  "message": "获取标签分类列表成功",
  "data": [
    {
      "id": 1,
      "name": "分类1",
      "description": "分类描述",
      "sortOrder": 1,
      "createTime": "2023-01-01 00:00:00",
      "updateTime": "2023-01-01 00:00:00"
    }
  ]
}
```

### 创建标签分类

**接口路径**：`/tag-categories`
**请求方法**：`POST`
**认证要求**：需要认证

### 更新标签分类

**接口路径**：`/tag-categories/{categoryId}`
**请求方法**：`PUT`
**认证要求**：需要认证

### 删除标签分类

**接口路径**：`/tag-categories/{categoryId}`
**请求方法**：`DELETE`
**认证要求**：需要认证

## 民警标签接口

### 获取民警的标签列表

**接口路径**：`/police-tags/{policeId}`
**请求方法**：`GET`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| policeId | integer | 是 | 民警ID（路径参数） |

**响应示例**：
```json
{
  "success": true,
  "message": "获取民警标签列表成功",
  "data": [
    {
      "relationId": 1,
      "id": 1,
      "name": "标签1",
      "color": "#FF0000",
      "description": "标签描述",
      "categoryId": 1,
      "categoryName": "分类1",
      "createBy": 1,
      "createTime": "2023-01-01 00:00:00",
      "remark": "备注"
    }
  ]
}
```

### 添加民警标签

**接口路径**：`/police-tags`
**请求方法**：`POST`
**认证要求**：需要认证

### 移除民警标签

**接口路径**：`/police-tags/{policeId}/{tagId}`
**请求方法**：`DELETE`
**认证要求**：需要认证

**请求参数**：
| 参数名 | 类型 | 必需 | 描述 |
|--------|------|------|------|
| policeId | integer | 是 | 民警ID（路径参数） |
| tagId | integer | 是 | 标签ID（路径参数） |

## 系统接口

### 健康检查

**接口路径**：`/health`
**请求方法**：`GET`
**认证要求**：无需认证

**响应示例**：
```json
{
  "success": true,
  "message": "服务运行正常",
  "timestamp": "2023-01-01T00:00:00.000Z"
}
```

## 错误码说明

| 错误码 | 说明 |
|--------|------|
| 400 | 参数错误 |
| 401 | 未授权访问 |
| 403 | 权限不足或账号被禁用 |
| 404 | 资源不存在 |
| 409 | 资源冲突（如用户名已存在） |
| 500 | 服务器内部错误 |

## 注意事项

1. 所有需要认证的接口，请确保在请求头中携带有效的JWT令牌
2. 文件上传接口使用multipart/form-data格式
3. 日期格式统一使用YYYY-MM-DD或YYYY-MM-DD HH:mm:ss
4. 敏感操作（如删除、更新重要数据）请先验证用户权限
5. 批量操作时请注意性能优化，避免一次性处理过多数据

---

文档生成日期：2023年12月
版本：1.0.0