import React, { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuTrigger } from '@/components/ui/context-menu';
import { useToast } from '@/hooks/use-toast';
import { 
  CurrentContext,
  ProcessMaster, 
  MaterialMaster,
  SensorMaster,
  PLCMaster
} from '@/types/hierarchical-factory';
import { hierarchicalFactoryApi } from '@/lib/hierarchical-api';
import { simpleFactoryApi } from '@/lib/simple-api';
import { MasterDataModal } from '@/components/MasterDataModal';
import { 
  Save, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Eye, 
  Code, 
  Loader2,
  Package,
  Cog,
  Map,
  Plus,
  ArrowRight,
  ArrowLeft,
  Trash2,
  Edit,
  Move,
  Link,
  MousePointer,
  PlusCircle,
  Settings,
  Home,
  ChevronRight,
  Cpu,
  Zap as ZapIcon,
  Activity
} from 'lucide-react';

// 공정 중심의 새로운 데이터 구조
interface ProcessNode {
  id: string;
  processId: string;
  processName: string;
  processColor: string;
  position: { x: number; y: number };
  estimatedDuration?: number; // 예상 소요시간 (분)
  inputs: MaterialConnection[];
  outputs: MaterialConnection[];
}

interface MaterialConnection {
  id: string;
  materialId: string;
  materialName: string;
  materialColor: string;
  materialType: 'raw_material' | 'semi_finished' | 'finished_product';
  quantity: number;
}

interface ProcessConnection {
  id: string;
  sourceProcessId: string;
  targetProcessId: string;
  materialId: string;
  materialName: string;
  quantity: number;
}

interface MaterialModalData {
  isOpen: boolean;
  processId?: string;
  type?: 'input' | 'output';
  editingConnection?: MaterialConnection;
  onConfirm?: (materialId: string, quantity: number) => void;
}

interface QuantityEditModalData {
  isOpen: boolean;
  connectionId?: string;
  processId?: string;
  type?: 'input' | 'output';
  currentQuantity?: number;
  onConfirm?: (quantity: number) => void;
}

type CanvasMode = 'select' | 'move' | 'connect';

interface HierarchicalFactoryCanvasProps {
  context: CurrentContext;
  onBackToManager: () => void;
}

