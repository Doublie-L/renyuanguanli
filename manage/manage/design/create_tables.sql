-- 民警队伍管理风险预警系统数据库建表脚本
-- 修复语法错误并按依赖顺序创建表

-- 创建数据库（如果不存在），设置UTF-8字符集
CREATE DATABASE IF NOT EXISTS dwgl CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dwgl;

-- 设置会话字符集
SET NAMES utf8mb4;
SET CHARACTER_SET_CLIENT = utf8mb4;
SET CHARACTER_SET_CONNECTION = utf8mb4;
SET CHARACTER_SET_DATABASE = utf8mb4;
SET CHARACTER_SET_RESULTS = utf8mb4;
SET CHARACTER_SET_SERVER = utf8mb4;

-- 删除现有表（如果存在）- 按依赖关系逆序删除
DROP VIEW IF EXISTS v_risk_warning_detail;
DROP TABLE IF EXISTS risk_comments;
DROP TABLE IF EXISTS risk_attachments;
DROP TABLE IF EXISTS risk_reviews;
DROP TABLE IF EXISTS risk_dispositions;
DROP TABLE IF EXISTS risk_status_history;
DROP TABLE IF EXISTS police_tags;
DROP TABLE IF EXISTS tags;
DROP TABLE IF EXISTS tag_categories;
DROP TABLE IF EXISTS risk_warnings;
DROP TABLE IF EXISTS risk_statuses;
DROP TABLE IF EXISTS risk_levels;
DROP TABLE IF EXISTS department_hierarchy;
DROP TABLE IF EXISTS departments;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS police_officers;

-- 2. 民警信息表 (police_officers)
CREATE TABLE police_officers (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '民警ID',
  police_no VARCHAR(50) UNIQUE NOT NULL COMMENT '警号',
  name VARCHAR(100) NOT NULL COMMENT '姓名',
  gender VARCHAR(10) NOT NULL COMMENT '性别：男、女',
  birthday DATE COMMENT '出生日期',
  id_card VARCHAR(18) UNIQUE COMMENT '身份证号码',
  department VARCHAR(100) NOT NULL COMMENT '所属部门（关联departments表的department_id）',
  
  -- 外键约束（可选，视实际需求启用）
  -- FOREIGN KEY (department) REFERENCES departments(department_id),
  position VARCHAR(100) COMMENT '职务',
  police_rank VARCHAR(50) COMMENT '警衔',
  entry_date DATE COMMENT '入职日期',
  political_status VARCHAR(50) COMMENT '政治面貌：党员、团员、群众',
  education VARCHAR(50) COMMENT '学历',
  contact_phone VARCHAR(20) COMMENT '联系电话',
  email VARCHAR(100) COMMENT '邮箱',
  address VARCHAR(255) COMMENT '住址',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '状态：active(在职)、leave(请假)、retired(退休)、transferred(调走)',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  remark TEXT COMMENT '备注',
  
  -- 索引优化
  INDEX idx_police_no (police_no),
  INDEX idx_name (name),
  INDEX idx_department (department),
  INDEX idx_status (status)
);

-- 1. 系统用户表 (users)
-- 存储系统用户信息，包括管理员(SA)和处理人(IA)角色
-- 注：此表仅包含系统操作人员，与民警信息表(police_officers)关联
CREATE TABLE users (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '用户ID',
  username VARCHAR(50) UNIQUE NOT NULL COMMENT '用户名',
  password VARCHAR(255) NOT NULL COMMENT '密码（加密存储）',
  police_id BIGINT COMMENT '关联民警ID，非空表示该用户是民警',
  role VARCHAR(20) NOT NULL COMMENT '角色：SA（系统管理员/风险分配者）、IA（风险处理者）',
  status VARCHAR(20) DEFAULT 'active' COMMENT '状态：active（活跃）、inactive（停用）、locked（锁定）',
  login_attempts INT DEFAULT 0 COMMENT '登录失败次数',
  locked_until DATETIME COMMENT '锁定截止时间',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  INDEX idx_role (role),
  INDEX idx_username (username),
  INDEX idx_police_id (police_id),
  INDEX idx_status (status),
  CONSTRAINT fk_users_police FOREIGN KEY (police_id) REFERENCES police_officers(id)
);

