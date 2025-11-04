-- 기존 데이터 모두 삭제하고 새로 시작
DELETE FROM factory_layouts_2025_10_27_00_54;
DELETE FROM connections_2025_10_27_00_54;
DELETE FROM material_instances_2025_10_27_00_54;
DELETE FROM process_instances_2025_10_27_00_54;
DELETE FROM material_masters_2025_10_27_00_54;
DELETE FROM process_masters_2025_10_27_00_54;
DELETE FROM factories_2025_10_27_00_54;

-- 확실한 데모 공장 생성
INSERT INTO factories_2025_10_27_00_54 (id, name, description) VALUES 
('11111111-1111-1111-1111-111111111111', '스마트 자동차 부품 공장', '전기차 배터리 및 모터 부품을 생산하는 스마트 팩토리'),
('22222222-2222-2222-2222-222222222222', '정밀 기계 가공 공장', '항공우주 부품 정밀 가공 전문 공장');

-- 작업장 생성 (process_masters 테이블 사용)
INSERT INTO process_masters_2025_10_27_00_54 (id, factory_id, name, description, color) VALUES 
('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', '배터리 조립 작업장', '리튬이온 배터리 셀 조립 및 테스트', '#FF6B6B'),
('44444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', '모터 제조 작업장', '전기 모터 권선 및 조립', '#4ECDC4'),
('55555555-5555-5555-5555-555555555555', '11111111-1111-1111-1111-111111111111', '품질 검사 작업장', '완제품 품질 검사 및 포장', '#45B7D1');

-- 생산라인 생성 (material_masters 테이블을 임시로 사용)
INSERT INTO material_masters_2025_10_27_00_54 (id, factory_id, name, type, description, color) VALUES 
('66666666-6666-6666-6666-666666666666', '33333333-3333-3333-3333-333333333333', '셀 조립 라인', 'semi_finished', '배터리 셀 자동 조립 라인', '#FF6B6B'),
('77777777-7777-7777-7777-777777777777', '33333333-3333-3333-3333-333333333333', '테스트 라인', 'semi_finished', '배터리 성능 테스트 라인', '#FF8E8E'),
('88888888-8888-8888-8888-888888888888', '44444444-4444-4444-4444-444444444444', '모터 권선 라인', 'semi_finished', '자동 권선 및 조립 라인', '#4ECDC4'),
('99999999-9999-9999-9999-999999999999', '44444444-4444-4444-4444-444444444444', '모터 조립 라인', 'semi_finished', '모터 최종 조립 라인', '#26C6DA');

-- 자재 마스터 데이터 (공장별)
INSERT INTO material_masters_2025_10_27_00_54 (id, factory_id, name, type, description, color) VALUES 
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '리튬이온 셀', 'raw_material', '18650 리튬이온 배터리 셀', '#FF4757'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', '구리 와이어', 'raw_material', '모터 권선용 구리선', '#FFA726'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', '자석', 'raw_material', '네오디뮴 영구자석', '#42A5F5'),
('dddddddd-dddd-dddd-dddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', '배터리 팩', 'semi_finished', '조립된 배터리 팩', '#66BB6A'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '11111111-1111-1111-1111-111111111111', '전기 모터', 'semi_finished', '완성된 전기 모터', '#26C6DA'),
('ffffffff-ffff-ffff-ffff-ffffffffffff', '11111111-1111-1111-1111-111111111111', '전기차 파워트레인', 'finished_product', '완성된 파워트레인 시스템', '#AB47BC');

-- 공정 마스터 데이터 (connections 테이블을 임시로 사용)
INSERT INTO connections_2025_10_27_00_54 (id, factory_id, source_id, target_id, source_type, target_type, quantity, properties) VALUES 
('p1111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', 'process-cell-inspect', 'target-1', 'process', 'process', 15, 
 '{"name": "셀 검사", "description": "배터리 셀 외관 및 전압 검사", "color": "#FF6B6B", "estimated_duration_minutes": 15}'),
('p2222222-2222-2222-2222-222222222222', '66666666-6666-6666-6666-666666666666', 'process-cell-assembly', 'target-2', 'process', 'process', 45, 
 '{"name": "셀 조립", "description": "배터리 셀을 팩으로 조립", "color": "#FF6B6B", "estimated_duration_minutes": 45}'),
('p3333333-3333-3333-3333-333333333333', '66666666-6666-6666-6666-666666666666', 'process-bms-install', 'target-3', 'process', 'process', 30, 
 '{"name": "BMS 설치", "description": "배터리 관리 시스템 설치", "color": "#FF6B6B", "estimated_duration_minutes": 30}'),
('p4444444-4444-4444-4444-444444444444', '88888888-8888-8888-8888-888888888888', 'process-winding', 'target-4', 'process', 'process', 60, 
 '{"name": "권선 작업", "description": "구리선을 스테이터에 권선", "color": "#4ECDC4", "estimated_duration_minutes": 60}'),
