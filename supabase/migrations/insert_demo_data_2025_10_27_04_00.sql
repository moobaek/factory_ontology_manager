-- 데모 공장 데이터 삽입
INSERT INTO factories_2025_10_27_00_54 (name, description) VALUES 
('스마트 자동차 부품 공장', '전기차 배터리 및 모터 부품을 생산하는 스마트 팩토리'),
('정밀 기계 가공 공장', '항공우주 부품 정밀 가공 전문 공장'),
('화학 소재 생산 공장', '반도체용 특수 화학 소재 생산 공장');

-- 데모 공정 마스터 데이터 (작업장 역할)
INSERT INTO process_masters_2025_10_27_00_54 (factory_id, name, description, color) 
SELECT f.id, ws.name, ws.description, ws.color
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('배터리 조립 작업장', '리튬이온 배터리 셀 조립 및 테스트', '#FF6B6B'),
    ('모터 제조 작업장', '전기 모터 권선 및 조립', '#4ECDC4'),
    ('품질 검사 작업장', '완제품 품질 검사 및 포장', '#45B7D1'),
    ('정밀 가공 작업장', 'CNC 밀링 및 터닝 가공', '#96CEB4'),
    ('표면 처리 작업장', '아노다이징 및 코팅 처리', '#FFEAA7'),
    ('화학 반응 작업장', '화학 합성 및 정제', '#DDA0DD'),
    ('분석 실험실', '성분 분석 및 품질 관리', '#98D8C8')
) AS ws(name, description, color)
WHERE f.name = '스마트 자동차 부품 공장'
LIMIT 3;

INSERT INTO process_masters_2025_10_27_00_54 (factory_id, name, description, color) 
SELECT f.id, ws.name, ws.description, ws.color
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('정밀 가공 작업장', 'CNC 밀링 및 터닝 가공', '#96CEB4'),
    ('표면 처리 작업장', '아노다이징 및 코팅 처리', '#FFEAA7'),
    ('조립 작업장', '부품 조립 및 검사', '#FFB6C1')
) AS ws(name, description, color)
WHERE f.name = '정밀 기계 가공 공장';

INSERT INTO process_masters_2025_10_27_00_54 (factory_id, name, description, color) 
SELECT f.id, ws.name, ws.description, ws.color
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('화학 반응 작업장', '화학 합성 및 정제', '#DDA0DD'),
    ('분석 실험실', '성분 분석 및 품질 관리', '#98D8C8'),
    ('포장 작업장', '제품 포장 및 출하', '#F0E68C')
) AS ws(name, description, color)
WHERE f.name = '화학 소재 생산 공장';

-- 데모 자재 마스터 데이터
INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, m.name, m.type, m.description, m.color
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('리튬이온 셀', 'raw_material', '18650 리튬이온 배터리 셀', '#FF4757'),
    ('구리 와이어', 'raw_material', '모터 권선용 구리선', '#FFA726'),
    ('자석', 'raw_material', '네오디뮴 영구자석', '#42A5F5'),
    ('배터리 팩', 'semi_finished', '조립된 배터리 팩', '#66BB6A'),
    ('전기 모터', 'semi_finished', '완성된 전기 모터', '#26C6DA'),
    ('전기차 파워트레인', 'finished_product', '완성된 파워트레인 시스템', '#AB47BC')
) AS m(name, type, description, color)
WHERE f.name = '스마트 자동차 부품 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, m.name, m.type, m.description, m.color
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('알루미늄 합금', 'raw_material', '항공용 알루미늄 합금 소재', '#90A4AE'),
    ('티타늄 합금', 'raw_material', '고강도 티타늄 합금', '#78909C'),
    ('가공된 부품', 'semi_finished', 'CNC 가공 완료 부품', '#A5D6A7'),
    ('항공 부품', 'finished_product', '완성된 항공우주 부품', '#81C784')
) AS m(name, type, description, color)
WHERE f.name = '정밀 기계 가공 공장';

INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT f.id, m.name, m.type, m.description, m.color
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('실리콘 웨이퍼', 'raw_material', '반도체용 실리콘 기판', '#E1BEE7'),
    ('화학 시약', 'raw_material', '특수 화학 반응 시약', '#F8BBD9'),
    ('중간 화합물', 'semi_finished', '1차 반응 생성물', '#E8EAF6'),
    ('반도체 소재', 'finished_product', '완성된 반도체 소재', '#C5CAE9')
) AS m(name, type, description, color)
WHERE f.name = '화학 소재 생산 공장';

-- 데모 생산라인 데이터 (material_masters 테이블을 임시로 사용)
INSERT INTO material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) 
SELECT pm.id, pl.name, 'semi_finished', pl.description, pl.color
FROM process_masters_2025_10_27_00_54 pm
CROSS JOIN (VALUES 
    ('셀 조립 라인', '배터리 셀 자동 조립 라인', '#FF6B6B'),
    ('테스트 라인', '배터리 성능 테스트 라인', '#FF8E8E'),
    ('모터 권선 라인', '자동 권선 및 조립 라인', '#4ECDC4'),
    ('최종 검사 라인', '완제품 품질 검사 라인', '#45B7D1')
) AS pl(name, description, color)
WHERE pm.name LIKE '%작업장%'
LIMIT 8;