-- 3. 标签分类表 (tag_categories)
CREATE TABLE tag_categories (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '分类ID',
  name VARCHAR(100) NOT NULL COMMENT '分类名称',
  description VARCHAR(255) COMMENT '分类描述',
  sort_order INT DEFAULT 0 COMMENT '排序序号',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
-- 索引优化
  INDEX idx_name (name),
  INDEX idx_sort_order (sort_order)
);

-- 4. 标签表 (tags)
CREATE TABLE tags (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '标签ID',
  name VARCHAR(100) NOT NULL COMMENT '标签名称',
  color VARCHAR(50) NOT NULL COMMENT '标签颜色（如#1890ff）',
  description TEXT COMMENT '标签描述',
  category_id BIGINT NOT NULL COMMENT '所属分类ID',
  sort_order INT DEFAULT 0 COMMENT '排序序号',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  
  UNIQUE INDEX idx_name (name),
  INDEX idx_category (category_id),
  INDEX idx_sort_order (sort_order),
  
  -- 外键约束
  FOREIGN KEY (category_id) REFERENCES tag_categories(id)
);

-- 5. 风险预警级别表 (risk_levels)
CREATE TABLE risk_levels (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '级别ID',
  code VARCHAR(20) UNIQUE NOT NULL COMMENT '级别编码：low、normal、high、urgent',
  name VARCHAR(100) NOT NULL COMMENT '级别名称：低风险、普通风险、高风险、紧急',
  description VARCHAR(255) COMMENT '级别描述',
  color VARCHAR(50) NOT NULL COMMENT '级别颜色：green、default、orange、red',
  sort_order INT DEFAULT 0 COMMENT '排序序号',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  
  UNIQUE INDEX idx_code (code),
  INDEX idx_sort_order (sort_order)
);

-- 6. 风险预警状态表 (risk_statuses)
CREATE TABLE risk_statuses (
  id INT PRIMARY KEY AUTO_INCREMENT COMMENT '状态ID',
  code VARCHAR(20) UNIQUE NOT NULL COMMENT '状态编码：W1、W2、W3、W4、W5、W6',
  name VARCHAR(100) NOT NULL COMMENT '状态名称：待分配、待签收、处置中、待审核、已完成、待重新处置',
  description VARCHAR(255) COMMENT '状态描述',
  color VARCHAR(50) NOT NULL COMMENT '状态颜色：red、orange、default、blue、green、purple',
  sort_order INT DEFAULT 0 COMMENT '排序序号',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  
  UNIQUE INDEX idx_code (code),
  INDEX idx_sort_order (sort_order)
);

-- 6. 民警部门表 (departments)
-- 存储民警部门信息，部门ID采用8位数字编码
CREATE TABLE departments (
  department_id VARCHAR(8) PRIMARY KEY COMMENT '部门ID（8位数字编码：市级2位+警种/部门2位+支队/大队2位+中队/科室2位）',
  department_name VARCHAR(100) NOT NULL COMMENT '部门名称',
  
  -- 索引优化
  INDEX idx_department_name (department_name)
);

-- 7. 部门树状表 (department_hierarchy)
-- 存储部门的层级结构关系，支持树状展示
CREATE TABLE department_hierarchy (
  department_id VARCHAR(8) PRIMARY KEY COMMENT '部门ID（与departments表关联）',
  department_name VARCHAR(100) NOT NULL COMMENT '部门名称',
  parent_id VARCHAR(8) DEFAULT NULL COMMENT '父部门ID，顶级部门为NULL',
  
  -- 索引优化
  INDEX idx_department_name (department_name),
  INDEX idx_parent_id (parent_id),
  
  -- 自引用外键约束
  FOREIGN KEY (parent_id) REFERENCES department_hierarchy(department_id) ON DELETE CASCADE,
  
  -- 关联departments表
  FOREIGN KEY (department_id) REFERENCES departments(department_id) ON DELETE CASCADE
);

