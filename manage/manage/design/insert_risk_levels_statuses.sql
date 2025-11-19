-- 插入风险预警级别初始数据
INSERT INTO risk_levels (code, name, description, color, sort_order) VALUES
('low', '低风险', '影响较小的风险事件', 'green', 4),
('normal', '普通风险', '需要关注的一般风险事件', 'default', 3),
('high', '高风险', '较为严重需要立即处理的风险事件', 'orange', 2),
('urgent', '紧急', '非常严重的风险事件，需要紧急处理', 'red', 1);

-- 插入风险预警状态初始数据
INSERT INTO risk_statuses (code, name, description, color, sort_order) VALUES
('W1', '待分配', '预警已创建，等待分配处理人', 'red', 1),
('W2', '待签收', '预警已分配，等待处理人签收', 'orange', 2),
('W3', '处置中', '处理人已签收并正在处理预警', 'default', 3),
('W4', '待审核', '预警处置完成，等待审核', 'blue', 4),
('W5', '已完成', '预警已审核通过并完成', 'green', 5),
('W6', '待重新处置', '预警审核未通过，需要重新处置', 'purple', 6);

-- 验证插入结果
SELECT '风险级别数据' AS table_name, COUNT(*) AS record_count FROM risk_levels;
SELECT '风险状态数据' AS table_name, COUNT(*) AS record_count FROM risk_statuses;