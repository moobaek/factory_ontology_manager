import { supabase } from '@/integrations/supabase/client';
import { 
  Factory, 
  Workshop,
  ProductionLine,
  ProcessMaster, 
  MaterialMaster,
  SensorMaster,
  PLCMaster,
  FactoryLayout
} from '@/types/hierarchical-factory';

// 완전히 새로운 간단한 API
export const simpleFactoryApi = {
  // 공장 관리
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
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Factory creation error:', error);
      throw error;
    }
  },

  // 작업장 관리 (process_masters 테이블 사용)
  async getWorkshops(factoryId: string): Promise<Workshop[]> {
    try {
      const { data, error } = await supabase
        .from('process_masters_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', factoryId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Workshop fetch error:', error);
        return [];
      }
      return (data || []).map(item => ({
        id: item.id,
        factory_id: item.factory_id,
        name: item.name,
        description: item.description,
        color: item.color,
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
    } catch (error) {
      console.error('Workshop fetch exception:', error);
      return [];
    }
  },

  async createWorkshop(workshopData: Omit<Workshop, 'id' | 'created_at' | 'updated_at'>): Promise<Workshop> {
    try {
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
    } catch (error) {
      console.error('Workshop creation error:', error);
      throw error;
    }
  },

  // 자재 관리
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
      
      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Material creation error:', error);
      throw error;
    }
  },

  // 공정 관리 (connections 테이블을 임시로 사용)
  async getProcessMasters(contextId: string): Promise<ProcessMaster[]> {
    try {
      const { data, error } = await supabase
        .from('connections_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', contextId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Process fetch error:', error);
        return [];
      }
      return (data || []).map(item => ({
        id: item.id,
        line_id: item.factory_id,
        name: item.properties?.name || `Process ${item.id.slice(-4)}`,
        description: item.properties?.description,
        color: item.properties?.color || '#3B82F6',
        estimated_duration_minutes: item.properties?.estimated_duration_minutes || item.quantity,
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
    } catch (error) {
      console.error('Process fetch exception:', error);
      return [];
    }
  },

  async createProcessMaster(processData: Omit<ProcessMaster, 'id' | 'created_at' | 'updated_at'>): Promise<ProcessMaster> {
    try {
      const { data, error } = await supabase
        .from('connections_2025_10_27_00_54')
        .insert({
          factory_id: processData.line_id,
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
      
      if (error) throw error;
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
    } catch (error) {
      console.error('Process creation error:', error);
      throw error;
    }
  },

  // 센서 관리 (process_instances 테이블을 임시로 사용)
  async getSensorMasters(factoryId: string): Promise<SensorMaster[]> {
    try {
      const { data, error } = await supabase
        .from('process_instances_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', factoryId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Sensor fetch error:', error);
        return [];
      }
      return (data || []).map(item => ({
        id: item.id,
        factory_id: item.factory_id,
        name: item.instance_name || `Sensor ${item.id.slice(-4)}`,
        type: item.properties?.type || 'temperature',
        description: item.properties?.description,
        model: item.properties?.model,
        manufacturer: item.properties?.manufacturer,
        specifications: item.properties?.specifications,
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
    } catch (error) {
      console.error('Sensor fetch exception:', error);
      return [];
    }
  },

  async createSensorMaster(sensorData: Omit<SensorMaster, 'id' | 'created_at' | 'updated_at'>): Promise<SensorMaster> {
    try {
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
      
      if (error) throw error;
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
    } catch (error) {
      console.error('Sensor creation error:', error);
      throw error;
    }
  },

  // PLC 관리 (material_instances 테이블을 임시로 사용)
  async getPLCMasters(factoryId: string): Promise<PLCMaster[]> {
    try {
      const { data, error } = await supabase
        .from('material_instances_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', factoryId)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('PLC fetch error:', error);
        return [];
      }
      return (data || []).map(item => ({
        id: item.id,
        factory_id: item.factory_id,
        name: item.instance_name || `PLC ${item.id.slice(-4)}`,
        type: item.properties?.type || 'controller',
        description: item.properties?.description,
        model: item.properties?.model,
        manufacturer: item.properties?.manufacturer,
        io_points: item.properties?.io_points || 16,
        specifications: item.properties?.specifications,
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
    } catch (error) {
      console.error('PLC fetch exception:', error);
      return [];
    }
  },

  async createPLCMaster(plcData: Omit<PLCMaster, 'id' | 'created_at' | 'updated_at'>): Promise<PLCMaster> {
    try {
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
      
      if (error) throw error;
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
    } catch (error) {
      console.error('PLC creation error:', error);
      throw error;
    }
  },

  // 생산라인 관리 (material_masters 테이블을 임시로 사용하되 type으로 구분)
  async getProductionLines(workshopId: string): Promise<ProductionLine[]> {
    try {
      const { data, error } = await supabase
        .from('material_masters_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', workshopId)
        .eq('type', 'semi_finished') // 생산라인은 semi_finished로 구분
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Production line fetch error:', error);
        return [];
      }
      return (data || []).map(item => ({
        id: item.id,
        workshop_id: item.factory_id,
        name: item.name,
        description: item.description,
        color: item.color,
        created_at: item.created_at,
        updated_at: item.updated_at
      }));
    } catch (error) {
      console.error('Production line fetch exception:', error);
      return [];
    }
  },

  async createProductionLine(lineData: Omit<ProductionLine, 'id' | 'created_at' | 'updated_at'>): Promise<ProductionLine> {
    try {
      const { data, error } = await supabase
        .from('material_masters_2025_10_27_00_54')
        .insert({
          factory_id: lineData.workshop_id,
          name: lineData.name,
          type: 'semi_finished', // 생산라인은 semi_finished로 저장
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
    } catch (error) {
      console.error('Production line creation error:', error);
      throw error;
    }
  },

  // 레이아웃 관리
  async getFactoryLayout(contextId: string): Promise<FactoryLayout | null> {
    try {
      const { data, error } = await supabase
        .from('factory_layouts_2025_10_27_00_54')
        .select('*')
        .eq('factory_id', contextId)
        .order('version', { ascending: false })
        .limit(1)
        .single();
      
      if (error && error.code !== 'PGRST116') {
        console.error('Layout fetch error:', error);
        return null;
      }
      return data ? {
        ...data,
        line_id: data.factory_id
      } : null;
    } catch (error) {
      console.error('Layout fetch exception:', error);
      return null;
    }
  },

  async saveFactoryLayout(contextId: string, layoutData: any): Promise<FactoryLayout> {
    try {
      const currentLayout = await this.getFactoryLayout(contextId);
      const nextVersion = currentLayout ? currentLayout.version + 1 : 1;

      const { data, error } = await supabase
        .from('factory_layouts_2025_10_27_00_54')
        .insert({
          factory_id: contextId,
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
    } catch (error) {
      console.error('Layout save error:', error);
      throw error;
    }
  }
};