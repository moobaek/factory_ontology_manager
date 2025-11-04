// Factory Ontology Manager Types

export interface Factory {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface ProcessMaster {
  id: string;
  factory_id: string;
  name: string;
  description?: string;
  icon?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface MaterialMaster {
  id: string;
  factory_id: string;
  name: string;
  type: 'raw_material' | 'semi_finished' | 'finished_product';
  description?: string;
  icon?: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface ProcessInstance {
  id: string;
  factory_id: string;
  process_master_id: string;
  instance_name?: string;
  position_x: number;
  position_y: number;
  properties: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface MaterialInstance {
  id: string;
  factory_id: string;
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
  factory_id: string;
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
  factory_id: string;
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
  type: 'process' | 'material';
  masterId: string;
  name: string;
  position: { x: number; y: number };
  color: string;
  materialType?: 'raw_material' | 'semi_finished' | 'finished_product';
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