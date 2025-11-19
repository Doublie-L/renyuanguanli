# 队伍管理系统接口移植文档

本文档提供队伍管理系统后端接口的详细关系、数据模型、查询逻辑和权限控制信息，用于指导将现有Node.js接口移植到Java平台。

## 1. 系统架构概述

### 1.1 整体架构

当前系统采用Node.js + Express + MySQL的技术栈，主要组件包括：

- **Express应用**：处理HTTP请求和响应
- **JWT认证**：用户身份验证机制
- **权限中间件**：基于角色和部门的权限控制
- **MySQL数据库**：存储系统数据
- **模块化API**：按功能划分的接口集合

### 1.2 目录结构

```
/backend
  ├── api.js              # 主API文件（旧版）
  ├── apis/               # 模块化API目录
  │   ├── attachments/    # 附件管理相关API
  │   ├── auth/           # 认证相关API
  │   ├── risk/           # 风险预警相关API
  │   ├── users/          # 用户管理相关API
  │   ├── tags/           # 标签管理相关API
  │   ├── police-tags/    # 民警标签相关API
  │   ├── tag-categories/ # 标签分类相关API
  │   ├── system/         # 系统相关API
  │   └── common.js       # 公共工具函数
  ├── middleware/         # 中间件目录
  │   ├── auth.js         # 认证中间件
  │   └── permission.js   # 权限控制中间件
  ├── routes/             # 路由配置
  └── backend.js          # 应用入口
```

## 2. 数据模型与表关系

### 2.1 核心数据表

#### 2.1.1 用户表 (users)

**字段**：
- `id`: 用户ID，主键
- `username`: 用户名
- `password`: 密码（加密存储）
- `role`: 角色 (SA: 系统管理员, IA: 风险处理者)
- `status`: 状态 (1: 启用, 0: 禁用)
- `police_id`: 关联民警ID
- `department_id`: 部门ID
- `last_login_time`: 最后登录时间
- `created_at`: 创建时间
- `updated_at`: 更新时间

#### 2.1.2 民警表 (police/police_officers)

**字段**：
- `id`: 民警ID，主键
- `name`/`police_name`: 民警姓名
- `police_no`: 警号
- `department`: 部门
- `status`: 状态

#### 2.1.3 风险预警表 (risk_warnings)

**字段**：
- `id`: 预警ID，主键
- `warning_no`: 预警编号
- `title`: 预警标题
- `description`: 预警描述
- `creator_id`: 创建者ID
- `police_id`: 关联民警ID
- `police_name`: 民警姓名
- `police_department`: 民警部门
- `risk_type`: 风险类型
- `risk_level`: 风险级别
- `source`: 预警来源
- `status`: 预警状态
- `assignee_id`: 分配给谁
- `create_time`: 创建时间
- `expected_completion_time`: 预计完成时间
- `updated_at`: 更新时间
- `processed_by`: 处理者

#### 2.1.4 风险状态历史表 (risk_status_history)

**字段**：
- `id`: 历史记录ID，主键
- `warningId`/`warning_id`: 预警ID
- `status`: 状态
- `changedBy`/`changed_by`: 操作者ID
- `comment`: 备注
- `created_at`: 创建时间

#### 2.1.5 附件表 (risk_attachments)

**字段**：
- `id`: 附件ID，主键
- `warningId`/`warning_id`: 预警ID
- `file_name`: 文件名
- `file_path`: 文件路径
- `file_size`: 文件大小
- `file_type`: 文件类型
- `description`: 文件描述
- `uploaded_by`: 上传者ID
- `upload_time`: 上传时间

#### 2.1.6 标签表 (tags)

**字段**：
- `id`: 标签ID，主键
- `name`: 标签名称
- `color`: 标签颜色
- `description`: 标签描述
- `categoryId`: 分类ID
- `sortOrder`: 排序
- `createTime`: 创建时间
- `updateTime`: 更新时间

#### 2.1.7 标签分类表 (tag_categories)

**字段**：
- `id`: 分类ID，主键
- `name`: 分类名称
- `description`: 分类描述
- `sortOrder`: 排序
- `createTime`: 创建时间
- `updateTime`: 更新时间

#### 2.1.8 民警标签关联表 (police_tags)

**字段**：
- `id`/`relationId`: 关联ID，主键
- `police_id`: 民警ID
- `tag_id`: 标签ID
- `createBy`: 创建者ID
- `createTime`: 创建时间
- `remark`: 备注

### 2.2 表关系图

