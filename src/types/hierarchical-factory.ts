// 계층적 공장 관리를 위한 새로운 타입 정의

export interface Factory {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Workshop {
  id: string;
  factory_id: string;
  name: string;
  description?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface ProductionLine {
  id: string;
  workshop_id: string;
  name: string;
  description?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface ProcessMaster {
  id: string;
  line_id: string; // 라인에 속함
  name: string;
  description?: string;
  icon?: string;
  color: string;
  estimated_duration_minutes?: number; // 예상 소요시간 (분)
  created_at: string;
  updated_at: string;
}

export interface MaterialMaster {
  id: string;
  factory_id: string; // 공장 레벨에서 관리
  name: string;
  type: 'raw_material' | 'semi_finished' | 'finished_product';
  description?: string;
  icon?: string;
  color: string;
  unit?: string; // 단위 (kg, pcs, L 등)
  created_at: string;
  updated_at: string;
}

// 센서 마스터 데이터
export interface SensorMaster {
  id: string;
  factory_id: string; // 공장 레벨에서 관리
  name: string;
  type: 'temperature' | 'pressure' | 'flow' | 'level' | 'vibration' | 'proximity' | 'other';
  description?: string;
  model?: string;
  manufacturer?: string;
  specifications?: string;
  created_at: string;
  updated_at: string;
}

// PLC 마스터 데이터
export interface PLCMaster {
  id: string;
  factory_id: string; // 공장 레벨에서 관리
  name: string;
  type: 'input' | 'output' | 'controller';
  description?: string;
  model?: string;
  manufacturer?: string;
  io_points?: number; // I/O 포인트 수
  specifications?: string;
  created_at: string;
  updated_at: string;
}

export interface ProcessInstance {
  id: string;
  line_id: string;
  process_master_id: string;
  instance_name?: string;
  position_x: number;
  position_y: number;
  estimated_duration_minutes?: number; // 이 인스턴스의 예상 소요시간
  properties: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface MaterialInstance {
  id: string;
  line_id: string;
  material_master_id: string;
  instance_name?: string;
  position_x: number;
  position_y: number;
  properties: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Connection {
  id: string;
  line_id: string;
  source_id: string;
  target_id: string;
  source_type: 'process' | 'material';
  target_type: 'process' | 'material';
  quantity: number;
  properties: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface FactoryLayout {
  id: string;
  line_id: string; // 라인별로 레이아웃 관리
  layout_data: {
    nodes: CanvasNode[];
    edges: CanvasEdge[];
  };
  version: number;
  created_at: string;
  updated_at: string;
}

// Canvas-specific types for visualization
export interface CanvasNode {
  id: string;
  type: 'process' | 'material' | 'sensor' | 'plc';
  masterId: string;
  name: string;
  position: { x: number; y: number };
  color: string;
  materialType?: 'raw_material' | 'semi_finished' | 'finished_product';
  sensorType?: 'temperature' | 'pressure' | 'flow' | 'level' | 'vibration' | 'proximity' | 'other';
  plcType?: 'input' | 'output' | 'controller';
  estimatedDuration?: number; // 예상 소요시간 (분)
  properties?: Record<string, any>;
}

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  quantity: number;
  properties?: Record<string, any>;
}

export interface CanvasState {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  selectedNode?: string;
  selectedEdge?: string;
  zoom: number;
  pan: { x: number; y: number };
}

export interface ViewMode {
  mode: 'visual' | 'code';
}

export interface QuantityModalData {
  isOpen: boolean;
  sourceId?: string;
  targetId?: string;
  onConfirm?: (quantity: number) => void;
}

// 계층적 구조를 위한 새로운 타입들
export interface HierarchyNode {
  id: string;
  name: string;
  type: 'factory' | 'workshop' | 'line';
  parentId?: string;
  color?: string;
  children?: HierarchyNode[];
  expanded?: boolean;
}

export interface BreadcrumbItem {
  id: string;
  name: string;
  type: 'factory' | 'workshop' | 'line';
}

export interface CurrentContext {
  factory?: Factory;
  workshop?: Workshop;
  line?: ProductionLine;
  breadcrumbs: BreadcrumbItem[];
}