('p5555555-5555-5555-5555-555555555555', '88888888-8888-8888-8888-888888888888', 'process-magnet', 'target-5', 'process', 'process', 25, 
 '{"name": "자석 삽입", "description": "로터에 영구자석 삽입", "color": "#4ECDC4", "estimated_duration_minutes": 25}'),
('p6666666-6666-6666-6666-666666666666', '99999999-9999-9999-9999-999999999999', 'process-motor-assembly', 'target-6', 'process', 'process', 40, 
 '{"name": "모터 조립", "description": "스테이터와 로터 조립", "color": "#4ECDC4", "estimated_duration_minutes": 40}');

-- 센서 데이터 (process_instances 테이블을 임시로 사용)
INSERT INTO process_instances_2025_10_27_00_54 (id, factory_id, process_master_id, instance_name, position_x, position_y, properties) VALUES 
('s1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'sensor-th01', '온도센서-TH01', 0, 0, 
 '{"type": "temperature", "description": "배터리 온도 모니터링", "model": "TH-2000", "manufacturer": "Honeywell", "specifications": "-40~150°C, ±0.5°C"}'),
('s2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'sensor-pr01', '압력센서-PR01', 0, 0, 
 '{"type": "pressure", "description": "유압 시스템 압력 측정", "model": "PR-500", "manufacturer": "Endress+Hauser", "specifications": "0-500bar, ±0.1%"}'),
('s3333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'sensor-fl01', '유량센서-FL01', 0, 0, 
 '{"type": "flow", "description": "냉각수 유량 측정", "model": "FL-300", "manufacturer": "Krohne", "specifications": "0-300L/min, ±0.5%"}'),
('s4444444-4444-4444-4444-444444444444', '11111111-1111-1111-1111-111111111111', 'sensor-vb01', '진동센서-VB01', 0, 0, 
 '{"type": "vibration", "description": "모터 진동 모니터링", "model": "VB-100", "manufacturer": "SKF", "specifications": "0-1000Hz, ±2%"}');

-- PLC 데이터 (material_instances 테이블을 임시로 사용)
INSERT INTO material_instances_2025_10_27_00_54 (id, factory_id, material_master_id, instance_name, position_x, position_y, properties) VALUES 
('c1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'plc-main', '메인 컨트롤러', 0, 0, 
 '{"type": "controller", "description": "생산라인 메인 제어", "model": "S7-1500", "manufacturer": "Siemens", "io_points": 32, "specifications": "CPU 1515-2 PN"}'),
('c2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'plc-input', '입력 모듈', 0, 0, 
 '{"type": "input", "description": "센서 신호 입력", "model": "SM 1231", "manufacturer": "Siemens", "io_points": 16, "specifications": "16채널 아날로그 입력"}'),
('c3333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'plc-output', '출력 모듈', 0, 0, 
 '{"type": "output", "description": "액추에이터 제어", "model": "SM 1232", "manufacturer": "Siemens", "io_points": 8, "specifications": "8채널 아날로그 출력"}');

-- 데모 레이아웃 데이터
INSERT INTO factory_layouts_2025_10_27_00_54 (id, factory_id, layout_data, version) VALUES 
('l1111111-1111-1111-1111-111111111111', '66666666-6666-6666-6666-666666666666', '{
    "processNodes": [
        {
            "id": "demo_process_1",
            "processId": "p1111111-1111-1111-1111-111111111111",
            "processName": "셀 검사",
            "processColor": "#FF6B6B",
            "position": {"x": 100, "y": 100},
            "estimatedDuration": 15,
            "inputs": [],
            "outputs": []
        },
        {
            "id": "demo_process_2",
            "processId": "p2222222-2222-2222-2222-222222222222",
            "processName": "셀 조립",
            "processColor": "#FF6B6B",
            "position": {"x": 300, "y": 100},
            "estimatedDuration": 45,
            "inputs": [],
            "outputs": []
        },
        {
            "id": "demo_process_3",
            "processId": "p3333333-3333-3333-3333-333333333333",
            "processName": "BMS 설치",
            "processColor": "#FF6B6B",
            "position": {"x": 500, "y": 100},
            "estimatedDuration": 30,
            "inputs": [],
            "outputs": []
        }
    ],
    "processConnections": [
        {
            "id": "conn_1",
            "sourceProcessId": "demo_process_1",
            "targetProcessId": "demo_process_2",
            "materialId": "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
            "materialName": "검사된 셀",
            "quantity": 4
        },
        {
            "id": "conn_2",
            "sourceProcessId": "demo_process_2",
            "targetProcessId": "demo_process_3",
            "materialId": "dddddddd-dddd-dddd-dddd-dddddddddddd",
            "materialName": "조립된 팩",
            "quantity": 1
        }
    ]
}', 1);