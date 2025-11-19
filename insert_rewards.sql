-- 奖励数据插入脚本（使用UTF8字符集，生成多样化数据）
START TRANSACTION;

-- 设置字符集以确保中文字符正确处理
SET NAMES utf8mb4;

-- 清空奖励表，避免数据重复
DELETE FROM rewards;

-- 从民警表中随机选择100条有身份证号的记录插入奖励数据，生成多样化的奖励内容
INSERT INTO rewards (police_id, police_no, id_card, reward_details, reward_type, award_date)
SELECT 
    po.id,
    po.police_no,
    po.id_card,
    CASE
        WHEN RAND() < 0.2 THEN CONCAT('民警在打击犯罪工作中表现突出，给予表彰奖励。')
        WHEN RAND() < 0.4 THEN CONCAT('民警在服务群众工作中成绩显著，特颁发奖励。')
        WHEN RAND() < 0.6 THEN CONCAT('民警在维护治安工作中表现优秀，给予奖励。')
        WHEN RAND() < 0.8 THEN CONCAT('民警在应急处置工作中英勇表现，特予表彰。')
        ELSE CONCAT('民警在专项行动中贡献突出，给予奖励。')
    END AS reward_details,
    CASE
        WHEN RAND() < 0.2 THEN '个人三等功'
        WHEN RAND() < 0.4 THEN '个人嘉奖'
        WHEN RAND() < 0.6 THEN '优秀公务员'
        WHEN RAND() < 0.8 THEN '先进工作者'
        ELSE '其他奖励'
    END AS reward_type,
    DATE_SUB(NOW(), INTERVAL FLOOR(RAND() * 365) DAY)
FROM 
    police_officers po
WHERE 
    po.id_card IS NOT NULL
ORDER BY 
    RAND()
LIMIT 100;

-- 验证插入结果，检查不同奖励类型的分布
SELECT '奖励数据已插入' AS 状态, COUNT(*) AS 总数量 FROM rewards;
SELECT reward_type, COUNT(*) AS 数量 FROM rewards GROUP BY reward_type;

COMMIT;