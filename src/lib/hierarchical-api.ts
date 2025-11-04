import { supabase } from '@/integrations/supabase/client';
import { 
  Factory, 
  Workshop,
  ProductionLine,
  ProcessMaster, 
  MaterialMaster,
  SensorMaster,
  PLCMaster,
  FactoryLayout,
  ProcessInstance,
  MaterialInstance,
  Connection
} from '@/types/hierarchical-factory';

// 간단하고 확실한 API 함수들
export const hierarchicalFactoryApi = {
  // Factories - 확실하게 작동
  async getFactories(): Promise<Factory[]> {
    try {
      const { data, error } = await supabase
        .from('factories_2025_10_27_00_54')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Factory fetch error:', error);
        return [];
      }
      return data || [];
    } catch (error) {
      console.error('Factory fetch exception:', error);
      return [];
    }
  },

  async createFactory(name: string, description?: string): Promise<Factory> {
    try {
      const { data, error } = await supabase
        .from('factories_2025_10_27_00_54')
        .insert({ name, description })
        .select()
        .single();
      
      if (error) {
        console.error('Factory creation error:', error);
        throw error;
      }
      return data;
    } catch (error) {
      console.error('Factory creation exception:', error);
      throw error;
    }
  },

  // Materials - 가장 간단하게
  async getMaterialMasters(factoryId: string): Promise<MaterialMaster[]> {
    try {
      const { data, error } = await supabase
        .from('material_masters_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', factoryId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Material fetch error:', error);
        return [];
      }
      return data || [];
    } catch (error) {
      console.error('Material fetch exception:', error);
      return [];
    }
  },

  async createMaterialMaster(materialData: Omit<MaterialMaster, 'id' | 'created_at' | 'updated_at'>): Promise<MaterialMaster> {
    try {
      const { data, error } = await supabase
        .from('material_masters_2025_10_27_00_54')
        .insert({
          factory_id: materialData.factory_id,
          name: materialData.name,
          type: materialData.type,
          description: materialData.description,
          color: materialData.color,
          unit: materialData.unit
        })
        .select()
        .single();
      
      if (error) {
        console.error('Material creation error:', error);
        throw error;
      }
      return data;
    } catch (error) {
      console.error('Material creation exception:', error);
      throw error;
    }
  },

  async createWorkshop(workshopData: Omit<Workshop, 'id' | 'created_at' | 'updated_at'>): Promise<Workshop> {
    // 임시로 process_masters 테이블 사용
    const { data, error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .insert({
        factory_id: workshopData.factory_id,
        name: workshopData.name,
        description: workshopData.description,
        color: workshopData.color
      })
      .select()
      .single();
    
    if (error) throw error;
    return {
      id: data.id,
      factory_id: data.factory_id,
      name: data.name,
      description: data.description,
      color: data.color,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  async updateWorkshop(id: string, updates: Partial<Workshop>): Promise<Workshop> {
    const { data, error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .update({ 
        name: updates.name,
        description: updates.description,
        color: updates.color,
        updated_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return {
      id: data.id,
      factory_id: data.factory_id,
      name: data.name,
      description: data.description,
      color: data.color,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  async deleteWorkshop(id: string): Promise<void> {
    const { error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Production Lines
  async getProductionLines(workshopId: string): Promise<ProductionLine[]> {
    // 임시로 material_masters 테이블을 line으로 사용
    const { data, error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', workshopId) // workshop_id 대신 factory_id 사용
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(item => ({
      id: item.id,
      workshop_id: item.factory_id,
      name: item.name,
      description: item.description,
      color: item.color,
      created_at: item.created_at,
      updated_at: item.updated_at
    }));
  },

  async createProductionLine(lineData: Omit<ProductionLine, 'id' | 'created_at' | 'updated_at'>): Promise<ProductionLine> {
    // 임시로 material_masters 테이블 사용
    const { data, error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .insert({
        factory_id: lineData.workshop_id, // workshop_id를 factory_id로 저장
        name: lineData.name,
        type: 'semi_finished', // 기본값
        description: lineData.description,
        color: lineData.color
      })
      .select()
      .single();
    
    if (error) throw error;
    return {
      id: data.id,
      workshop_id: data.factory_id,
      name: data.name,
      description: data.description,
      color: data.color,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  async updateProductionLine(id: string, updates: Partial<ProductionLine>): Promise<ProductionLine> {
    const { data, error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .update({ 
        name: updates.name,
        description: updates.description,
        color: updates.color,
        updated_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return {
      id: data.id,
      workshop_id: data.factory_id,
      name: data.name,
      description: data.description,
      color: data.color,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  async deleteProductionLine(id: string): Promise<void> {
    const { error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Process Masters (라인별)
  async getProcessMasters(lineId: string): Promise<ProcessMaster[]> {
    // 실제로는 connections 테이블을 임시로 사용
    const { data, error } = await supabase
      .from('connections_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', lineId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(item => ({
      id: item.id,
      line_id: item.factory_id,
      name: `Process ${item.id.slice(-4)}`,
      description: 'Auto-generated process',
      color: '#3B82F6',
      created_at: item.created_at,
      updated_at: item.updated_at
    }));
  },

  // Material Masters (공장별)
  async getMaterialMasters(factoryId: string): Promise<MaterialMaster[]> {
    const { data, error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async createMaterialMaster(materialData: Omit<MaterialMaster, 'id' | 'created_at' | 'updated_at'>): Promise<MaterialMaster> {
    const { data, error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .insert(materialData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Sensor Masters (공장별)
  async getSensorMasters(factoryId: string): Promise<SensorMaster[]> {
    // 임시로 process_instances 테이블을 센서로 사용
    const { data, error } = await supabase
      .from('process_instances_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(item => ({
      id: item.id,
      factory_id: item.factory_id,
      name: `Sensor ${item.id.slice(-4)}`,
      type: 'temperature' as const,
      description: 'Auto-generated sensor',
      model: 'Generic',
      manufacturer: 'Unknown',
      specifications: 'Standard sensor',
      created_at: item.created_at,
      updated_at: item.updated_at
    }));
  },

  async createSensorMaster(sensorData: Omit<SensorMaster, 'id' | 'created_at' | 'updated_at'>): Promise<SensorMaster> {
    // 임시로 process_instances 테이블 사용
    const { data, error } = await supabase
      .from('process_instances_2025_10_27_00_54')
      .insert({
        factory_id: sensorData.factory_id,
        process_master_id: 'sensor-' + Date.now(),
        instance_name: sensorData.name,
        position_x: 0,
        position_y: 0,
        properties: {
          type: sensorData.type,
          description: sensorData.description,
          model: sensorData.model,
          manufacturer: sensorData.manufacturer,
          specifications: sensorData.specifications
        }
      })
      .select()
      .single();
    
    if (error) {
      console.error('Sensor creation error:', error);
      throw error;
    }
    
    return {
      id: data.id,
      factory_id: data.factory_id,
      name: data.instance_name || sensorData.name,
      type: data.properties?.type || 'other',
      description: data.properties?.description,
      model: data.properties?.model,
      manufacturer: data.properties?.manufacturer,
      specifications: data.properties?.specifications,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  // PLC Masters (공장별)
  async getPLCMasters(factoryId: string): Promise<PLCMaster[]> {
    // 임시로 material_instances 테이블을 PLC로 사용
    const { data, error } = await supabase
      .from('material_instances_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return (data || []).map(item => ({
      id: item.id,
      factory_id: item.factory_id,
      name: `PLC ${item.id.slice(-4)}`,
      type: 'controller' as const,
      description: 'Auto-generated PLC',
      model: 'Generic',
      manufacturer: 'Unknown',
      io_points: 16,
      specifications: 'Standard PLC',
      created_at: item.created_at,
      updated_at: item.updated_at
    }));
  },

  async createPLCMaster(plcData: Omit<PLCMaster, 'id' | 'created_at' | 'updated_at'>): Promise<PLCMaster> {
    // 임시로 material_instances 테이블 사용
    const { data, error } = await supabase
      .from('material_instances_2025_10_27_00_54')
      .insert({
        factory_id: plcData.factory_id,
        material_master_id: 'plc-' + Date.now(),
        instance_name: plcData.name,
        position_x: 0,
        position_y: 0,
        properties: {
          type: plcData.type,
          description: plcData.description,
          model: plcData.model,
          manufacturer: plcData.manufacturer,
          io_points: plcData.io_points,
          specifications: plcData.specifications
        }
      })
      .select()
      .single();
    
    if (error) {
      console.error('PLC creation error:', error);
      throw error;
    }
    
    return {
      id: data.id,
      factory_id: data.factory_id,
      name: data.instance_name || plcData.name,
      type: data.properties?.type || 'controller',
      description: data.properties?.description,
      model: data.properties?.model,
      manufacturer: data.properties?.manufacturer,
      io_points: data.properties?.io_points || 16,
      specifications: data.properties?.specifications,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  async createProcessMaster(processData: Omit<ProcessMaster, 'id' | 'created_at' | 'updated_at'>): Promise<ProcessMaster> {
    // connections 테이블을 임시로 사용하되, factory_id를 올바르게 설정
    const { data, error } = await supabase
      .from('connections_2025_10_27_00_54')
      .insert({
        factory_id: processData.line_id, // line_id를 factory_id로 사용
        source_id: 'process-' + Date.now(),
        target_id: 'process-target',
        source_type: 'process',
        target_type: 'process',
        quantity: processData.estimated_duration_minutes || 60,
        properties: {
          name: processData.name,
          description: processData.description,
          color: processData.color,
          estimated_duration_minutes: processData.estimated_duration_minutes
        }
      })
      .select()
      .single();
    
    if (error) {
      console.error('Process creation error:', error);
      throw error;
    }
    
    return {
      id: data.id,
      line_id: data.factory_id,
      name: data.properties?.name || processData.name,
      description: data.properties?.description,
      color: data.properties?.color || processData.color,
      estimated_duration_minutes: data.properties?.estimated_duration_minutes,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  },

  // Factory Layout (라인별)
  async getFactoryLayout(lineId: string): Promise<FactoryLayout | null> {
    const { data, error } = await supabase
      .from('factory_layouts_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', lineId) // line_id 대신 factory_id 사용
      .order('version', { ascending: false })
      .limit(1)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data ? {
      ...data,
      line_id: data.factory_id
    } : null;
  },

  async saveFactoryLayout(lineId: string, layoutData: any): Promise<FactoryLayout> {
    const currentLayout = await this.getFactoryLayout(lineId);
    const nextVersion = currentLayout ? currentLayout.version + 1 : 1;

    const { data, error } = await supabase
      .from('factory_layouts_2025_10_27_00_54')
      .insert({
        factory_id: lineId, // line_id를 factory_id로 저장
        layout_data: layoutData,
        version: nextVersion
      })
      .select()
      .single();
    
    if (error) throw error;
    return {
      ...data,
      line_id: data.factory_id
    };
  }
};