-- 5. 风险预警表 (risk_warnings)
CREATE TABLE risk_warnings (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '预警ID',
  warning_no VARCHAR(50) UNIQUE NOT NULL COMMENT '预警编号',
  title VARCHAR(200) NOT NULL COMMENT '预警标题',
  description TEXT COMMENT '预警描述',
  creator_id BIGINT NOT NULL COMMENT '创建者ID（SA）',
  assignee_id BIGINT COMMENT '处理人ID（IA）',
  police_id BIGINT NOT NULL COMMENT '涉事民警ID',
  police_name VARCHAR(100) NOT NULL COMMENT '涉事民警姓名',
  police_department VARCHAR(100) NOT NULL COMMENT '涉事民警部门',
  risk_type VARCHAR(50) NOT NULL COMMENT '风险类型',
  risk_level VARCHAR(20) NOT NULL COMMENT '风险等级编码',
  source VARCHAR(100) COMMENT '预警来源',
  status VARCHAR(20) NOT NULL DEFAULT 'W1' COMMENT '预警状态编码',
  
  -- 外键约束
  FOREIGN KEY (risk_level) REFERENCES risk_levels(code),
  FOREIGN KEY (status) REFERENCES risk_statuses(code),
  
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  assign_time DATETIME COMMENT '分配时间',
  accept_time DATETIME COMMENT '签收时间',
  resolve_time DATETIME COMMENT '解决时间',
  complete_time DATETIME COMMENT '完成时间',
  expected_completion_time DATETIME COMMENT '预计完成时间',
  INDEX idx_status (status),
  INDEX idx_creator (creator_id),
  INDEX idx_assignee (assignee_id),
  INDEX idx_warning_no (warning_no),
  INDEX idx_police_id (police_id),
  INDEX idx_police_name (police_name),
  INDEX idx_risk_type (risk_type),
  INDEX idx_risk_level (risk_level),
  FOREIGN KEY (creator_id) REFERENCES users(id),
  FOREIGN KEY (assignee_id) REFERENCES users(id),
  FOREIGN KEY (police_id) REFERENCES police_officers(id)
);

-- 6. 民警标签关联表 (police_tags)
CREATE TABLE police_tags (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '关联ID',
  police_id BIGINT NOT NULL COMMENT '民警ID',
  tag_id BIGINT NOT NULL COMMENT '标签ID',
  create_by BIGINT NOT NULL COMMENT '创建人ID（系统用户）',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  remark TEXT COMMENT '添加标签的原因或备注',
  
  UNIQUE INDEX idx_police_tag (police_id, tag_id),
  INDEX idx_police (police_id),
  INDEX idx_tag (tag_id),
  INDEX idx_create_by (create_by),
  
  FOREIGN KEY (police_id) REFERENCES police_officers(id),
  FOREIGN KEY (tag_id) REFERENCES tags(id),
  FOREIGN KEY (create_by) REFERENCES users(id)
);

-- 7. 预警状态历史表 (risk_status_history)
CREATE TABLE risk_status_history (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '历史记录ID',
  warning_id BIGINT NOT NULL COMMENT '预警ID',
  old_status VARCHAR(20) COMMENT '变更前状态',
  new_status VARCHAR(20) NOT NULL COMMENT '变更后状态',
  operator_id BIGINT NOT NULL COMMENT '操作人ID',
  operate_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
  remark TEXT COMMENT '操作备注',
  INDEX idx_warning (warning_id),
  INDEX idx_operator (operator_id),
  INDEX idx_time (operate_time),
  FOREIGN KEY (warning_id) REFERENCES risk_warnings(id),
  FOREIGN KEY (operator_id) REFERENCES users(id)
);

-- 8. 风险处置表 (risk_dispositions)
CREATE TABLE risk_dispositions (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '处置记录ID',
  warning_id BIGINT NOT NULL COMMENT '预警ID',
  assignee_id BIGINT NOT NULL COMMENT '处置人ID（IA）',
  disposition_content TEXT NOT NULL COMMENT '处置内容',
  submit_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '提交时间',
  attachments JSON COMMENT '附件信息',
  INDEX idx_warning (warning_id),
  INDEX idx_assignee (assignee_id),
  FOREIGN KEY (warning_id) REFERENCES risk_warnings(id),
  FOREIGN KEY (assignee_id) REFERENCES users(id)
);

