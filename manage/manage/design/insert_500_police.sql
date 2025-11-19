-- 生成500条民警模拟数据SQL脚本 (MySQL 8.0版本)

-- 临时禁用外键检查以加快插入速度
SET FOREIGN_KEY_CHECKS = 0;

-- 必须清理现有数据以避免警号重复
TRUNCATE TABLE police_officers;

-- 检查部门表是否有数据
SELECT COUNT(*) AS department_count FROM departments;

-- 设置变量检查部门表是否有数据
SET @has_departments = (SELECT COUNT(*) > 0 FROM departments);

-- 创建临时表用于生成唯一警号
CREATE TEMPORARY TABLE IF NOT EXISTS temp_police_ids (
    id INT PRIMARY KEY AUTO_INCREMENT
);

-- 清空临时表
TRUNCATE TABLE temp_police_ids;

-- 填充临时表生成序列
INSERT INTO temp_police_ids
SELECT NULL FROM (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) t1,
                (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) t2,
                (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) t3,
                (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5) t4,
                (SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4) t5
LIMIT 500;

-- 只在部门表有数据的情况下插入民警数据
INSERT INTO police_officers (police_no, name, gender, birthday, id_card, department, position, police_rank, entry_date, political_status, education, contact_phone, email, address, status)
SELECT 
    -- 生成8位数字警号
    CONCAT(LPAD(FLOOR(RAND() * 100), 2, '0'), LPAD(tpi.id, 6, '0')) AS police_no,
    
    -- 生成随机姓名
    CONCAT(
        SUBSTRING_INDEX(SUBSTRING_INDEX('王,李,张,刘,陈,杨,赵,黄,周,吴', ',', FLOOR(RAND() * 10) + 1), ',', -1),
        SUBSTRING_INDEX(SUBSTRING_INDEX('伟,芳,娜,秀英,敏,静,强,磊,军,洋', ',', FLOOR(RAND() * 10) + 1), ',', -1)
    ) AS name,
    
    -- 性别
    CASE WHEN RAND() < 0.7 THEN '男' ELSE '女' END AS gender,
    
    -- 出生日期
    DATE_SUB(CURDATE(), INTERVAL FLOOR(RAND() * 38 + 22) YEAR) AS birthday,
    
    -- 身份证号码
    CONCAT(
        LPAD(FLOOR(RAND() * 1000000), 6, '0'),
        LPAD(FLOOR(RAND() * 100), 2, '0'),
        LPAD(FLOOR(RAND() * 12) + 1, 2, '0'),
        LPAD(FLOOR(RAND() * 28) + 1, 2, '0'),
        LPAD(FLOOR(RAND() * 1000), 3, '0'),
        SUBSTRING('0123456789X', FLOOR(RAND() * 11) + 1, 1)
    ) AS id_card,
    
    -- 部门ID
    (SELECT department_id FROM departments ORDER BY RAND() LIMIT 1) AS department,
    
    -- 职务
    SUBSTRING_INDEX(SUBSTRING_INDEX('民警,副中队长,中队长,副大队长,大队长,副支队长', ',', FLOOR(RAND() * 6) + 1), ',', -1) AS position,
    
    -- 警衔
    SUBSTRING_INDEX(SUBSTRING_INDEX('二级警员,一级警员,三级警司,二级警司,一级警司,三级警督', ',', FLOOR(RAND() * 6) + 1), ',', -1) AS police_rank,
    
    -- 入职日期
    DATE_SUB(CURDATE(), INTERVAL FLOOR(RAND() * 29 + 1) YEAR) AS entry_date,
    
    -- 政治面貌
    SUBSTRING_INDEX(SUBSTRING_INDEX('党员,团员,群众', ',', FLOOR(RAND() * 3) + 1), ',', -1) AS political_status,
    
    -- 学历
    SUBSTRING_INDEX(SUBSTRING_INDEX('本科,专科,硕士,博士', ',', FLOOR(RAND() * 4) + 1), ',', -1) AS education,
    
    -- 联系电话
    CONCAT('1', LPAD(FLOOR(RAND() * 1000000000), 9, '0')) AS contact_phone,
    
    -- 邮箱
    CONCAT('police_', tpi.id, '@example.com') AS email,
    
    -- 住址
    CONCAT(
        '市', 
        SUBSTRING_INDEX(SUBSTRING_INDEX('东,西,南,北,中', ',', FLOOR(RAND() * 5) + 1), ',', -1), 
        '区', 
        SUBSTRING_INDEX(SUBSTRING_INDEX('长安,幸福,和平,建设,光明', ',', FLOOR(RAND() * 5) + 1), ',', -1), 
        '路', 
        FLOOR(RAND() * 1000) + 1
    ) AS address,
    
    -- 状态
    CASE 
        WHEN RAND() < 0.97 THEN 'active'
        WHEN RAND() < 0.98 THEN 'leave'
        WHEN RAND() < 0.99 THEN 'retired'
        ELSE 'transferred'
    END AS status
FROM temp_police_ids tpi
WHERE @has_departments = 1;

-- 恢复外键检查
SET FOREIGN_KEY_CHECKS = 1;

-- 查询插入结果统计
SELECT '数据插入完成' AS message, COUNT(*) AS inserted_count FROM police_officers;

-- 查询部门分布情况
SELECT 
    d.department_name,
    COUNT(p.department) AS officer_count
FROM police_officers p
JOIN departments d ON p.department = d.department_id
GROUP BY p.department, d.department_name
ORDER BY officer_count DESC;

-- 显示前10条插入的数据
SELECT police_no, name, gender, department, position, police_rank, status
FROM police_officers
ORDER BY police_no
LIMIT 10;