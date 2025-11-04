-- 기존 데이터 정리
DELETE FROM factory_layouts_2025_10_27_00_54;
DELETE FROM connections_2025_10_27_00_54;
DELETE FROM material_instances_2025_10_27_00_54;
DELETE FROM process_instances_2025_10_27_00_54;
DELETE FROM material_masters_2025_10_27_00_54;
DELETE FROM process_masters_2025_10_27_00_54;
DELETE FROM factories_2025_10_27_00_54;

-- 1. 데모 공장 생성
INSERT INTO factories_2025_10_27_00_54 (name, description) VALUES 
('스마트 자동차 부품 공장', '전기차 배터리 및 모터 부품을 생산하는 스마트 팩토리');

-- 2. 자재 마스터 데이터 추가
INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, '리튬이온 셀', 'raw_material', '18650 리튬이온 배터리 셀', '#FF4757'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, '구리 와이어', 'raw_material', '모터 권선용 구리선', '#FFA726'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, '자석', 'raw_material', '네오디뮴 영구자석', '#42A5F5'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, '배터리 팩', 'semi_finished', '조립된 배터리 팩', '#66BB6A'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, '전기 모터', 'semi_finished', '완성된 전기 모터', '#26C6DA'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, '전기차 파워트레인', 'finished_product', '완성된 파워트레인 시스템', '#AB47BC'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

-- 3. 작업장 생성 (process_masters 테이블 사용)
INSERT INTO process_masters_2025_10_27_00_54 (factory_id, name, description, color) 
SELECT f.id, '배터리 조립 작업장', '리튬이온 배터리 셀 조립 및 테스트', '#FF6B6B'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO process_masters_2025_10_27_00_54 (factory_id, name, description, color) 
SELECT f.id, '모터 제조 작업장', '전기 모터 권선 및 조립', '#4ECDC4'
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

-- 4. 센서 데이터 추가 (process_instances 테이블 사용, UUID 생성)
INSERT INTO process_instances_2025_10_27_00_54 (factory_id, process_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, gen_random_uuid(), '온도센서-TH01', 0, 0, 
       '{"type": "temperature", "description": "배터리 온도 모니터링", "model": "TH-2000", "manufacturer": "Honeywell", "specifications": "-40~150°C, ±0.5°C"}'::jsonb
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO process_instances_2025_10_27_00_54 (factory_id, process_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, gen_random_uuid(), '압력센서-PR01', 0, 0, 
       '{"type": "pressure", "description": "유압 시스템 압력 측정", "model": "PR-500", "manufacturer": "Endress+Hauser", "specifications": "0-500bar, ±0.1%"}'::jsonb
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO process_instances_2025_10_27_00_54 (factory_id, process_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, gen_random_uuid(), '유량센서-FL01', 0, 0, 
       '{"type": "flow", "description": "냉각수 유량 측정", "model": "FL-300", "manufacturer": "Krohne", "specifications": "0-300L/min, ±0.5%"}'::jsonb
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

-- 5. PLC 데이터 추가 (material_instances 테이블 사용, UUID 생성)
INSERT INTO material_instances_2025_10_27_00_54 (factory_id, material_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, gen_random_uuid(), '메인 컨트롤러', 0, 0, 
       '{"type": "controller", "description": "생산라인 메인 제어", "model": "S7-1500", "manufacturer": "Siemens", "io_points": 32, "specifications": "CPU 1515-2 PN"}'::jsonb
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_instances_2025_10_27_00_54 (factory_id, material_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, gen_random_uuid(), '입력 모듈', 0, 0, 
       '{"type": "input", "description": "센서 신호 입력", "model": "SM 1231", "manufacturer": "Siemens", "io_points": 16, "specifications": "16채널 아날로그 입력"}'::jsonb
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_instances_2025_10_27_00_54 (factory_id, material_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, gen_random_uuid(), '출력 모듈', 0, 0, 
       '{"type": "output", "description": "액추에이터 제어", "model": "SM 1232", "manufacturer": "Siemens", "io_points": 8, "specifications": "8채널 아날로그 출력"}'::jsonb
FROM factories_2025_10_27_00_54 f 
WHERE f.name = '스마트 자동차 부품 공장';