-- 警察标签数据迁移脚本（最终版，解决字符编码问题）
USE dwgl;

-- 设置字符集
SET NAMES utf8mb4;
SET character_set_connection = utf8mb4;
SET character_set_results = utf8mb4;

-- 步骤1：为有奖励的警察分配表彰奖励类型标签
INSERT INTO police_tags (police_id, tag_id, create_by, remark)
SELECT DISTINCT
    r.police_id,
    t.id as tag_id,
    59 as create_by,  -- 使用有效的用户ID
    '基于奖励记录自动分配' as remark
FROM rewards r
JOIN tags t ON t.name COLLATE utf8mb4_unicode_ci = r.reward_type COLLATE utf8mb4_unicode_ci 
WHERE t.tag_type = '表彰奖励类型'
  AND NOT EXISTS (
    SELECT 1 FROM police_tags pt 
    WHERE pt.police_id = r.police_id AND pt.tag_id = t.id
);

-- 步骤2：为有投诉的警察分配投诉类标签  
INSERT INTO police_tags (police_id, tag_id, create_by, remark)
SELECT DISTINCT
    c.accused_police_id as police_id,
    t.id as tag_id,
    59 as create_by,  -- 使用有效的用户ID
    '基于投诉记录自动分配' as remark
FROM complaints c
JOIN tags t ON t.name COLLATE utf8mb4_unicode_ci = c.complaint_type COLLATE utf8mb4_unicode_ci
WHERE t.tag_type = '投诉类'
  AND NOT EXISTS (
    SELECT 1 FROM police_tags pt 
    WHERE pt.police_id = c.accused_police_id AND pt.tag_id = t.id
);

-- 验证迁移结果
SELECT '=== 迁移完成统计 ===' as summary;

SELECT 
    '总标签关联数' as metric,
    COUNT(*) as value
FROM police_tags;

SELECT 
    '有标签的警察数' as metric,
    COUNT(DISTINCT police_id) as value
FROM police_tags;

SELECT 
    '表彰奖励标签数' as metric,
    COUNT(pt.id) as value
FROM police_tags pt
JOIN tags t ON pt.tag_id = t.id
WHERE t.tag_type = '表彰奖励类型';

SELECT 
    '投诉类标签数' as metric,
    COUNT(pt.id) as value
FROM police_tags pt
JOIN tags t ON pt.tag_id = t.id
WHERE t.tag_type = '投诉类';

-- 查看详细的标签分布
SELECT 
    t.name as tag_name,
    t.tag_type,
    COUNT(pt.id) as usage_count
FROM police_tags pt
JOIN tags t ON pt.tag_id = t.id
GROUP BY t.id, t.name, t.tag_type
ORDER BY t.tag_type, usage_count DESC;