// 딕셔너리 기반 간단한 데이터 구조
export interface SimpleFactory {
  id: string;
  name: string;
  description?: string;
  data: {
    workshops: { [key: string]: SimpleWorkshop };
    materials: { [key: string]: SimpleMaterial };
    sensors: { [key: string]: SimpleSensor };
    plcs: { [key: string]: SimplePLC };
  };
  created_at: string;
  updated_at: string;
}

export interface SimpleWorkshop {
  id: string;
  name: string;
  description?: string;
  color: string;
  lines: { [key: string]: SimpleProductionLine };
}

export interface SimpleProductionLine {
  id: string;
  name: string;
  description?: string;
  color: string;
  processes: { [key: string]: SimpleProcess };
  layout?: any;
}

export interface SimpleProcess {
  id: string;
  name: string;
  description?: string;
  color: string;
  estimatedDuration?: number; // 분
}

export interface SimpleMaterial {
  id: string;
  name: string;
  type: 'raw_material' | 'semi_finished' | 'finished_product';
  description?: string;
  color: string;
  unit?: string;
}

export interface SimpleSensor {
  id: string;
  name: string;
  type: 'temperature' | 'pressure' | 'flow' | 'level' | 'vibration' | 'proximity' | 'other';
  description?: string;
  model?: string;
  manufacturer?: string;
  specifications?: string;
}

export interface SimplePLC {
  id: string;
  name: string;
  type: 'input' | 'output' | 'controller';
  description?: string;
  model?: string;
  manufacturer?: string;
  io_points?: number;
  specifications?: string;
}

