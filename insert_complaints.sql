-- 投诉数据插入脚本（使用UTF8字符集，生成多样化数据）
START TRANSACTION;

-- 设置字符集以确保中文字符正确处理
SET NAMES utf8mb4;

-- 清空投诉表，避免数据重复
DELETE FROM complaints;

-- 从民警表中随机选择100条有身份证号的记录插入投诉数据，生成多样化的投诉内容
INSERT INTO complaints (accused_police_id, accused_police_no, accused_department_id, complaint_type, complaint_content, complaint_status)
SELECT 
    po.id,
    po.police_no,
    po.department_id,
    CASE
        WHEN RAND() < 0.2 THEN '服务态度'
        WHEN RAND() < 0.4 THEN '执法不公'
        WHEN RAND() < 0.6 THEN '工作效率'
        WHEN RAND() < 0.8 THEN '沟通不畅'
        ELSE '其他问题'
    END AS complaint_type,
    CASE
        WHEN RAND() < 0.2 THEN '投诉内容：服务态度冷淡，缺乏耐心'
        WHEN RAND() < 0.4 THEN '投诉内容：执法过程中存在不公行为'
        WHEN RAND() < 0.6 THEN '投诉内容：处理案件效率低下，拖延时间'
        WHEN RAND() < 0.8 THEN '投诉内容：沟通不及时，信息反馈不完整'
        ELSE '投诉内容：其他问题需要进一步核实'
    END AS complaint_content,
    '待处理'
FROM 
    police_officers po
WHERE 
    po.id_card IS NOT NULL
ORDER BY 
    RAND()
LIMIT 100;

-- 验证插入结果，检查不同投诉类型的分布
SELECT '投诉数据已插入' AS 状态, COUNT(*) AS 总数量 FROM complaints;
SELECT complaint_type, COUNT(*) AS 数量 FROM complaints GROUP BY complaint_type;

COMMIT;