```
+-------------+       +---------------+
|   users     |       |  police_officers |
+-------------+       +---------------+
| id          |<-----| police_id     |
| username    |       | name          |
| password    |       | police_no     |
| role        |       | department    |
| status      |       | status        |
| police_id   |----->| id            |
| department_id|      +---------------+
+-------------+            ^
      ^                    |
      |                    |
      |                    |
+-------------+            |
| risk_warnings|           |
+-------------+            |
| id          |            |
| warning_no  |            |
| title       |            |
| creator_id  |----------+ |
| police_id   |----------/ |
| status      |             |
| assignee_id |----------+  |
+-------------+          |  |
      ^                  |  |
      |                  |  |
      |                  |  |
+------------------+     |  |
| risk_status_history |   |  |
+------------------+     |  |
| id               |     |  |
| warning_id       |-----+  |
| status           |        |
| changed_by       |--------+
+------------------+        |
      ^                     |
      |                     |
      |                     |
+------------------+        |
| risk_attachments |        |
+------------------+        |
| id               |        |
| warning_id       |--------+
| file_name        |
| uploaded_by      |--------+
+------------------+        |
                             |
+-------------+              |
|   tags      |              |
+-------------+              |
| id          |              |
| name        |              |
| categoryId  |<-------------+
+-------------+         +---------------+
      ^                 |  tag_categories |
      |                 +---------------+
      |                 | id             |
      |                 | name           |
+----------------+      | description    |
| police_tags    |      +---------------+
+----------------+              
| id             |              
| police_id      |-------------
| tag_id         |------------+
+----------------+           |
                             |
+-------------+              |
| departments |              |
+-------------+              |
| id          |--------------+
| name        |
+-------------+
```

## 3. 接口分类与关系

### 3.1 模块依赖关系

```
认证模块 (auth)
   |
   v
用户管理模块 (users) <-- 权限控制模块
   |
   v
风险预警模块 (risk) <-- 附件管理模块 (attachments)
   |
   v
标签管理模块 (tags) --> 标签分类模块 (tag-categories)
   |
   v
民警标签模块 (police-tags)
```

### 3.2 接口调用流程示例

#### 风险预警处理流程

1. 用户登录 (`/auth/login`) 获取JWT令牌
2. 创建风险预警 (`/risk-warnings`)
3. 上传预警附件 (`/risk-warnings/{warningId}/attachments`)
4. 更新预警状态 (`/risk-warnings/{id}/status`)
5. 查询预警状态历史 (`/risk-warnings/{warningId}/status-history`)

#### 标签管理流程

1. 创建标签分类 (`/tag-categories`)
2. 创建标签 (`/tags`)
3. 为民警添加标签 (`/police-tags`)
4. 查询民警标签 (`/police-tags/{policeId}`)
5. 移除民警标签 (`/police-tags/{policeId}/{tagId}`)

## 4. 权限控制系统

### 4.1 角色定义

系统中有两种主要角色：

- **SA (System Administrator)**: 系统管理员，具有最高权限，可以执行所有操作
- **IA (Investigation Analyst)**: 风险处理者，只能处理分配给自己的风险预警

### 4.2 权限检查机制

系统使用Express中间件实现权限控制，主要中间件包括：

#### 4.2.1 `checkAdminRole`
- **功能**：检查用户是否为管理员角色
- **实现逻辑**：验证用户角色是否为 'admin' 或 'SA'
- **应用场景**：用户管理、系统配置等需要管理员权限的接口

#### 4.2.2 `checkDepartmentPermission`
- **功能**：检查用户是否有权限访问指定部门的资源
- **实现逻辑**：管理员可访问所有部门，普通用户只能访问自己部门的资源
- **应用场景**：部门相关数据的查询和操作

#### 4.2.3 `checkRiskPermission`
- **功能**：根据用户角色和部门检查风险预警操作权限
- **实现逻辑**：
  - 管理员拥有所有权限
  - GET操作通常对所有认证用户开放
  - 写操作（POST/PUT/DELETE）需要特定权限
  - IA用户只能操作分配给自己的风险预警
- **应用场景**：风险预警的创建、更新、删除等操作

### 4.3 认证流程

1. 用户提供用户名和密码
2. 系统验证凭据并生成JWT令牌
3. 用户在后续请求中在`Authorization`头中携带令牌
4. 系统验证令牌有效性并提取用户信息
5. 基于用户信息进行权限检查

### 4.4 代码示例：JWT验证和角色检查

```javascript
// JWT令牌验证中间件
const verifyToken = (req, res, next) => {
  // 从请求头获取并验证令牌
  // 将用户信息存储在请求对象中
  // 继续处理请求或返回错误
};

// 角色验证中间件
const verifyRole = (allowedRoles) => {
  return (req, res, next) => {
    // 检查用户角色是否在允许的角色列表中
    // 继续处理请求或返回权限不足错误
  };
};
```

## 5. 核心业务逻辑与查询

### 5.1 风险预警管理

#### 5.1.1 风险预警状态流转

系统实现了完整的风险预警状态流转机制，主要状态包括：

- `W1`: 创建风险预警
- `W2`: 分配给调查分析员
- `W3`: 调查分析员签收
- `W4`: 提交处置结果
- `W5`: 审核通过，预警完成
- `W6`: 审核不通过，退回重新处置

状态流转路径：
```
W1 -> W2 -> W3 -> W4 -> W5
                |
                v
               W6
```

