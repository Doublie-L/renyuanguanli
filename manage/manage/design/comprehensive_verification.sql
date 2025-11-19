-- 全面的数据库验证脚本
-- 用途：验证数据库结构、数据完整性和业务规则

USE dwgl;

-- ====================================================
-- 1. 数据库连接和表存在性检查
-- ====================================================
SELECT '=== 数据库连接检查 ===' AS '检查项目';
SELECT DATABASE() AS '当前数据库';

-- 验证所有必要的表是否存在
SELECT '=== 表存在性检查 ===' AS '检查项目';
SELECT 'departments' AS '表名', 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'dwgl' AND table_name = 'departments') THEN '存在' ELSE '不存在' END AS '状态'
UNION ALL
SELECT 'police_officers' AS '表名', 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'dwgl' AND table_name = 'police_officers') THEN '存在' ELSE '不存在' END AS '状态'
UNION ALL
SELECT 'risk_dispositions' AS '表名', 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'dwgl' AND table_name = 'risk_dispositions') THEN '存在' ELSE '不存在' END AS '状态'
UNION ALL
SELECT 'risk_reviews' AS '表名', 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'dwgl' AND table_name = 'risk_reviews') THEN '存在' ELSE '不存在' END AS '状态'
UNION ALL
SELECT 'risk_attachments' AS '表名', 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'dwgl' AND table_name = 'risk_attachments') THEN '存在' ELSE '不存在' END AS '状态'
UNION ALL
SELECT 'risk_comments' AS '表名', 
       CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'dwgl' AND table_name = 'risk_comments') THEN '存在' ELSE '不存在' END AS '状态';

-- ====================================================
-- 2. 表结构验证
-- ====================================================
SELECT '=== 表结构验证 ===' AS '检查项目';

-- departments表结构验证
SELECT 'departments表结构' AS '表名', COUNT(*) AS '列数'
FROM information_schema.columns
WHERE table_schema = 'dwgl' AND table_name = 'departments';

-- police_officers表结构验证
SELECT 'police_officers表结构' AS '表名', COUNT(*) AS '列数'
FROM information_schema.columns
WHERE table_schema = 'dwgl' AND table_name = 'police_officers';

-- ====================================================
-- 3. 数据量统计
-- ====================================================
SELECT '=== 数据量统计 ===' AS '检查项目';

-- departments表数据量
SELECT 'departments' AS '表名', COUNT(*) AS '记录数'
FROM departments;

-- police_officers表数据量
SELECT 'police_officers' AS '表名', COUNT(*) AS '记录数'
FROM police_officers;

-- ====================================================
-- 4. 部门数据完整性检查
-- ====================================================
SELECT '=== 部门数据完整性检查 ===' AS '检查项目';

-- 检查部门层级结构
SELECT 
    '部门层级深度检查' AS '检查项目',
    COUNT(*) AS '总层级记录数'
FROM departments;

-- 检查一级部门数量
SELECT COUNT(*) AS '一级部门数量'
FROM departments
WHERE parent_id IS NULL;

-- ====================================================
-- 5. 民警数据完整性检查
-- ====================================================
SELECT '=== 民警数据完整性检查 ===' AS '检查项目';

-- 检查是否有民警关联到不存在的部门
SELECT COUNT(*) AS '无效部门关联数'
FROM police_officers po
LEFT JOIN departments d ON po.department = d.department_id
WHERE d.department_id IS NULL;

-- 按性别统计民警数量
SELECT 
    gender AS '性别',
    COUNT(*) AS '数量'
FROM police_officers
GROUP BY gender;

-- 按状态统计民警数量
SELECT 
    status AS '状态',
    COUNT(*) AS '数量'
FROM police_officers
GROUP BY status;

-- 检查警号唯一性
SELECT '=== 警号唯一性检查 ===' AS '检查项目';
SELECT 
    police_no AS '重复警号',
    COUNT(*) AS '重复次数'
FROM police_officers
GROUP BY police_no
HAVING COUNT(*) > 1;

-- 检查身份证号唯一性
SELECT '=== 身份证号唯一性检查 ===' AS '检查项目';
SELECT 
    id_card AS '重复身份证号',
    COUNT(*) AS '重复次数'
FROM police_officers
GROUP BY id_card
HAVING COUNT(*) > 1;

-- ====================================================
-- 6. 数据质量检查
-- ====================================================
SELECT '=== 数据质量检查 ===' AS '检查项目';

-- 检查空值
SELECT 'police_officers表空值检查' AS '表名', 'name' AS '字段', COUNT(*) AS '空值数量'
FROM police_officers
WHERE name IS NULL OR name = ''
UNION ALL
SELECT 'police_officers表空值检查', 'police_no', COUNT(*)
FROM police_officers
WHERE police_no IS NULL OR police_no = ''
UNION ALL
SELECT 'police_officers表空值检查', 'id_card', COUNT(*)
FROM police_officers
WHERE id_card IS NULL OR id_card = '';

-- ====================================================
-- 7. 综合查询示例
-- ====================================================
SELECT '=== 综合查询示例 ===' AS '检查项目';

-- 查询每个部门的民警数量
SELECT 
    d.department_name AS '部门名称',
    COUNT(po.id) AS '民警数量'
FROM departments d
LEFT JOIN police_officers po ON d.department_id = po.department
GROUP BY d.department_id, d.department_name
ORDER BY d.department_name;

-- 查询各层级部门数量
SELECT 
    CASE 
        WHEN d.parent_id IS NULL THEN '一级部门'
        WHEN d2.parent_id IS NULL THEN '二级部门'
        ELSE '三级部门'
    END AS '部门层级',
    COUNT(*) AS '数量'
FROM departments d
LEFT JOIN departments d2 ON d.parent_id = d2.department_id
GROUP BY 
    CASE 
        WHEN d.parent_id IS NULL THEN '一级部门'
        WHEN d2.parent_id IS NULL THEN '二级部门'
        ELSE '三级部门'
    END;

-- ====================================================
-- 8. 验证结果摘要
-- ====================================================
SELECT '=== 验证完成 ===' AS '验证结果';
SELECT NOW() AS '验证时间';