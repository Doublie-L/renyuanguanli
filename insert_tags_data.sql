-- 数据处理脚本：基于rewards和complaints表提取标签数据
-- 将表彰奖励类型标签插入tags表
USE dwgl;

-- 插入表彰奖励类型标签（来自rewards表）
INSERT INTO tags (name, color, description, category_id, tag_type, sort_order) VALUES
('个人嘉奖', '#1890ff', '个人嘉奖表彰', 2, '表彰奖励类型', 1),
('优秀公务员', '#52c41a', '优秀公务员表彰', 2, '表彰奖励类型', 2),
('个人三等功', '#fa8c16', '个人三等功表彰', 2, '表彰奖励类型', 3),
('先进工作者', '#722ed1', '先进工作者表彰', 2, '表彰奖励类型', 4),
('其他奖励', '#8c8c8c', '其他类型奖励', 2, '表彰奖励类型', 5);

-- 插入投诉类型标签（来自complaints表）
INSERT INTO tags (name, color, description, category_id, tag_type, sort_order) VALUES
('执法不公', '#ff4d4f', '执法不公投诉', 4, '投诉类', 6),
('工作效率', '#faad14', '工作效率投诉', 4, '投诉类', 7),
('服务态度', '#f5222d', '服务态度投诉', 4, '投诉类', 8),
('沟通不畅', '#d46b08', '沟通不畅投诉', 4, '投诉类', 9),
('其他问题', '#595959', '其他问题投诉', 4, '投诉类', 10);

-- 验证插入结果
SELECT tag_type, COUNT(*) as count, GROUP_CONCAT(name) as tags FROM tags GROUP BY tag_type ORDER BY tag_type;