-- 데모 공정 인스턴스 데이터 (실제 공정들)
INSERT INTO connections_2025_10_27_00_54 (factory_id, source_id, target_id, source_type, target_type, quantity, properties) 
SELECT ml.id, 'process-' || generate_random_uuid(), 'target-' || generate_random_uuid(), 'process', 'process', p.duration, 
jsonb_build_object(
    'name', p.name,
    'description', p.description,
    'color', p.color,
    'estimated_duration_minutes', p.duration
)
FROM material_masters_2025_10_27_00_54 ml
CROSS JOIN (VALUES 
    ('셀 검사', '배터리 셀 외관 및 전압 검사', '#FF6B6B', 15),
    ('셀 조립', '배터리 셀을 팩으로 조립', '#FF6B6B', 45),
    ('BMS 설치', '배터리 관리 시스템 설치', '#FF6B6B', 30),
    ('권선 작업', '구리선을 스테이터에 권선', '#4ECDC4', 60),
    ('자석 삽입', '로터에 영구자석 삽입', '#4ECDC4', 25),
    ('모터 조립', '스테이터와 로터 조립', '#4ECDC4', 40),
    ('성능 테스트', '모터 성능 및 진동 테스트', '#45B7D1', 20),
    ('최종 검사', '완제품 품질 최종 검사', '#45B7D1', 35)
) AS p(name, description, color, duration)
WHERE ml.type = 'semi_finished' AND ml.name LIKE '%라인%'
LIMIT 20;

-- 데모 센서 데이터 (process_instances 테이블을 임시로 사용)
INSERT INTO process_instances_2025_10_27_00_54 (factory_id, process_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, 'sensor-' || generate_random_uuid(), s.name, 0, 0,
jsonb_build_object(
    'type', s.sensor_type,
    'description', s.description,
    'model', s.model,
    'manufacturer', s.manufacturer,
    'specifications', s.specifications
)
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('온도센서-TH01', 'temperature', '배터리 온도 모니터링', 'TH-2000', 'Honeywell', '-40~150°C, ±0.5°C'),
    ('압력센서-PR01', 'pressure', '유압 시스템 압력 측정', 'PR-500', 'Endress+Hauser', '0-500bar, ±0.1%'),
    ('유량센서-FL01', 'flow', '냉각수 유량 측정', 'FL-300', 'Krohne', '0-300L/min, ±0.5%'),
    ('진동센서-VB01', 'vibration', '모터 진동 모니터링', 'VB-100', 'SKF', '0-1000Hz, ±2%'),
    ('근접센서-PX01', 'proximity', '부품 위치 감지', 'PX-M18', 'Pepperl+Fuchs', '감지거리 8mm'),
    ('레벨센서-LV01', 'level', '화학물질 레벨 측정', 'LV-200', 'Vega', '0-20m, ±1mm')
) AS s(name, sensor_type, description, model, manufacturer, specifications)
WHERE f.name = '스마트 자동차 부품 공장'
LIMIT 6;

-- 데모 PLC 데이터 (material_instances 테이블을 임시로 사용)
INSERT INTO material_instances_2025_10_27_00_54 (factory_id, material_master_id, instance_name, position_x, position_y, properties) 
SELECT f.id, 'plc-' || generate_random_uuid(), p.name, 0, 0,
jsonb_build_object(
    'type', p.plc_type,
    'description', p.description,
    'model', p.model,
    'manufacturer', p.manufacturer,
    'io_points', p.io_points,
    'specifications', p.specifications
)
FROM factories_2025_10_27_00_54 f
CROSS JOIN (VALUES 
    ('메인 컨트롤러', 'controller', '생산라인 메인 제어', 'S7-1500', 'Siemens', 32, 'CPU 1515-2 PN'),
    ('입력 모듈', 'input', '센서 신호 입력', 'SM 1231', 'Siemens', 16, '16채널 아날로그 입력'),
    ('출력 모듈', 'output', '액추에이터 제어', 'SM 1232', 'Siemens', 8, '8채널 아날로그 출력'),
    ('안전 PLC', 'controller', '안전 시스템 제어', 'GuardLogix', 'Allen-Bradley', 24, '안전 등급 SIL3'),
    ('통신 모듈', 'controller', '네트워크 통신', 'CP 1543-1', 'Siemens', 0, 'Ethernet 통신')
) AS p(name, plc_type, description, model, manufacturer, io_points, specifications)
WHERE f.name = '스마트 자동차 부품 공장'
LIMIT 5;

-- 데모 레이아웃 데이터
INSERT INTO factory_layouts_2025_10_27_00_54 (factory_id, layout_data, version) 
SELECT ml.id, jsonb_build_object(
    'processNodes', jsonb_build_array(
        jsonb_build_object(
            'id', 'demo_process_1',
            'processId', 'demo_master_1',
            'processName', '셀 검사',
            'processColor', '#FF6B6B',
            'position', jsonb_build_object('x', 100, 'y', 100),
            'estimatedDuration', 15,
            'inputs', jsonb_build_array(),
            'outputs', jsonb_build_array()
        ),
        jsonb_build_object(
            'id', 'demo_process_2',
            'processId', 'demo_master_2',
            'processName', '셀 조립',
            'processColor', '#FF6B6B',
            'position', jsonb_build_object('x', 300, 'y', 100),
            'estimatedDuration', 45,
            'inputs', jsonb_build_array(),
            'outputs', jsonb_build_array()
        )
    ),
    'processConnections', jsonb_build_array()
), 1
FROM material_masters_2025_10_27_00_54 ml
WHERE ml.type = 'semi_finished' AND ml.name LIKE '%라인%'
LIMIT 3;