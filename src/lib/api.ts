import { supabase } from '@/integrations/supabase/client';
import { 
  Factory, 
  ProcessMaster, 
  MaterialMaster, 
  FactoryLayout,
  ProcessInstance,
  MaterialInstance,
  Connection
} from '@/types/factory';

// Factory API functions
export const factoryApi = {
  // Factories
  async getFactories(): Promise<Factory[]> {
    const { data, error } = await supabase
      .from('factories_2025_10_27_00_54')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async createFactory(name: string, description?: string): Promise<Factory> {
    const { data, error } = await supabase
      .from('factories_2025_10_27_00_54')
      .insert({ name, description })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getFactory(id: string): Promise<Factory | null> {
    const { data, error } = await supabase
      .from('factories_2025_10_27_00_54')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  // Process Masters
  async getProcessMasters(factoryId: string): Promise<ProcessMaster[]> {
    const { data, error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId)
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async createProcessMaster(processData: Omit<ProcessMaster, 'id' | 'created_at' | 'updated_at'>): Promise<ProcessMaster> {
    const { data, error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .insert(processData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateProcessMaster(id: string, updates: Partial<ProcessMaster>): Promise<ProcessMaster> {
    const { data, error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteProcessMaster(id: string): Promise<void> {
    const { error } = await supabase
      .from('process_masters_2025_10_27_00_54')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Material Masters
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

  async updateMaterialMaster(id: string, updates: Partial<MaterialMaster>): Promise<MaterialMaster> {
    const { data, error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteMaterialMaster(id: string): Promise<void> {
    const { error } = await supabase
      .from('material_masters_2025_10_27_00_54')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Factory Layout
  async getFactoryLayout(factoryId: string): Promise<FactoryLayout | null> {
    const { data, error } = await supabase
      .from('factory_layouts_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId)
      .order('version', { ascending: false })
      .limit(1)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error; // PGRST116 is "not found"
    return data;
  },

  async saveFactoryLayout(factoryId: string, layoutData: any): Promise<FactoryLayout> {
    // First, get the current version
    const currentLayout = await this.getFactoryLayout(factoryId);
    const nextVersion = currentLayout ? currentLayout.version + 1 : 1;

    const { data, error } = await supabase
      .from('factory_layouts_2025_10_27_00_54')
      .insert({
        factory_id: factoryId,
        layout_data: layoutData,
        version: nextVersion
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Process Instances
  async getProcessInstances(factoryId: string): Promise<ProcessInstance[]> {
    const { data, error } = await supabase
      .from('process_instances_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId);
    
    if (error) throw error;
    return data || [];
  },

  async createProcessInstance(instanceData: Omit<ProcessInstance, 'id' | 'created_at' | 'updated_at'>): Promise<ProcessInstance> {
    const { data, error } = await supabase
      .from('process_instances_2025_10_27_00_54')
      .insert(instanceData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Material Instances
  async getMaterialInstances(factoryId: string): Promise<MaterialInstance[]> {
    const { data, error } = await supabase
      .from('material_instances_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId);
    
    if (error) throw error;
    return data || [];
  },

  async createMaterialInstance(instanceData: Omit<MaterialInstance, 'id' | 'created_at' | 'updated_at'>): Promise<MaterialInstance> {
    const { data, error } = await supabase
      .from('material_instances_2025_10_27_00_54')
      .insert(instanceData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Connections
  async getConnections(factoryId: string): Promise<Connection[]> {
    const { data, error } = await supabase
      .from('connections_2025_10_27_00_54')
      .select('*')
      .eq('factory_id', factoryId);
    
    if (error) throw error;
    return data || [];
  },

  async createConnection(connectionData: Omit<Connection, 'id' | 'created_at' | 'updated_at'>): Promise<Connection> {
    const { data, error } = await supabase
      .from('connections_2025_10_27_00_54')
      .insert(connectionData)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};