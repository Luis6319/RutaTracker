
ALTER TABLE stop_logs ADD COLUMN empty_boxes_left_bread INTEGER DEFAULT 0;
ALTER TABLE stop_logs ADD COLUMN empty_boxes_left_meat INTEGER DEFAULT 0;
ALTER TABLE stop_logs ADD COLUMN empty_boxes_left_tortilla INTEGER DEFAULT 0;
ALTER TABLE stop_logs ADD COLUMN empty_boxes_collected_bread INTEGER DEFAULT 0;
ALTER TABLE stop_logs ADD COLUMN empty_boxes_collected_meat INTEGER DEFAULT 0;
ALTER TABLE stop_logs ADD COLUMN empty_boxes_collected_tortilla INTEGER DEFAULT 0;
