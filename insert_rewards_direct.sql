-- 直接从police_officers表选择数据插入奖励记录
-- 本脚本随机生成100条奖励记录并关联到民警

INSERT INTO rewards (police_id, police_no, id_card, reward_type, reward_details, award_date)
SELECT 
    po.id AS police_id,
    po.police_no,
    po.id_card,
    '奖励' AS reward_type,
    '工作表现优异' AS reward_details,
    DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 365) DAY) AS award_date
FROM 
    police_officers po
ORDER BY 
    RAND()
LIMIT 100;

-- 验证插入结果
SELECT '插入数量', COUNT(*) FROM rewards;