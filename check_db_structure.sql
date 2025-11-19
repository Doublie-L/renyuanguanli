-- 查询数据库中的所有表
SHOW TABLES;

-- 查询民警信息表的结构（假设可能的表名）
SHOW COLUMNS FROM police_officers;
SHOW COLUMNS FROM officers;
SHOW COLUMNS FROM users WHERE department_id IS NOT NULL;

-- 查询投诉表的结构（假设可能的表名）
SHOW COLUMNS FROM complaints;
SHOW COLUMNS FROM reports;
SHOW COLUMNS FROM punishments;

-- 查询奖励表的结构（假设可能的表名）
SHOW COLUMNS FROM rewards;
SHOW COLUMNS FROM awards;
SHOW COLUMNS FROM commendations;