#### 5.1.2 权限控制查询逻辑

查询风险预警时的权限控制：

```javascript
// 根据用户角色构建不同的查询
if (userRole === 'SA') {
  // SA可以查看所有预警
  query = `
    SELECT rw.*, ... 
    FROM risk_warnings rw
    ...
    WHERE rw.id = ?
  `;
  params = [id];
} else if (userRole === 'IA') {
  // IA只能查看分配给自己的预警
  query = `
    SELECT rw.*, ... 
    FROM risk_warnings rw
    ...
    WHERE rw.id = ? AND rw.assignee_id = ?
  `;
  params = [id, userId];
}
```

#### 5.1.3 动态条件查询

风险预警列表支持多条件筛选：

- 关键词搜索（标题、描述、预警编号）
- 状态筛选
- 风险级别筛选
- 部门筛选
- 时间范围筛选

### 5.2 用户管理

#### 5.2.1 用户创建与关联

用户可以关联到民警信息，实现系统用户与民警实体的对应关系。

#### 5.2.2 密码安全处理

系统使用bcrypt对用户密码进行哈希存储和验证，保障密码安全。

### 5.3 附件管理

#### 5.3.1 文件上传与存储

- 支持多种文件类型（jpg, jpeg, png, pdf, doc, docx, xls, xlsx, txt）
- 文件大小限制（10MB）
- 文件重命名和路径管理
- 文件元数据记录

#### 5.3.2 文件访问控制

- 下载权限控制
- 预览功能（仅支持图片类型）

### 5.4 标签系统

#### 5.4.1 标签层次结构

系统实现了标签分类 -> 标签 -> 民警标签三层结构，支持灵活的标签管理。

#### 5.4.2 多表关联查询

查询民警标签时涉及三个表的关联查询：
- police_tags（关联表）
- tags（标签表）
- tag_categories（标签分类表）

## 6. 事务处理与数据一致性

系统在创建风险预警等关键操作中使用数据库事务，确保数据一致性：

```javascript
// 使用事务包装创建预警和状态历史记录
connection.beginTransaction((transErr) => {
  // 插入风险预警记录
  connection.execute(insertWarningQuery, warningValues, (insertErr, insertResult) => {
    // 成功后插入状态历史记录
    // 提交事务或回滚
  });
});
```

## 7. Java平台移植建议

### 7.1 技术栈推荐

- **框架**：Spring Boot + Spring MVC
- **数据库访问**：MyBatis或Spring Data JPA
- **安全认证**：Spring Security + JWT
- **依赖管理**：Maven或Gradle

### 7.2 架构调整建议

1. **分层架构**：
   - Controller层：处理HTTP请求
   - Service层：实现业务逻辑
   - DAO/Repository层：数据访问
   - Model/Entity层：数据模型
   - Common/Utils层：公共工具

2. **认证与授权**：
   - 使用Spring Security实现JWT认证
   - 基于注解的权限控制（如`@PreAuthorize`）

3. **数据库操作**：
   - 使用连接池管理数据库连接
   - 使用事务注解（如`@Transactional`）保证数据一致性

4. **异常处理**：
   - 全局异常处理机制
   - 统一响应格式

### 7.3 重点注意事项

1. **数据类型映射**：注意JavaScript和Java之间的数据类型差异
2. **密码加密**：使用Spring Security的密码加密机制，确保与现有系统兼容
3. **文件上传**：使用Spring的MultipartFile处理文件上传
4. **时间处理**：注意时区和日期格式的一致性
5. **SQL注入防护**：使用参数化查询避免SQL注入

## 8. 接口迁移清单

| 模块 | 接口数量 | 迁移优先级 | 特殊注意事项 |
|------|---------|----------|------------|
| 认证 | 1 | 高 | JWT实现需兼容现有token格式 |
| 用户管理 | 7 | 高 | 密码加密方式需保持一致 |
| 风险预警 | 11 | 高 | 状态流转和权限控制复杂 |
| 附件管理 | 5 | 中 | 文件存储和访问路径需保持一致 |
| 标签管理 | 8 | 中 | 多表关联查询逻辑 |
| 民警标签 | 3 | 中 | 标签关联关系维护 |
| 系统接口 | 1 | 低 | 简单健康检查接口 |

## 9. 数据迁移建议

1. **数据库结构迁移**：
   - 保持表结构和字段名称一致
   - 确保索引和外键约束正确设置

2. **数据同步策略**：
   - 停机迁移：适用于数据量较小的情况
   - 双写同步：适用于需要保持服务连续的情况

3. **用户密码处理**：
   - 确保Java平台能够正确验证现有的bcrypt密码

## 10. 测试策略

1. **单元测试**：测试各个组件的功能
2. **集成测试**：测试接口与数据库交互
3. **兼容性测试**：确保与前端系统兼容
4. **性能测试**：对比新旧系统的性能差异

---

文档生成日期：2023年12月
版本：1.0.0