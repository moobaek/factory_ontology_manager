import { supabase } from '@/integrations/supabase/client';
import { 
  SimpleFactory, 
  SimpleWorkshop, 
  SimpleProductionLine, 
  SimpleProcess, 
  SimpleMaterial, 
  SimpleSensor, 
  SimplePLC,
  DEMO_FACTORY 
} from '@/types/simple-factory';

// 딕셔너리 기반 간단한 API
export const dictFactoryApi = {
  // 공장 관리
  async getFactories(): Promise<SimpleFactory[]> {
    try {
      const { data, error } = await supabase
        .from('factories_2025_10_27_00_54')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Factory fetch error:', error);
        // 에러 시 데모 데이터 반환
        return [DEMO_FACTORY];
      }
      
      // 데이터가 없으면 데모 데이터 반환
      if (!data || data.length === 0) {
        return [DEMO_FACTORY];
      }
      
      // 기존 데이터를 SimpleFactory 형태로 변환
      return data.map(factory => ({
        id: factory.id,
        name: factory.name,
        description: factory.description,
        data: factory.data || {
          workshops: {},
          materials: {},
          sensors: {},
          plcs: {}
        },
        created_at: factory.created_at,
        updated_at: factory.updated_at
      }));
    } catch (error) {
      console.error('Factory fetch exception:', error);
      return [DEMO_FACTORY];
    }
  },

  async createFactory(name: string, description?: string): Promise<SimpleFactory> {
    try {
      const newFactory: SimpleFactory = {
        id: `factory-${Date.now()}`,
        name,
        description,
        data: {
          workshops: {},
          materials: {},
          sensors: {},
          plcs: {}
        },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('factories_2025_10_27_00_54')
        .insert({
          name: newFactory.name,
          description: newFactory.description,
          data: newFactory.data
        })
        .select()
        .single();
      
      if (error) {
        console.error('Factory creation error:', error);
        // 에러 시 로컬 데이터 반환
        return newFactory;
      }
      
      return {
        id: data.id,
        name: data.name,
        description: data.description,
        data: data.data || newFactory.data,
        created_at: data.created_at,
        updated_at: data.updated_at
      };
    } catch (error) {
      console.error('Factory creation exception:', error);
      throw error;
    }
  },

  async updateFactory(factory: SimpleFactory): Promise<SimpleFactory> {
    try {
      const { data, error } = await supabase
        .from('factories_2025_10_27_00_54')
        .update({
          name: factory.name,
          description: factory.description,
          data: factory.data,
          updated_at: new Date().toISOString()
        })
        .eq('id', factory.id)
        .select()
        .single();
      
      if (error) {
        console.error('Factory update error:', error);
        // 에러 시 로컬 데이터 반환
        return {
          ...factory,
          updated_at: new Date().toISOString()
        };
      }
      
      return {
        id: data.id,
        name: data.name,
        description: data.description,
        data: data.data,
        created_at: data.created_at,
        updated_at: data.updated_at
      };
    } catch (error) {
      console.error('Factory update exception:', error);
      return {
        ...factory,
        updated_at: new Date().toISOString()
      };
    }
  },

  // 작업장 관리
  async addWorkshop(factoryId: string, workshop: Omit<SimpleWorkshop, 'id'>): Promise<SimpleWorkshop> {
    const newWorkshop: SimpleWorkshop = {
      id: `workshop-${Date.now()}`,
      ...workshop,
      lines: {}
    };

    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory) {
        factory.data.workshops[newWorkshop.id] = newWorkshop;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('Workshop add error:', error);
    }

    return newWorkshop;
  },

  // 생산라인 관리
  async addProductionLine(factoryId: string, workshopId: string, line: Omit<SimpleProductionLine, 'id'>): Promise<SimpleProductionLine> {
    const newLine: SimpleProductionLine = {
      id: `line-${Date.now()}`,
      ...line,
      processes: {}
    };

    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory && factory.data.workshops[workshopId]) {
        factory.data.workshops[workshopId].lines[newLine.id] = newLine;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('Production line add error:', error);
    }

    return newLine;
  },

  // 공정 관리
  async addProcess(factoryId: string, workshopId: string, lineId: string, process: Omit<SimpleProcess, 'id'>): Promise<SimpleProcess> {
    const newProcess: SimpleProcess = {
      id: `process-${Date.now()}`,
      ...process
    };

    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory && factory.data.workshops[workshopId]?.lines[lineId]) {
        factory.data.workshops[workshopId].lines[lineId].processes[newProcess.id] = newProcess;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('Process add error:', error);
    }

    return newProcess;
  },

  // 자재 관리
  async addMaterial(factoryId: string, material: Omit<SimpleMaterial, 'id'>): Promise<SimpleMaterial> {
    const newMaterial: SimpleMaterial = {
      id: `material-${Date.now()}`,
      ...material
    };

    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory) {
        factory.data.materials[newMaterial.id] = newMaterial;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('Material add error:', error);
    }

    return newMaterial;
  },

  // 센서 관리
  async addSensor(factoryId: string, sensor: Omit<SimpleSensor, 'id'>): Promise<SimpleSensor> {
    const newSensor: SimpleSensor = {
      id: `sensor-${Date.now()}`,
      ...sensor
    };

    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory) {
        // sensors 객체가 없으면 생성
        if (!factory.data.sensors) {
          factory.data.sensors = {};
        }
        factory.data.sensors[newSensor.id] = newSensor;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('Sensor add error:', error);
    }

    return newSensor;
  },

  // PLC 관리
  async addPLC(factoryId: string, plc: Omit<SimplePLC, 'id'>): Promise<SimplePLC> {
    const newPLC: SimplePLC = {
      id: `plc-${Date.now()}`,
      ...plc
    };

    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory) {
        // plcs 객체가 없으면 생성
        if (!factory.data.plcs) {
          factory.data.plcs = {};
        }
        factory.data.plcs[newPLC.id] = newPLC;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('PLC add error:', error);
    }

    return newPLC;
  },

  // 레이아웃 관리
  async saveLayout(factoryId: string, workshopId: string, lineId: string, layout: any): Promise<void> {
    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory && factory.data.workshops[workshopId]?.lines[lineId]) {
        factory.data.workshops[workshopId].lines[lineId].layout = layout;
        await this.updateFactory(factory);
      }
    } catch (error) {
      console.error('Layout save error:', error);
    }
  },

  async getLayout(factoryId: string, workshopId: string, lineId: string): Promise<any> {
    try {
      const factories = await this.getFactories();
      const factory = factories.find(f => f.id === factoryId);
      
      if (factory && factory.data.workshops[workshopId]?.lines[lineId]) {
        return factory.data.workshops[workshopId].lines[lineId].layout || null;
      }
    } catch (error) {
      console.error('Layout get error:', error);
    }
    return null;
  }
};