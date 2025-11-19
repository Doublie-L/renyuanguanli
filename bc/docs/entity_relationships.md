# 实体关系文档

## 表结构概览

### 1. users表
- **主键**: id (bigint, auto_increment)
- **字段**: username, password, police_id, role, status, created_at, updated_at, login_attempts, locked_until

### 2. police_officers表
- **主键**: id (bigint, auto_increment)
- **字段**: police_no, name, gender, birthday, id_card, department_id, position, police_rank, entry_date, political_status, education, contact_phone, email, address, status, create_time, update_time, remark

### 3. departments表
- **主键**: department_id (varchar(8))
- **字段**: department_name, parent_id, level, level_path, sort_order
- **说明**: 包含部门基本信息和层级关系信息

## 实体关系

### 1. users 与 police_officers
- **关系类型**: 一对一 (One-to-One)
- **关联字段**: users.police_id -> police_officers.id
- **说明**: 一个用户账户对应一个警察信息记录

### 2. police_officers 与 departments
- **关系类型**: 多对一 (Many-to-One)
- **关联字段**: police_officers.department_id -> departments.department_id
- **说明**: 多个警察可以属于同一个部门

### 3. departments 自关联
- **关系类型**: 一对多 (One-to-Many)
- **关联字段**: departments.parent_id -> departments.department_id
- **说明**: 一个父部门可以有多个子部门，形成层级结构，通过parent_id字段实现自关联

## 基数说明

- users:police_officers = 1:1 (一个用户最多对应一个警察)
- police_officers:departments = N:1 (多个警察属于一个部门)
- departments:departments = 1:N (一个父部门有多个子部门)

## 查询部门层级路径的关键关系

要构建部门的完整层级路径，需要通过departments表的自关联关系，从当前部门开始，沿着parent_id向上追溯到根部门。