-- 9. 风险审核表 (risk_reviews)
CREATE TABLE risk_reviews (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '审核记录ID',
  warning_id BIGINT NOT NULL COMMENT '预警ID',
  reviewer_id BIGINT NOT NULL COMMENT '审核人ID（SA）',
  review_result VARCHAR(20) NOT NULL COMMENT '审核结果：approved(通过)、rejected(不通过)',
  review_content TEXT COMMENT '审核内容/意见',
  review_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '审核时间',
  INDEX idx_warning (warning_id),
  INDEX idx_reviewer (reviewer_id),
  INDEX idx_result (review_result),
  FOREIGN KEY (warning_id) REFERENCES risk_warnings(id),
  FOREIGN KEY (reviewer_id) REFERENCES users(id)
);

-- 10. 风险附件表 (risk_attachments)
CREATE TABLE risk_attachments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '附件ID',
  warning_id BIGINT NOT NULL COMMENT '预警ID',
  file_name VARCHAR(255) NOT NULL COMMENT '文件名',
  file_path VARCHAR(255) NOT NULL COMMENT '文件路径',
  file_size BIGINT COMMENT '文件大小（字节）',
  file_type VARCHAR(50) COMMENT '文件类型',
  uploader_id BIGINT NOT NULL COMMENT '上传人ID',
  upload_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  INDEX idx_warning (warning_id),
  INDEX idx_uploader (uploader_id),
  FOREIGN KEY (warning_id) REFERENCES risk_warnings(id),
  FOREIGN KEY (uploader_id) REFERENCES users(id)
);

-- 11. 风险评论表 (risk_comments)
CREATE TABLE risk_comments (
  id BIGINT PRIMARY KEY AUTO_INCREMENT COMMENT '评论ID',
  warning_id BIGINT NOT NULL COMMENT '预警ID',
  user_id BIGINT NOT NULL COMMENT '评论人ID',
  content TEXT NOT NULL COMMENT '评论内容',
  create_time DATETIME DEFAULT CURRENT_TIMESTAMP COMMENT '评论时间',
  INDEX idx_warning (warning_id),
  INDEX idx_user (user_id),
  INDEX idx_time (create_time),
  FOREIGN KEY (warning_id) REFERENCES risk_warnings(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- 视图：风险预警详情视图
CREATE VIEW v_risk_warning_detail AS
SELECT 
  rw.id,
  rw.warning_no,
  rw.title,
  rw.description,
  rw.status,
  rw.risk_type,
  rw.risk_level,
  rw.source,
  rw.police_id,
  rw.police_name,
  rw.police_department,
  rw.create_time,
  rw.assign_time,
  rw.accept_time,
  rw.resolve_time,
  rw.complete_time,
  rw.expected_completion_time,
  cp.name AS creator_name,
  ap.name AS assignee_name,
  d.disposition_content,
  d.submit_time AS disposition_time,
  r.review_result,
  r.review_content,
  r.review_time
FROM risk_warnings rw
LEFT JOIN users c ON rw.creator_id = c.id
LEFT JOIN police_officers cp ON c.police_id = cp.id
LEFT JOIN users a ON rw.assignee_id = a.id
LEFT JOIN police_officers ap ON a.police_id = ap.id
LEFT JOIN risk_dispositions d ON rw.id = d.warning_id
LEFT JOIN risk_reviews r ON rw.id = r.warning_id;

-- 插入测试数据
-- 先插入民警数据
INSERT INTO police_officers (police_no, name, gender, department, contact_phone, email, status)
VALUES ('001001', '张三', '男', '管理部门', '13800138000', 'zhangsan@example.com', 'active'),
       ('001002', '李四', '男', '处理部门', '13900139000', 'lisi@example.com', 'active');

-- 再插入用户数据，关联到民警
INSERT INTO users (username, password, police_id, role, status)
VALUES 
       ('handler', '123456', 2, 'IA', 'active');

INSERT INTO tag_categories (name, description, sort_order)
VALUES ('政治面貌类', '政治相关标签', 1),
       ('荣誉表彰类', '荣誉和表彰相关标签', 2),
       ('专业能力类', '专业技能相关标签', 3),
       ('特殊经历类', '特殊经历相关标签', 4);

INSERT INTO tags (name, color, description, category_id, sort_order)
VALUES ('党员', '#e6f7ff', '中共党员', 1, 1),
       ('优秀民警', '#f6ffed', '年度优秀民警', 2, 1),
       ('刑侦专家', '#fff7e6', '刑侦领域专家', 3, 1),
       ('退伍军人', '#f0f0f0', '退役军人背景', 4, 1);

SELECT '数据库表创建成功！' AS message;