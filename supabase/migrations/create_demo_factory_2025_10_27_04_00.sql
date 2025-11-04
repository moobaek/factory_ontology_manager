-- 기존 데이터 확인 및 데모 데이터 추가

-- 먼저 기존 공장이 있는지 확인하고, 없으면 데모 공장 생성
DO $$
DECLARE
    demo_factory_id uuid;
    workshop1_id uuid;
    workshop2_id uuid;
    workshop3_id uuid;
    line1_id uuid;
    line2_id uuid;
    line3_id uuid;
BEGIN
    -- 데모 공장 생성 (이미 있으면 기존 것 사용)
    INSERT INTO factories_2025_10_27_00_54 (name, description) 
    VALUES ('스마트 자동차 부품 공장', '전기차 배터리 및 모터 부품을 생산하는 스마트 팩토리')
    ON CONFLICT (name) DO NOTHING;
    
    SELECT id INTO demo_factory_id FROM factories_2025_10_27_00_54 WHERE name = '스마트 자동차 부품 공장' LIMIT 1;
    
    -- 작업장 생성 (process_masters 테이블 사용)
    INSERT INTO process_masters_2025_10_27_00_54 (factory_id, name, description, color) 
    VALUES 
        (demo_factory_id, '배터리 조립 작업장', '리튬이온 배터리 셀 조립 및 테스트', '#FF6B6B'),
        (demo_factory_id, '모터 제조 작업장', '전기 모터 권선 및 조립', '#4ECDC4'),
        (demo_factory_id, '품질 검사 작업장', '완제품 품질 검사 및 포장', '#45B7D1')
    ON CONFLICT DO NOTHING;
    
    SELECT id INTO workshop1_id FROM process_masters_2025_10_27_00_54 WHERE factory_id = demo_factory_id AND name = '배터리 조립 작업장' LIMIT 1;
    SELECT id INTO workshop2_id FROM process_masters_2025_10_27_00_54 WHERE factory_id = demo_factory_id AND name = '모터 제조 작업장' LIMIT 1;
    SELECT id INTO workshop3_id FROM process_masters_2025_10_27_00_54 WHERE factory_id = demo_factory_id AND name = '품질 검사 작업장' LIMIT 1;
    
    -- 생산라인 생성 (material_masters 테이블을 임시로 사용)
    INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
    VALUES 
        (workshop1_id, '셀 조립 라인', 'semi_finished', '배터리 셀 자동 조립 라인', '#FF6B6B'),
        (workshop1_id, '테스트 라인', 'semi_finished', '배터리 성능 테스트 라인', '#FF8E8E'),
        (workshop2_id, '모터 권선 라인', 'semi_finished', '자동 권선 및 조립 라인', '#4ECDC4'),
        (workshop2_id, '모터 조립 라인', 'semi_finished', '모터 최종 조립 라인', '#26C6DA'),
        (workshop3_id, '최종 검사 라인', 'semi_finished', '완제품 품질 검사 라인', '#45B7D1'),
        (workshop3_id, '포장 라인', 'semi_finished', '제품 포장 및 출하 라인', '#66BB6A')
    ON CONFLICT DO NOTHING;
    
    SELECT id INTO line1_id FROM material_masters_2025_10_27_00_54 WHERE factory_id = workshop1_id AND name = '셀 조립 라인' LIMIT 1;
    SELECT id INTO line2_id FROM material_masters_2025_10_27_00_54 WHERE factory_id = workshop2_id AND name = '모터 권선 라인' LIMIT 1;
    SELECT id INTO line3_id FROM material_masters_2025_10_27_00_54 WHERE factory_id = workshop3_id AND name = '최종 검사 라인' LIMIT 1;
    
    -- 자재 마스터 데이터 추가
    INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
    VALUES 
        (demo_factory_id, '리튬이온 셀', 'raw_material', '18650 리튬이온 배터리 셀', '#FF4757'),
        (demo_factory_id, '구리 와이어', 'raw_material', '모터 권선용 구리선', '#FFA726'),
        (demo_factory_id, '자석', 'raw_material', '네오디뮴 영구자석', '#42A5F5'),
        (demo_factory_id, '배터리 팩', 'semi_finished', '조립된 배터리 팩', '#66BB6A'),
        (demo_factory_id, '전기 모터', 'semi_finished', '완성된 전기 모터', '#26C6DA'),
        (demo_factory_id, '전기차 파워트레인', 'finished_product', '완성된 파워트레인 시스템', '#AB47BC')
    ON CONFLICT DO NOTHING;
    
    -- 공정 마스터 데이터 추가 (connections 테이블을 임시로 사용)
    INSERT INTO connections_2025_10_27_00_54 (factory_id, source_id, target_id, source_type, target_type, quantity, properties) 
    VALUES 
        (line1_id, 'process-cell-inspect', 'target-1', 'process', 'process', 15, 
         '{"name": "셀 검사", "description": "배터리 셀 외관 및 전압 검사", "color": "#FF6B6B", "estimated_duration_minutes": 15}'),
        (line1_id, 'process-cell-assembly', 'target-2', 'process', 'process', 45, 
         '{"name": "셀 조립", "description": "배터리 셀을 팩으로 조립", "color": "#FF6B6B", "estimated_duration_minutes": 45}'),
        (line1_id, 'process-bms-install', 'target-3', 'process', 'process', 30, 
         '{"name": "BMS 설치", "description": "배터리 관리 시스템 설치", "color": "#FF6B6B", "estimated_duration_minutes": 30}'),
        (line2_id, 'process-winding', 'target-4', 'process', 'process', 60, 
         '{"name": "권선 작업", "description": "구리선을 스테이터에 권선", "color": "#4ECDC4", "estimated_duration_minutes": 60}'),
        (line2_id, 'process-magnet', 'target-5', 'process', 'process', 25, 
         '{"name": "자석 삽입", "description": "로터에 영구자석 삽입", "color": "#4ECDC4", "estimated_duration_minutes": 25}'),
        (line2_id, 'process-motor-assembly', 'target-6', 'process', 'process', 40, 
         '{"name": "모터 조립", "description": "스테이터와 로터 조립", "color": "#4ECDC4", "estimated_duration_minutes": 40}'),
        (line3_id, 'process-performance-test', 'target-7', 'process', 'process', 20, 
         '{"name": "성능 테스트", "description": "모터 성능 및 진동 테스트", "color": "#45B7D1", "estimated_duration_minutes": 20}'),
        (line3_id, 'process-final-inspect', 'target-8', 'process', 'process', 35, 
         '{"name": "최종 검사", "description": "완제품 품질 최종 검사", "color": "#45B7D1", "estimated_duration_minutes": 35}')
    ON CONFLICT DO NOTHING;
    
    -- 센서 데이터 추가 (process_instances 테이블을 임시로 사용)
    INSERT INTO process_instances_2025_10_27_00_54 (factory_id, process_master_id, instance_name, position_x, position_y, properties) 
    VALUES 
        (demo_factory_id, 'sensor-th01', '온도센서-TH01', 0, 0, 
         '{"type": "temperature", "description": "배터리 온도 모니터링", "model": "TH-2000", "manufacturer": "Honeywell", "specifications": "-40~150°C, ±0.5°C"}'),
        (demo_factory_id, 'sensor-pr01', '압력센서-PR01', 0, 0, 
         '{"type": "pressure", "description": "유압 시스템 압력 측정", "model": "PR-500", "manufacturer": "Endress+Hauser", "specifications": "0-500bar, ±0.1%"}'),
        (demo_factory_id, 'sensor-fl01', '유량센서-FL01', 0, 0, 
         '{"type": "flow", "description": "냉각수 유량 측정", "model": "FL-300", "manufacturer": "Krohne", "specifications": "0-300L/min, ±0.5%"}'),
        (demo_factory_id, 'sensor-vb01', '진동센서-VB01', 0, 0, 
         '{"type": "vibration", "description": "모터 진동 모니터링", "model": "VB-100", "manufacturer": "SKF", "specifications": "0-1000Hz, ±2%"}'),
        (demo_factory_id, 'sensor-px01', '근접센서-PX01', 0, 0, 
         '{"type": "proximity", "description": "부품 위치 감지", "model": "PX-M18", "manufacturer": "Pepperl+Fuchs", "specifications": "감지거리 8mm"}')
    ON CONFLICT DO NOTHING;
    
    -- PLC 데이터 추가 (material_instances 테이블을 임시로 사용)
    INSERT INTO material_instances_2025_10_27_00_54 (factory_id, material_master_id, instance_name, position_x, position_y, properties) 
    VALUES 
        (demo_factory_id, 'plc-main', '메인 컨트롤러', 0, 0, 
         '{"type": "controller", "description": "생산라인 메인 제어", "model": "S7-1500", "manufacturer": "Siemens", "io_points": 32, "specifications": "CPU 1515-2 PN"}'),
        (demo_factory_id, 'plc-input', '입력 모듈', 0, 0, 
         '{"type": "input", "description": "센서 신호 입력", "model": "SM 1231", "manufacturer": "Siemens", "io_points": 16, "specifications": "16채널 아날로그 입력"}'),
        (demo_factory_id, 'plc-output', '출력 모듈', 0, 0, 
         '{"type": "output", "description": "액추에이터 제어", "model": "SM 1232", "manufacturer": "Siemens", "io_points": 8, "specifications": "8채널 아날로그 출력"}'),
        (demo_factory_id, 'plc-safety', '안전 PLC', 0, 0, 
         '{"type": "controller", "description": "안전 시스템 제어", "model": "GuardLogix", "manufacturer": "Allen-Bradley", "io_points": 24, "specifications": "안전 등급 SIL3"}')
    ON CONFLICT DO NOTHING;
    
    -- 데모 레이아웃 데이터 추가
    INSERT INTO factory_layouts_2025_10_27_00_54 (factory_id, layout_data, version) 
    VALUES 
        (line1_id, '{
            "processNodes": [
                {
                    "id": "demo_process_1",
                    "processId": "process-cell-inspect",
                    "processName": "셀 검사",
                    "processColor": "#FF6B6B",
                    "position": {"x": 100, "y": 100},
                    "estimatedDuration": 15,
                    "inputs": [],
                    "outputs": []
                },
                {
                    "id": "demo_process_2",
                    "processId": "process-cell-assembly",
                    "processName": "셀 조립",
                    "processColor": "#FF6B6B",
                    "position": {"x": 300, "y": 100},
                    "estimatedDuration": 45,
                    "inputs": [],
                    "outputs": []
                },
                {
                    "id": "demo_process_3",
                    "processId": "process-bms-install",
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
                    "materialId": "material-cell",
                    "materialName": "검사된 셀",
                    "quantity": 4
                },
                {
                    "id": "conn_2",
                    "sourceProcessId": "demo_process_2",
                    "targetProcessId": "demo_process_3",
                    "materialId": "material-pack",
                    "materialName": "조립된 팩",
                    "quantity": 1
                }
            ]
        }', 1)
    ON CONFLICT DO NOTHING;
    
END $$;