export const HierarchicalFactoryCanvas: React.FC<HierarchicalFactoryCanvasProps> = ({
  context,
  onBackToManager
}) => {
  const canvasRef = useRef<SVGSVGElement>(null);
  const [processNodes, setProcessNodes] = useState<ProcessNode[]>([]);
  const [processConnections, setProcessConnections] = useState<ProcessConnection[]>([]);
  const [processes, setProcesses] = useState<ProcessMaster[]>([]);
  const [materials, setMaterials] = useState<MaterialMaster[]>([]);
  const [sensors, setSensors] = useState<SensorMaster[]>([]);
  const [plcs, setPLCs] = useState<PLCMaster[]>([]);
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'visual' | 'code'>('visual');
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('select');
  const [codeContent, setCodeContent] = useState('');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  
  // 드래그 관련 상태
  const [isDragging, setIsDragging] = useState(false);
  const [draggedProcessId, setDraggedProcessId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  
  // 연결 관련 상태
  const [connectionStart, setConnectionStart] = useState<string | null>(null);
  
  const [materialModal, setMaterialModal] = useState<MaterialModalData>({ isOpen: false });
  const [quantityEditModal, setQuantityEditModal] = useState<QuantityEditModalData>({ isOpen: false });
  const [isMasterDataModalOpen, setIsMasterDataModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const { toast } = useToast();

  // Load data on mount
  useEffect(() => {
    if (context.line) {
      loadData();
    }
  }, [context.line]);

  // Update code content when process nodes change
  useEffect(() => {
    if (viewMode === 'code') {
      setCodeContent(JSON.stringify({
        processNodes,
        processConnections
      }, null, 2));
    }
  }, [processNodes, processConnections, viewMode]);

  const loadData = async () => {
    if (!context.line || !context.factory) return;
    
    try {
      setIsLoading(true);
      
      // Load processes, materials, sensors, PLCs, and layout
      const [processData, materialData, sensorData, plcData, layoutData] = await Promise.all([
        simpleFactoryApi.getProcessMasters(context.line?.id || context.workshop?.id || context.factory?.id || ''),
        simpleFactoryApi.getMaterialMasters(context.factory.id),
        simpleFactoryApi.getSensorMasters(context.factory.id),
        simpleFactoryApi.getPLCMasters(context.factory.id),
        simpleFactoryApi.getFactoryLayout(context.line?.id || context.workshop?.id || context.factory?.id || '')
      ]);
      
      setProcesses(processData);
      setMaterials(materialData);
      setSensors(sensorData);
      setPLCs(plcData);
      
      if (layoutData && layoutData.layout_data) {
        setProcessNodes(layoutData.layout_data.processNodes || []);
        setProcessConnections(layoutData.layout_data.processConnections || []);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      toast({
        title: '알림',
        description: '데이터를 불러오는데 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveFactoryLayout = async () => {
    const contextId = context.line?.id || context.workshop?.id || context.factory?.id;
    if (!contextId) return;
    
    try {
      setIsSaving(true);
      await simpleFactoryApi.saveFactoryLayout(contextId, {
        processNodes,
        processConnections
      });
      toast({
        title: '성공',
        description: '레이아웃이 저장되었습니다.',
      });
    } catch (error) {
      console.error('Failed to save factory layout:', error);
      toast({
        title: '오류',
        description: '레이아웃 저장에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleProcessDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      if (data.type !== 'process') return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = (e.clientX - rect.left - pan.x) / zoom;
      const y = (e.clientY - rect.top - pan.y) / zoom;

      const process = processes.find(p => p.id === data.processId);
      if (!process) return;

      const newProcessNode: ProcessNode = {
        id: `process_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        processId: process.id,
        processName: process.name,
        processColor: process.color,
        position: { x, y },
        inputs: [],
        outputs: []
      };

      setProcessNodes(prev => [...prev, newProcessNode]);
      
      toast({
        title: '성공',
        description: `${process.name} 공정이 추가되었습니다.`,
      });
    } catch (error) {
      console.error('Failed to handle process drop:', error);
      toast({
        title: '오류',
        description: '공정 추가에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  // 마우스 이벤트 핸들러들
  const handleMouseDown = (e: React.MouseEvent, processId: string) => {
    e.stopPropagation();
    
    if (canvasMode === 'connect') {
      handleConnectionClick(processId);
      return;
    }

    if (canvasMode === 'select') {
      setSelectedProcessId(selectedProcessId === processId ? null : processId);
      return;
    }

    if (canvasMode === 'move') {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const processNode = processNodes.find(p => p.id === processId);
      if (!processNode) return;

      const mouseX = (e.clientX - rect.left - pan.x) / zoom;
      const mouseY = (e.clientY - rect.top - pan.y) / zoom;

      setIsDragging(true);
      setDraggedProcessId(processId);
      setDragOffset({
        x: mouseX - processNode.position.x,
        y: mouseY - processNode.position.y
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !draggedProcessId || canvasMode !== 'move') return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = (e.clientX - rect.left - pan.x) / zoom;
    const mouseY = (e.clientY - rect.top - pan.y) / zoom;

    const newX = mouseX - dragOffset.x;
    const newY = mouseY - dragOffset.y;

    setProcessNodes(prev => prev.map(node => 
      node.id === draggedProcessId
        ? { ...node, position: { x: newX, y: newY } }
        : node
    ));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDraggedProcessId(null);
    setDragOffset({ x: 0, y: 0 });
  };

  const handleConnectionClick = (processId: string) => {
    if (!connectionStart) {
      setConnectionStart(processId);
      toast({
        title: '연결 시작',
        description: '연결할 대상 공정을 클릭하세요.',
      });
    } else if (connectionStart !== processId) {
      // Show material selection modal for process connection
      setMaterialModal({
        isOpen: true,
        onConfirm: (materialId: string, quantity: number) => {
          const material = materials.find(m => m.id === materialId);
          if (!material) return;

          const newConnection: ProcessConnection = {
            id: `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            sourceProcessId: connectionStart,
            targetProcessId: processId,
            materialId,
            materialName: material.name,
            quantity
          };
          
          setProcessConnections(prev => [...prev, newConnection]);
          setConnectionStart(null);
          
          toast({
            title: '연결 완료',
            description: `공정이 ${material.name}으로 연결되었습니다.`,
          });
        }
      });
    } else {
      // 같은 공정을 다시 클릭한 경우 연결 취소
      setConnectionStart(null);
      toast({
        title: '연결 취소',
        description: '연결이 취소되었습니다.',
      });
    }
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === canvasRef.current || (e.target as Element).tagName === 'rect') {
      setSelectedProcessId(null);
      if (canvasMode === 'connect') {
        setConnectionStart(null);
      }
    }
  };

  const handleAddMaterial = (processId: string, type: 'input' | 'output') => {
    setMaterialModal({
      isOpen: true,
      processId,
      type,
      onConfirm: (materialId: string, quantity: number) => {
        const material = materials.find(m => m.id === materialId);
        if (!material) return;

        const newConnection: MaterialConnection = {
          id: `mat_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          materialId: material.id,
          materialName: material.name,
          materialColor: material.color,
          materialType: material.type,
          quantity
        };

        setProcessNodes(prev => prev.map(node => 
          node.id === processId
            ? {
                ...node,
                [type === 'input' ? 'inputs' : 'outputs']: [
                  ...node[type === 'input' ? 'inputs' : 'outputs'],
                  newConnection
                ]
              }
            : node
        ));
      }
    });
  };

  const handleEditMaterialQuantity = (processId: string, connectionId: string, type: 'input' | 'output', currentQuantity: number) => {
    setQuantityEditModal({
      isOpen: true,
      connectionId,
      processId,
      type,
      currentQuantity,
      onConfirm: (quantity: number) => {
        setProcessNodes(prev => prev.map(node => 
          node.id === processId
            ? {
                ...node,
                [type === 'input' ? 'inputs' : 'outputs']: node[type === 'input' ? 'inputs' : 'outputs'].map(conn =>
                  conn.id === connectionId ? { ...conn, quantity } : conn
                )
              }
            : node
        ));
      }
    });
  };

  const handleRemoveMaterial = (processId: string, connectionId: string, type: 'input' | 'output') => {
    setProcessNodes(prev => prev.map(node => 
      node.id === processId
        ? {
            ...node,
            [type === 'input' ? 'inputs' : 'outputs']: node[type === 'input' ? 'inputs' : 'outputs'].filter(
              conn => conn.id !== connectionId
            )
          }
        : node
    ));
  };

  const handleRemoveProcess = (processId: string) => {
    setProcessNodes(prev => prev.filter(node => node.id !== processId));
    setProcessConnections(prev => prev.filter(conn => 
      conn.sourceProcessId !== processId && conn.targetProcessId !== processId
    ));
    if (selectedProcessId === processId) {
      setSelectedProcessId(null);
    }
  };

  const handleRemoveProcessConnection = (connectionId: string) => {
    setProcessConnections(prev => prev.filter(conn => conn.id !== connectionId));
  };

  const handleZoom = (delta: number) => {
    setZoom(prev => Math.max(0.1, Math.min(3, prev + delta)));
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedProcessId(null);
    setCanvasMode('select');
    setConnectionStart(null);
  };

  const handleCodeApply = () => {
    try {
      const parsed = JSON.parse(codeContent);
      if (parsed.processNodes && parsed.processConnections) {
        setProcessNodes(parsed.processNodes);
        setProcessConnections(parsed.processConnections);
        toast({
          title: '성공',
          description: '코드가 캔버스에 적용되었습니다.',
        });
      }
    } catch (error) {
      toast({
        title: '오류',
        description: '잘못된 JSON 형식입니다.',
        variant: 'destructive',
      });
    }
  };

  const handleMasterDataAdded = () => {
    loadData(); // Reload all data
  };

  const getMaterialTypeColor = (type: string) => {
    switch (type) {
      case 'raw_material': return 'bg-amber-500';
      case 'semi_finished': return 'bg-blue-500';
      case 'finished_product': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getMaterialTypeLabel = (type: string) => {
    switch (type) {
      case 'raw_material': return '원자재';
      case 'semi_finished': return '반제품';
      case 'finished_product': return '완제품';
      default: return '';
    }
  };

  const getModeIcon = (mode: CanvasMode) => {
    switch (mode) {
      case 'select': return MousePointer;
      case 'move': return Move;
      case 'connect': return Link;
    }
  };

  const getModeLabel = (mode: CanvasMode) => {
    switch (mode) {
      case 'select': return '선택';
      case 'move': return '이동';
      case 'connect': return '연결';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>데이터를 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      {/* Left Sidebar - Process Toolbox */}
      <div className="w-80 bg-card border-r border-border overflow-y-auto">
        <div className="p-4">
          {/* Breadcrumb */}
          <div className="flex items-center space-x-2 mb-4 p-2 bg-secondary/20 rounded-lg">
            <Home className="h-4 w-4" />
            {context.breadcrumbs.map((item, index) => (
              <React.Fragment key={item.id}>
                {index > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                <span className="text-xs font-medium">{item.name}</span>
              </React.Fragment>
            ))}
          </div>

          <h2 className="text-lg font-semibold mb-4">공정 도구상자</h2>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground mb-2">
                공정 노드 ({processes.length})
              </h3>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsMasterDataModalOpen(true)}
              >
                <Plus className="h-3 w-3 mr-1" />
                추가
              </Button>
            </div>
            {processes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                공정을 추가해주세요.
              </p>
            ) : (
              <ScrollArea className="h-64">
                {processes.map((process) => (
                  <div
                    key={process.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('application/json', JSON.stringify({ 
                        type: 'process', 
                        processId: process.id 
                      }));
                    }}
                    className="flex items-center space-x-2 p-3 border rounded cursor-move hover:bg-secondary/50 mb-2"
                  >
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: process.color }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-1">
                        <Cog className="h-3 w-3" />
                        <span className="text-sm font-medium">{process.name}</span>
                      </div>
                      {process.description && (
                        <p className="text-xs text-muted-foreground">
                          {process.description}
                        </p>
                      )}
                      {process.estimated_duration_minutes && (
                        <p className="text-xs text-blue-600">
                          예상 소요시간: {process.estimated_duration_minutes}분
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </ScrollArea>
            )}
          </div>

          {/* Materials Section */}
          <div className="space-y-2 mt-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              자재 목록 ({materials.length})
            </h3>
            {materials.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                자재를 추가해주세요.
              </p>
            ) : (
              <ScrollArea className="h-32">
                {materials.map((material) => (
                  <div
                    key={material.id}
                    className="flex items-center space-x-2 p-2 border rounded mb-1"
                  >
                    <div
                      className="w-3 h-3 rounded"
                      style={{ backgroundColor: material.color }}
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-1">
                        <Package className="h-3 w-3" />
                        <span className="text-xs font-medium">{material.name}</span>
                      </div>
                      {material.unit && (
                        <p className="text-xs text-muted-foreground">
                          단위: {material.unit}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </ScrollArea>
            )}
          </div>

          {/* Sensors Section */}
          <div className="space-y-2 mt-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              센서 목록 ({sensors.length})
            </h3>
            {sensors.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                센서를 추가해주세요.
              </p>
            ) : (
              <ScrollArea className="h-32">
                {sensors.map((sensor) => (
                  <div
                    key={sensor.id}
                    className="flex items-center space-x-2 p-2 border rounded mb-1"
                  >
                    <Activity className="h-3 w-3 text-orange-500" />
                    <div className="flex-1">
                      <span className="text-xs font-medium">{sensor.name}</span>
                      <p className="text-xs text-muted-foreground">
                        {sensor.type} | {sensor.manufacturer}
                      </p>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            )}
          </div>

          {/* PLCs Section */}
          <div className="space-y-2 mt-4">
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              PLC 목록 ({plcs.length})
            </h3>
            {plcs.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                PLC를 추가해주세요.
              </p>
            ) : (
              <ScrollArea className="h-32">
                {plcs.map((plc) => (
                  <div
                    key={plc.id}
                    className="flex items-center space-x-2 p-2 border rounded mb-1"
                  >
                    <Cpu className="h-3 w-3 text-purple-500" />
                    <div className="flex-1">
                      <span className="text-xs font-medium">{plc.name}</span>
                      <p className="text-xs text-muted-foreground">
                        {plc.type} | I/O: {plc.io_points}
                      </p>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            )}
          </div>

          {/* Mode Status */}
          <div className="mt-4 p-3 border rounded-lg bg-secondary/20">
            <div className="flex items-center space-x-2 mb-2">
              {React.createElement(getModeIcon(canvasMode), { className: "h-4 w-4" })}
              <span className="text-sm font-medium">현재 모드: {getModeLabel(canvasMode)}</span>
            </div>
            {canvasMode === 'connect' && connectionStart && (
              <p className="text-xs text-muted-foreground">
                대상 공정을 클릭하여 연결하세요
              </p>
            )}
          </div>

          {/* Selected Process Details */}
          {selectedProcessId && (
            <div className="mt-4 p-3 border rounded-lg bg-secondary/20">
              <h3 className="text-sm font-medium mb-3">선택된 공정</h3>
              {(() => {
                const selectedProcess = processNodes.find(p => p.id === selectedProcessId);
                if (!selectedProcess) return null;
                
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div
                          className="w-3 h-3 rounded"
                          style={{ backgroundColor: selectedProcess.processColor }}
                        />
                        <span className="text-sm font-medium">{selectedProcess.processName}</span>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveProcess(selectedProcessId)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    
                    {/* Inputs */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-muted-foreground">입력 자재</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAddMaterial(selectedProcessId, 'input')}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="space-y-1">
                        {selectedProcess.inputs.map((input) => (
                          <div key={input.id} className="flex items-center justify-between text-xs p-2 bg-background rounded">
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-2 h-2 rounded"
                                style={{ backgroundColor: input.materialColor }}
                              />
                              <span>{input.materialName}</span>
                              <Badge 
                                className={`text-xs ${getMaterialTypeColor(input.materialType)} text-white cursor-pointer`}
                                onClick={() => handleEditMaterialQuantity(selectedProcessId, input.id, 'input', input.quantity)}
                              >
                                {input.quantity}
                              </Badge>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemoveMaterial(selectedProcessId, input.id, 'input')}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {/* Outputs */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-muted-foreground">출력 자재</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAddMaterial(selectedProcessId, 'output')}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="space-y-1">
                        {selectedProcess.outputs.map((output) => (
                          <div key={output.id} className="flex items-center justify-between text-xs p-2 bg-background rounded">
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-2 h-2 rounded"
                                style={{ backgroundColor: output.materialColor }}
                              />
                              <span>{output.materialName}</span>
                              <Badge 
                                className={`text-xs ${getMaterialTypeColor(output.materialType)} text-white cursor-pointer`}
                                onClick={() => handleEditMaterialQuantity(selectedProcessId, output.id, 'output', output.quantity)}
                              >
                                {output.quantity}
                              </Badge>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleRemoveMaterial(selectedProcessId, output.id, 'output')}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* Process Connections */}
          {processConnections.length > 0 && (
            <div className="mt-4 p-3 border rounded-lg bg-secondary/20">
              <h3 className="text-sm font-medium mb-3">공정 연결</h3>
              <div className="space-y-2">
                {processConnections.map((connection) => {
                  const sourceProcess = processNodes.find(p => p.id === connection.sourceProcessId);
                  const targetProcess = processNodes.find(p => p.id === connection.targetProcessId);
                  
                  return (
                    <div key={connection.id} className="flex items-center justify-between text-xs p-2 bg-background rounded">
                      <div className="flex-1">
                        <div className="flex items-center space-x-1">
                          <span>{sourceProcess?.processName}</span>
                          <ArrowRight className="h-3 w-3" />
                          <span>{targetProcess?.processName}</span>
                        </div>
                        <div className="text-muted-foreground">
                          {connection.materialName} ({connection.quantity})
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveProcessConnection(connection.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="factory-toolbar border-b border-border p-2 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              variant="outline"
              onClick={onBackToManager}
            >
              ← 공장 관리
            </Button>
            <div className="h-4 w-px bg-border" />
            <Button
              size="sm"
              variant={viewMode === 'visual' ? 'default' : 'outline'}
              onClick={() => setViewMode('visual')}
            >
              <Eye className="h-4 w-4 mr-1" />
              비주얼
            </Button>
            <Button
              size="sm"
              variant={viewMode === 'code' ? 'default' : 'outline'}
              onClick={() => setViewMode('code')}
            >
              <Code className="h-4 w-4 mr-1" />
              코드
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            {viewMode === 'visual' && (
              <>
                {/* Mode Selection */}
                <div className="flex items-center space-x-1 border rounded-md p-1">
                  {(['select', 'move', 'connect'] as CanvasMode[]).map((mode) => {
                    const Icon = getModeIcon(mode);
                    return (
                      <Button
                        key={mode}
                        size="sm"
                        variant={canvasMode === mode ? 'default' : 'ghost'}
                        onClick={() => {
                          setCanvasMode(mode);
                          setConnectionStart(null);
                        }}
                        className="h-8 w-8 p-0"
                      >
                        <Icon className="h-4 w-4" />
                      </Button>
                    );
                  })}
                </div>
                <div className="h-4 w-px bg-border" />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleZoom(0.1)}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleZoom(-0.1)}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleReset}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </>
            )}
            <Button
              size="sm"
              onClick={saveFactoryLayout}
              disabled={isSaving}
            >
              {isSaving ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1" />
              )}
              저장
            </Button>
          </div>
        </div>

        {/* Canvas Content */}
        <div className="flex-1 relative overflow-hidden">
          {viewMode === 'visual' ? (
            <svg
              ref={canvasRef}
              className={`factory-canvas w-full h-full ${
                canvasMode === 'move' ? 'cursor-move' : 
                canvasMode === 'connect' ? 'cursor-crosshair' : 
                'cursor-default'
              }`}
              onDrop={handleProcessDrop}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={handleCanvasClick}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
            >
              {/* Grid Pattern */}
              <defs>
                <pattern
                  id="grid"
                  width={20 * zoom}
                  height={20 * zoom}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d={`M ${20 * zoom} 0 L 0 0 0 ${20 * zoom}`}
                    fill="none"
                    stroke="hsl(var(--factory-grid-line))"
                    strokeWidth="1"
                  />
                </pattern>
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="7"
                  refX="9"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 10 3.5, 0 7"
                    fill="hsl(var(--factory-connection))"
                  />
                </marker>
              </defs>
              
              <rect width="100%" height="100%" fill="url(#grid)" />
              
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Render Process Connections */}
                {processConnections.map((connection) => {
                  const sourceProcess = processNodes.find(p => p.id === connection.sourceProcessId);
                  const targetProcess = processNodes.find(p => p.id === connection.targetProcessId);
                  
                  if (!sourceProcess || !targetProcess) return null;
                  
                  return (
                    <g key={connection.id}>
                      <line
                        x1={sourceProcess.position.x + 75}
                        y1={sourceProcess.position.y + 40}
                        x2={targetProcess.position.x + 75}
                        y2={targetProcess.position.y + 40}
                        className="factory-connection"
                        strokeWidth="3"
                      />
                      <text
                        x={(sourceProcess.position.x + targetProcess.position.x) / 2 + 75}
                        y={(sourceProcess.position.y + targetProcess.position.y) / 2 + 30}
                        fill="hsl(var(--foreground))"
                        fontSize="12"
                        textAnchor="middle"
                        className="pointer-events-none font-medium"
                      >
                        {connection.materialName} ({connection.quantity})
                      </text>
                    </g>
                  );
                })}
                
                {/* Render Process Nodes */}
                {processNodes.map((processNode) => (
                  <ContextMenu key={processNode.id}>
                    <ContextMenuTrigger>
                      <g
                        transform={`translate(${processNode.position.x}, ${processNode.position.y})`}
                        className="cursor-pointer"
                        onMouseDown={(e) => handleMouseDown(e, processNode.id)}
                      >
                        {/* Main Process Rectangle */}
                        <rect
                          width="150"
                          height="80"
                          rx="8"
                          fill={processNode.processColor}
                          stroke={selectedProcessId === processNode.id ? 'hsl(var(--factory-selection))' : 
                                 connectionStart === processNode.id ? 'hsl(var(--accent))' : 'transparent'}
                          strokeWidth="3"
                          className="factory-node"
                        />
                        
                        {/* Process Icon and Name */}
                        <Cog
                          x="10"
                          y="10"
                          width="16"
                          height="16"
                          className="fill-white/70"
                        />
                        <text
                          x="75"
                          y="25"
                          fill="white"
                          fontSize="14"
                          textAnchor="middle"
                          dominantBaseline="middle"
                          className="pointer-events-none font-medium"
                        >
                          {processNode.processName}
                        </text>
                        
                        {/* Input Materials (Left side) */}
                        {processNode.inputs.map((input, index) => (
                          <g key={input.id}>
                            <rect
                              x="-30"
                              y={15 + index * 20}
                              width="25"
                              height="15"
                              rx="3"
                              fill={input.materialColor}
                              className="factory-node cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditMaterialQuantity(processNode.id, input.id, 'input', input.quantity);
                              }}
                            />
                            <text
                              x="-17"
                              y={22 + index * 20}
                              fill="white"
                              fontSize="8"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="pointer-events-none"
                            >
                              {input.quantity}
                            </text>
                            <line
                              x1="-5"
                              y1={22 + index * 20}
                              x2="0"
                              y2={22 + index * 20}
                              stroke="hsl(var(--factory-connection))"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          </g>
                        ))}
                        
                        {/* Output Materials (Right side) */}
                        {processNode.outputs.map((output, index) => (
                          <g key={output.id}>
                            <rect
                              x="155"
                              y={15 + index * 20}
                              width="25"
                              height="15"
                              rx="3"
                              fill={output.materialColor}
                              className="factory-node cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleEditMaterialQuantity(processNode.id, output.id, 'output', output.quantity);
                              }}
                            />
                            <text
                              x="167"
                              y={22 + index * 20}
                              fill="white"
                              fontSize="8"
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className="pointer-events-none"
                            >
                              {output.quantity}
                            </text>
                            <line
                              x1="150"
                              y1={22 + index * 20}
                              x2="155"
                              y2={22 + index * 20}
                              stroke="hsl(var(--factory-connection))"
                              strokeWidth="2"
                              markerEnd="url(#arrowhead)"
                            />
                          </g>
                        ))}
                      </g>
                    </ContextMenuTrigger>
                    <ContextMenuContent>
                      <ContextMenuItem onClick={() => setSelectedProcessId(processNode.id)}>
                        <Settings className="h-4 w-4 mr-2" />
                        선택
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => handleAddMaterial(processNode.id, 'input')}>
                        <PlusCircle className="h-4 w-4 mr-2" />
                        입력 자재 추가
                      </ContextMenuItem>
                      <ContextMenuItem onClick={() => handleAddMaterial(processNode.id, 'output')}>
                        <PlusCircle className="h-4 w-4 mr-2" />
                        출력 자재 추가
                      </ContextMenuItem>
                      <ContextMenuItem 
                        onClick={() => handleRemoveProcess(processNode.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        공정 삭제
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                ))}
              </g>
            </svg>
          ) : (
            <div className="p-4 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">JSON 편집기</h3>
                <div className="flex space-x-2">
                  <Button variant="outline" onClick={() => setViewMode('visual')}>
                    비주얼로 돌아가기
                  </Button>
                  <Button onClick={handleCodeApply}>
                    캔버스에 적용
                  </Button>
                </div>
              </div>
              <Textarea
                value={codeContent}
                onChange={(e) => setCodeContent(e.target.value)}
                className="flex-1 font-mono text-sm"
                placeholder="JSON 형식으로 공정 노드와 연결을 편집하세요..."
              />
              <div className="mt-2 text-xs text-muted-foreground">
                팁: 위치 변경, 연결 수정 등을 JSON으로 직접 편집할 수 있습니다.
              </div>
            </div>
          )}
        </div>

        {/* Mini Map */}
        {viewMode === 'visual' && processNodes.length > 0 && (
          <div className="absolute bottom-4 right-4 w-48 h-32 bg-card border border-border rounded-lg p-2">
            <div className="flex items-center space-x-1 mb-2">
              <Map className="h-3 w-3" />
              <span className="text-xs font-medium">미니맵</span>
            </div>
            <svg className="w-full h-full bg-background rounded">
              {processNodes.map((processNode) => (
                <rect
                  key={processNode.id}
                  x={processNode.position.x * 0.1}
                  y={processNode.position.y * 0.1}
                  width="12"
                  height="6"
                  fill={processNode.processColor}
                  rx="1"
                />
              ))}
            </svg>
          </div>
        )}
      </div>

      {/* Material Selection Modal */}
      <Dialog open={materialModal.isOpen} onOpenChange={() => setMaterialModal({ isOpen: false })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {materialModal.type === 'input' ? '입력' : '출력'} 자재 추가
            </DialogTitle>
          </DialogHeader>
          <MaterialSelectionForm
            materials={materials}
            onConfirm={(materialId, quantity) => {
              materialModal.onConfirm?.(materialId, quantity);
              setMaterialModal({ isOpen: false });
            }}
            onCancel={() => setMaterialModal({ isOpen: false })}
          />
        </DialogContent>
      </Dialog>

      {/* Quantity Edit Modal */}
      <Dialog open={quantityEditModal.isOpen} onOpenChange={() => setQuantityEditModal({ isOpen: false })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>수량 수정</DialogTitle>
          </DialogHeader>
          <QuantityEditForm
            currentQuantity={quantityEditModal.currentQuantity || 1}
            onConfirm={(quantity) => {
              quantityEditModal.onConfirm?.(quantity);
              setQuantityEditModal({ isOpen: false });
            }}
            onCancel={() => setQuantityEditModal({ isOpen: false })}
          />
        </DialogContent>
      </Dialog>

      {/* Master Data Modal */}
      <MasterDataModal
        isOpen={isMasterDataModalOpen}
        onClose={() => setIsMasterDataModalOpen(false)}
        factoryId={context.factory?.id || ''}
        lineId={context.line?.id}
        onDataAdded={handleMasterDataAdded}
      />
    </div>
  );
};

// Material Selection Form Component
interface MaterialSelectionFormProps {
  materials: MaterialMaster[];
  onConfirm: (materialId: string, quantity: number) => void;
  onCancel: () => void;
}

const MaterialSelectionForm: React.FC<MaterialSelectionFormProps> = ({
  materials,
  onConfirm,
  onCancel
}) => {
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('1');

  const handleConfirm = () => {
    const numQuantity = parseFloat(quantity);
    if (selectedMaterialId && !isNaN(numQuantity) && numQuantity > 0) {
      onConfirm(selectedMaterialId, numQuantity);
    }
  };

  const getMaterialTypeLabel = (type: string) => {
    switch (type) {
      case 'raw_material': return '원자재';
      case 'semi_finished': return '반제품';
      case 'finished_product': return '완제품';
      default: return '';
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="material-select">자재 선택</Label>
        <Select value={selectedMaterialId} onValueChange={setSelectedMaterialId}>
          <SelectTrigger>
            <SelectValue placeholder="자재를 선택하세요" />
          </SelectTrigger>
          <SelectContent>
            {materials.map((material) => (
              <SelectItem key={material.id} value={material.id}>
                <div className="flex items-center space-x-2">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: material.color }}
                  />
                  <span>{material.name}</span>
                  <Badge className="text-xs">
                    {getMaterialTypeLabel(material.type)}
                  </Badge>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="quantity">수량</Label>
        <Input
          id="quantity"
          type="number"
          min="0.1"
          step="0.1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="수량을 입력하세요"
        />
      </div>
      <div className="flex justify-end space-x-2">
        <Button variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button onClick={handleConfirm} disabled={!selectedMaterialId}>
          확인
        </Button>
      </div>
    </div>
  );
};

// Quantity Edit Form Component
interface QuantityEditFormProps {
  currentQuantity: number;
  onConfirm: (quantity: number) => void;
  onCancel: () => void;
}

const QuantityEditForm: React.FC<QuantityEditFormProps> = ({
  currentQuantity,
  onConfirm,
  onCancel
}) => {
  const [quantity, setQuantity] = useState<string>(currentQuantity.toString());

  const handleConfirm = () => {
    const numQuantity = parseFloat(quantity);
    if (!isNaN(numQuantity) && numQuantity > 0) {
      onConfirm(numQuantity);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="quantity">수량</Label>
        <Input
          id="quantity"
          type="number"
          min="0.1"
          step="0.1"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="수량을 입력하세요"
          autoFocus
        />
      </div>
      <div className="flex justify-end space-x-2">
        <Button variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button onClick={handleConfirm}>
          확인
        </Button>
      </div>
    </div>
  );
};