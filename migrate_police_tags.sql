-- 警察标签数据迁移脚本
-- 基于奖励和投诉数据为警察分配标签

USE dwgl;

-- 步骤1：为有奖励的警察分配表彰奖励类型标签
INSERT INTO police_tags (police_id, tag_id, create_by, remark)
SELECT 
    r.police_id,
    t.id as tag_id,
    1 as create_by,  -- 默认系统管理员
    CONCAT('基于奖励记录：', CAST(r.reward_type AS CHAR), ' (', CAST(r.award_date AS CHAR), ')') as remark
FROM rewards r
JOIN tags t ON CAST(t.name AS CHAR) = CAST(r.reward_type AS CHAR) AND t.tag_type = '表彰奖励类型'
WHERE NOT EXISTS (
    SELECT 1 FROM police_tags pt 
    WHERE pt.police_id = r.police_id AND pt.tag_id = t.id
);

-- 步骤2：为有投诉的警察分配投诉类标签
INSERT INTO police_tags (police_id, tag_id, create_by, remark)
SELECT 
    c.accused_police_id as police_id,
    t.id as tag_id,
    1 as create_by,  -- 默认系统管理员
    CONCAT('基于投诉记录：', CAST(c.complaint_type AS CHAR)) as remark
FROM complaints c
JOIN tags t ON CAST(t.name AS CHAR) = CAST(c.complaint_type AS CHAR) AND t.tag_type = '投诉类'
WHERE NOT EXISTS (
    SELECT 1 FROM police_tags pt 
    WHERE pt.police_id = c.accused_police_id AND pt.tag_id = t.id
);

-- 验证迁移结果
SELECT '迁移完成统计' as summary;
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
    COUNT(*) as value
FROM police_tags pt
JOIN tags t ON pt.tag_id = t.id
WHERE t.tag_type = '表彰奖励类型';

SELECT 
    '投诉类标签数' as metric,
    COUNT(*) as value
FROM police_tags pt
JOIN tags t ON pt.tag_id = t.id
WHERE t.tag_type = '投诉类';

-- 查看详细的标签分布
SELECT 
    t.name as tag_name,
    t.tag_type,
    COUNT(pt.id) as usage_count,
    GROUP_CONCAT(DISTINCT po.name ORDER BY po.name) as police_officers
FROM police_tags pt
JOIN tags t ON pt.tag_id = t.id
JOIN police_officers po ON pt.police_id = po.id
GROUP BY t.id, t.name, t.tag_type
ORDER BY t.tag_type, usage_count DESC;