// 하드코딩된 데모 데이터
export const DEMO_FACTORY: SimpleFactory = {
  id: 'demo-factory-1',
  name: '스마트 자동차 부품 공장',
  description: '전기차 배터리 및 모터 부품을 생산하는 스마트 팩토리',
  data: {
    workshops: {
      'workshop-1': {
        id: 'workshop-1',
        name: '배터리 조립 작업장',
        description: '리튬이온 배터리 셀 조립 및 테스트',
        color: '#FF6B6B',
        lines: {
          'line-1': {
            id: 'line-1',
            name: '셀 조립 라인',
            description: '배터리 셀 자동 조립 라인',
            color: '#FF6B6B',
            processes: {
              'process-1': {
                id: 'process-1',
                name: '셀 검사',
                description: '배터리 셀 외관 및 전압 검사',
                color: '#FF6B6B',
                estimatedDuration: 15
              },
              'process-2': {
                id: 'process-2',
                name: '셀 조립',
                description: '배터리 셀을 팩으로 조립',
                color: '#FF6B6B',
                estimatedDuration: 45
              },
              'process-3': {
                id: 'process-3',
                name: 'BMS 설치',
                description: '배터리 관리 시스템 설치',
                color: '#FF6B6B',
                estimatedDuration: 30
              }
            }
          },
          'line-2': {
            id: 'line-2',
            name: '테스트 라인',
            description: '배터리 성능 테스트 라인',
            color: '#FF8E8E',
            processes: {
              'process-4': {
                id: 'process-4',
                name: '성능 테스트',
                description: '배터리 용량 및 성능 테스트',
                color: '#FF8E8E',
                estimatedDuration: 25
              }
            }
          }
        }
      },
      'workshop-2': {
        id: 'workshop-2',
        name: '모터 제조 작업장',
        description: '전기 모터 권선 및 조립',
        color: '#4ECDC4',
        lines: {
          'line-3': {
            id: 'line-3',
            name: '모터 권선 라인',
            description: '자동 권선 및 조립 라인',
            color: '#4ECDC4',
            processes: {
              'process-5': {
                id: 'process-5',
                name: '권선 작업',
                description: '구리선을 스테이터에 권선',
                color: '#4ECDC4',
                estimatedDuration: 60
              },
              'process-6': {
                id: 'process-6',
                name: '자석 삽입',
                description: '로터에 영구자석 삽입',
                color: '#4ECDC4',
                estimatedDuration: 25
              }
            }
          },
          'line-4': {
            id: 'line-4',
            name: '모터 조립 라인',
            description: '모터 최종 조립 라인',
            color: '#26C6DA',
            processes: {
              'process-7': {
                id: 'process-7',
                name: '모터 조립',
                description: '스테이터와 로터 조립',
                color: '#26C6DA',
                estimatedDuration: 40
              }
            }
          }
        }
      }
    },
    materials: {
      'material-1': {
        id: 'material-1',
        name: '리튬이온 셀',
        type: 'raw_material',
        description: '18650 리튬이온 배터리 셀',
        color: '#FF4757',
        unit: 'pcs'
      },
      'material-2': {
        id: 'material-2',
        name: '구리 와이어',
        type: 'raw_material',
        description: '모터 권선용 구리선',
        color: '#FFA726',
        unit: 'm'
      },
      'material-3': {
        id: 'material-3',
        name: '네오디뮴 자석',
        type: 'raw_material',
        description: '고성능 영구자석',
        color: '#42A5F5',
        unit: 'pcs'
      },
      'material-4': {
        id: 'material-4',
        name: '배터리 팩',
        type: 'semi_finished',
        description: '조립된 배터리 팩',
        color: '#66BB6A',
        unit: 'pcs'
      },
      'material-5': {
        id: 'material-5',
        name: '전기 모터',
        type: 'semi_finished',
        description: '완성된 전기 모터',
        color: '#26C6DA',
        unit: 'pcs'
      },
      'material-6': {
        id: 'material-6',
        name: '전기차 파워트레인',
        type: 'finished_product',
        description: '완성된 파워트레인 시스템',
        color: '#AB47BC',
        unit: 'set'
      }
    },
    sensors: {
      'sensor-1': {
        id: 'sensor-1',
        name: '온도센서-TH01',
        type: 'temperature',
        description: '배터리 온도 모니터링',
        model: 'TH-2000',
        manufacturer: 'Honeywell',
        specifications: '-40~150°C, ±0.5°C'
      },
      'sensor-2': {
        id: 'sensor-2',
        name: '압력센서-PR01',
        type: 'pressure',
        description: '유압 시스템 압력 측정',
        model: 'PR-500',
        manufacturer: 'Endress+Hauser',
        specifications: '0-500bar, ±0.1%'
      },
      'sensor-3': {
        id: 'sensor-3',
        name: '유량센서-FL01',
        type: 'flow',
        description: '냉각수 유량 측정',
        model: 'FL-300',
        manufacturer: 'Krohne',
        specifications: '0-300L/min, ±0.5%'
      },
      'sensor-4': {
        id: 'sensor-4',
        name: '진동센서-VB01',
        type: 'vibration',
        description: '모터 진동 모니터링',
        model: 'VB-100',
        manufacturer: 'SKF',
        specifications: '0-1000Hz, ±2%'
      }
    },
    plcs: {
      'plc-1': {
        id: 'plc-1',
        name: '메인 컨트롤러',
        type: 'controller',
        description: '생산라인 메인 제어',
        model: 'S7-1500',
        manufacturer: 'Siemens',
        io_points: 32,
        specifications: 'CPU 1515-2 PN'
      },
      'plc-2': {
        id: 'plc-2',
        name: '입력 모듈',
        type: 'input',
        description: '센서 신호 입력',
        model: 'SM 1231',
        manufacturer: 'Siemens',
        io_points: 16,
        specifications: '16채널 아날로그 입력'
      },
      'plc-3': {
        id: 'plc-3',
        name: '출력 모듈',
        type: 'output',
        description: '액추에이터 제어',
        model: 'SM 1232',
        manufacturer: 'Siemens',
        io_points: 8,
        specifications: '8채널 아날로그 출력'
      }
    }
  },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString()
};