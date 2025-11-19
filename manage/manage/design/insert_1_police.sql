
-- 插入1条民警测试数据SQL脚本 (MySQL 版本)

-- 临时禁用外键检查以加快插入速度
SET FOREIGN_KEY_CHECKS = 0;

-- 设置变量检查部门表是否有数据
SET @has_departments = (SELECT COUNT(*) > 0 FROM departments);

-- 只在部门表有数据的情况下插入1条民警数据
INSERT INTO police_officers (police_no, name, gender, birthday, id_card, department, position, police_rank, entry_date, political_status, education, contact_phone, email, address, status)
SELECT 
    -- 生成6位数字警号（使用更基础的方式）
    RIGHT(CONCAT('000000', FLOOR(RAND() * 1000000)), 6) AS police_no,
    
    -- 固定姓名便于测试
    '测试民警' AS name,
    
    -- 固定性别
    '男' AS gender,
    
    -- 固定出生日期
    DATE_SUB(CURDATE(), INTERVAL 30 YEAR) AS birthday,
    
    -- 身份证号码
    CONCAT(
        '110101',
        '1990',
        '0101',
        '001',
        'X'
    ) AS id_card,
    
    -- 部门ID（选择第一个部门）
    (SELECT department_id FROM departments ORDER BY department_id LIMIT 1) AS department,
    
    -- 固定职务
    '民警' AS position,
    
    -- 固定警衔
    '一级警司' AS police_rank,
    
    -- 固定入职日期
    DATE_SUB(CURDATE(), INTERVAL 5 YEAR) AS entry_date,
    
    -- 固定政治面貌
    '党员' AS political_status,
    
    -- 固定学历
    '本科' AS education,
    
    -- 联系电话
    '13800138000' AS contact_phone,
    
    -- 邮箱
    'test_police@example.com' AS email,
    
    -- 住址
    '市区长安路100号' AS address,
    
    -- 状态
    'active' AS status
FROM DUAL
WHERE @has_departments = 1;

-- 恢复外键检查
SET FOREIGN_KEY_CHECKS = 1;

-- 查询插入结果
SELECT '数据插入完成' AS message, COUNT(*) AS inserted_count FROM police_officers WHERE name = '测试民警';

-- 显示刚插入的数据
SELECT * FROM police_officers WHERE name = '测试民警';