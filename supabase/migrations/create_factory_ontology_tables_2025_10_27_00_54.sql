-- Gamified Factory Ontology Manager Database Schema
-- Create tables for factory management, processes, materials, and layouts

-- Factories table - stores factory information
CREATE TABLE IF NOT EXISTS public.factories_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Process masters table - stores process definitions
CREATE TABLE IF NOT EXISTS public.process_masters_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    factory_id UUID REFERENCES public.factories_2025_10_27_00_54(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    icon VARCHAR(100),
    color VARCHAR(7) DEFAULT '#3B82F6',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Material masters table - stores material definitions
CREATE TABLE IF NOT EXISTS public.material_masters_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    factory_id UUID REFERENCES public.factories_2025_10_27_00_54(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('raw_material', 'semi_finished', 'finished_product')),
    description TEXT,
    icon VARCHAR(100),
    color VARCHAR(7) DEFAULT '#10B981',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Factory layouts table - stores visual layout data
CREATE TABLE IF NOT EXISTS public.factory_layouts_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    factory_id UUID REFERENCES public.factories_2025_10_27_00_54(id) ON DELETE CASCADE,
    layout_data JSONB NOT NULL, -- stores nodes and edges data
    version INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(factory_id, version)
);

-- Process instances table - stores process instances in layouts
CREATE TABLE IF NOT EXISTS public.process_instances_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    factory_id UUID REFERENCES public.factories_2025_10_27_00_54(id) ON DELETE CASCADE,
    process_master_id UUID REFERENCES public.process_masters_2025_10_27_00_54(id) ON DELETE CASCADE,
    instance_name VARCHAR(255),
    position_x FLOAT DEFAULT 0,
    position_y FLOAT DEFAULT 0,
    properties JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Material instances table - stores material instances in layouts
CREATE TABLE IF NOT EXISTS public.material_instances_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    factory_id UUID REFERENCES public.factories_2025_10_27_00_54(id) ON DELETE CASCADE,
    material_master_id UUID REFERENCES public.material_masters_2025_10_27_00_54(id) ON DELETE CASCADE,
    instance_name VARCHAR(255),
    position_x FLOAT DEFAULT 0,
    position_y FLOAT DEFAULT 0,
    properties JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Connections table - stores relationships between instances
CREATE TABLE IF NOT EXISTS public.connections_2025_10_27_00_54 (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    factory_id UUID REFERENCES public.factories_2025_10_27_00_54(id) ON DELETE CASCADE,
    source_id UUID NOT NULL, -- can reference process_instances or material_instances
    target_id UUID NOT NULL, -- can reference process_instances or material_instances
    source_type VARCHAR(20) NOT NULL CHECK (source_type IN ('process', 'material')),
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('process', 'material')),
    quantity FLOAT DEFAULT 1.0,
    properties JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_process_masters_factory_id ON public.process_masters_2025_10_27_00_54(factory_id);
CREATE INDEX IF NOT EXISTS idx_material_masters_factory_id ON public.material_masters_2025_10_27_00_54(factory_id);
CREATE INDEX IF NOT EXISTS idx_factory_layouts_factory_id ON public.factory_layouts_2025_10_27_00_54(factory_id);
CREATE INDEX IF NOT EXISTS idx_process_instances_factory_id ON public.process_instances_2025_10_27_00_54(factory_id);
CREATE INDEX IF NOT EXISTS idx_material_instances_factory_id ON public.material_instances_2025_10_27_00_54(factory_id);
CREATE INDEX IF NOT EXISTS idx_connections_factory_id ON public.connections_2025_10_27_00_54(factory_id);

-- Enable Row Level Security (RLS) - since no authentication, allow all operations
ALTER TABLE public.factories_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.process_masters_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_masters_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.factory_layouts_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.process_instances_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.material_instances_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections_2025_10_27_00_54 ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (no authentication required)
CREATE POLICY "Allow all operations on factories" ON public.factories_2025_10_27_00_54 FOR ALL USING (true);
CREATE POLICY "Allow all operations on process_masters" ON public.process_masters_2025_10_27_00_54 FOR ALL USING (true);
CREATE POLICY "Allow all operations on material_masters" ON public.material_masters_2025_10_27_00_54 FOR ALL USING (true);
CREATE POLICY "Allow all operations on factory_layouts" ON public.factory_layouts_2025_10_27_00_54 FOR ALL USING (true);
CREATE POLICY "Allow all operations on process_instances" ON public.process_instances_2025_10_27_00_54 FOR ALL USING (true);
CREATE POLICY "Allow all operations on material_instances" ON public.material_instances_2025_10_27_00_54 FOR ALL USING (true);
CREATE POLICY "Allow all operations on connections" ON public.connections_2025_10_27_00_54 FOR ALL USING (true);

-- Insert sample data for demonstration
INSERT INTO public.factories_2025_10_27_00_54 (name, description) VALUES 
('Demo Factory 1', 'Sample factory for demonstration'),
('Demo Factory 2', 'Another sample factory');

-- Get the factory IDs for sample data
DO $$
DECLARE
    factory1_id UUID;
    factory2_id UUID;
BEGIN
    SELECT id INTO factory1_id FROM public.factories_2025_10_27_00_54 WHERE name = 'Demo Factory 1' LIMIT 1;
    SELECT id INTO factory2_id FROM public.factories_2025_10_27_00_54 WHERE name = 'Demo Factory 2' LIMIT 1;
    
    -- Insert sample process masters
    INSERT INTO public.process_masters_2025_10_27_00_54 (factory_id, name, description, color) VALUES 
    (factory1_id, 'Cutting', 'Material cutting process', '#EF4444'),
    (factory1_id, 'Assembly', 'Component assembly process', '#3B82F6'),
    (factory1_id, 'Quality Check', 'Quality inspection process', '#10B981'),
    (factory2_id, 'Mixing', 'Material mixing process', '#F59E0B'),
    (factory2_id, 'Packaging', 'Product packaging process', '#8B5CF6');
    
    -- Insert sample material masters
    INSERT INTO public.material_masters_2025_10_27_00_54 (factory_id, name, type, description, color) VALUES 
    (factory1_id, 'Steel Sheet', 'raw_material', 'Raw steel material', '#6B7280'),
    (factory1_id, 'Cut Parts', 'semi_finished', 'Cut steel parts', '#F59E0B'),
    (factory1_id, 'Final Product', 'finished_product', 'Assembled final product', '#10B981'),
    (factory2_id, 'Chemical A', 'raw_material', 'Chemical component A', '#EF4444'),
    (factory2_id, 'Mixed Solution', 'semi_finished', 'Mixed chemical solution', '#3B82F6'),
    (factory2_id, 'Packaged Product', 'finished_product', 'Final packaged product', '#10B981');
END $$;