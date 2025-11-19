-- 20条民警数据批量插入脚本
USE dwgl;

-- 临时禁用外键检查，确保插入操作顺利进行
SET FOREIGN_KEY_CHECKS = 0;

-- 使用临时表生成20条数据，避免CTE兼容性问题
CREATE TEMPORARY TABLE IF NOT EXISTS temp_ids (id INT);
DELETE FROM temp_ids;

-- 插入20个ID值
INSERT INTO temp_ids VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),
                          (11),(12),(13),(14),(15),(16),(17),(18),(19),(20);

-- 批量插入20条数据，使用INSERT IGNORE避免重复
INSERT IGNORE INTO police_officers (
    police_no, 
    name, 
    gender, 
    birthday, 
    id_card, 
    department, 
    position, 
    police_rank, 
    entry_date, 
    political_status, 
    education, 
    status, 
    create_time, 
    update_time
) 
SELECT
    CONCAT('J', LPAD(id + 100000, 6, '0')) AS police_no, -- 生成唯一警号J100001到J100020
    -- 简化姓名生成，避免子查询中的LIMIT问题
    CASE 
        WHEN id % 10 = 1 THEN '张三' WHEN id % 10 = 2 THEN '李四' WHEN id % 10 = 3 THEN '王五'
        WHEN id % 10 = 4 THEN '刘六' WHEN id % 10 = 5 THEN '陈七' WHEN id % 10 = 6 THEN '杨八'
        WHEN id % 10 = 7 THEN '赵九' WHEN id % 10 = 8 THEN '黄十' WHEN id % 10 = 9 THEN '周红'
        ELSE '吴兰'
    END AS name,
    CASE WHEN id % 2 = 0 THEN '男' ELSE '女' END AS gender,
    DATE_ADD('1980-01-01', INTERVAL (id * 100 + 50) DAY) AS birthday,
    CONCAT('110101', DATE_FORMAT(DATE_ADD('1980-01-01', INTERVAL (id * 100 + 50) DAY), '%Y%m%d'), LPAD(id * 100, 4, '0')) AS id_card,
    1 AS department, -- 使用默认部门ID 1
    CASE 
        WHEN id <= 2 THEN '所长' WHEN id <= 5 THEN '副所长'
        WHEN id <= 10 THEN '中队长' ELSE '科员'
    END AS position,
    CASE
        WHEN id <= 1 THEN '一级警督' WHEN id <= 3 THEN '二级警督'
        WHEN id <= 6 THEN '三级警督' WHEN id <= 10 THEN '一级警司'
        WHEN id <= 15 THEN '二级警司' ELSE '三级警司'
    END AS police_rank,
    DATE_ADD('2005-01-01', INTERVAL (id * 60) DAY) AS entry_date,
    CASE 
        WHEN id <= 14 THEN '党员'
        WHEN id <= 17 THEN '预备党员'
        WHEN id <= 19 THEN '团员'
        ELSE '群众'
    END AS political_status,
    CASE
        WHEN id <= 14 THEN '本科'
        WHEN id <= 17 THEN '大专'
        WHEN id <= 19 THEN '硕士'
        ELSE '高中'
    END AS education,
    'active' AS status,
    NOW() AS create_time,
    NOW() AS update_time
FROM temp_ids;

-- 删除临时表
DROP TEMPORARY TABLE IF EXISTS temp_ids;

-- 恢复外键检查
SET FOREIGN_KEY_CHECKS = 1;

-- 输出插入结果统计
SELECT ROW_COUNT() AS affected_rows, '批量插入完成' AS result;

-- 查询刚插入的20条数据
SELECT 
    police_no, 
    name, 
    gender, 
    department, 
    position, 
    police_rank
FROM police_officers 
WHERE police_no BETWEEN 'J100001' AND 'J100020'
ORDER BY police_no;