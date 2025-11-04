import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { 
  Factory, 
  ProcessMaster, 
  MaterialMaster, 
  CanvasNode, 
  CanvasEdge, 
  CanvasState,
  ViewMode,
  QuantityModalData
} from '@/types/factory';
import { factoryApi } from '@/lib/api';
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
  ArrowLeft
} from 'lucide-react';
import { QuantityModal } from './QuantityModal';

interface ProcessWithMaterials extends CanvasNode {
  inputs: { materialId: string; materialName: string; quantity: number; color: string }[];
  outputs: { materialId: string; materialName: string; quantity: number; color: string }[];
}

interface MaterialConnectionModalData {
  isOpen: boolean;
  processId?: string;
  type?: 'input' | 'output';
  onConfirm?: (materialId: string, quantity: number) => void;
}

interface FactoryCanvasProps {
  factory: Factory;
  processes: ProcessMaster[];
  materials: MaterialMaster[];
}

export const FactoryCanvas: React.FC<FactoryCanvasProps> = ({
  factory,
  processes,
  materials
}) => {
  const canvasRef = useRef<SVGSVGElement>(null);
  const [canvasState, setCanvasState] = useState<CanvasState>({
    nodes: [],
    edges: [],
    zoom: 1,
    pan: { x: 0, y: 0 }
  });
  const [processNodes, setProcessNodes] = useState<ProcessWithMaterials[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>({ mode: 'visual' });
  const [codeContent, setCodeContent] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [materialConnectionModal, setMaterialConnectionModal] = useState<MaterialConnectionModalData>({ isOpen: false });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const { toast } = useToast();

  // Load factory layout on mount
  useEffect(() => {
    loadFactoryLayout();
  }, [factory.id]);

  // Update code content when canvas state changes
  useEffect(() => {
    if (viewMode.mode === 'code') {
      setCodeContent(JSON.stringify({
        nodes: canvasState.nodes,
        edges: canvasState.edges
      }, null, 2));
    }
  }, [canvasState, viewMode.mode]);

  const loadFactoryLayout = async () => {
    try {
      setIsLoading(true);
      const layout = await factoryApi.getFactoryLayout(factory.id);
      if (layout && layout.layout_data) {
        setCanvasState(prev => ({
          ...prev,
          nodes: layout.layout_data.nodes || [],
          edges: layout.layout_data.edges || []
        }));
      }
    } catch (error) {
      console.error('Failed to load factory layout:', error);
      toast({
        title: '알림',
        description: '저장된 레이아웃이 없습니다. 새로 시작합니다.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const saveFactoryLayout = async () => {
    try {
      setIsSaving(true);
      await factoryApi.saveFactoryLayout(factory.id, {
        nodes: canvasState.nodes,
        edges: canvasState.edges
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

  const handleDragStart = (e: React.DragEvent, type: 'process' | 'material', masterId: string) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ type, masterId }));
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const data = JSON.parse(e.dataTransfer.getData('application/json'));
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (e.clientX - rect.left - canvasState.pan.x) / canvasState.zoom;
    const y = (e.clientY - rect.top - canvasState.pan.y) / canvasState.zoom;

    const master = data.type === 'process' 
      ? processes.find(p => p.id === data.masterId)
      : materials.find(m => m.id === data.masterId);

    if (!master) return;

    const newNode: CanvasNode = {
      id: `${data.type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: data.type,
      masterId: data.masterId,
      name: master.name,
      position: { x, y },
      color: master.color,
      materialType: data.type === 'material' ? (master as MaterialMaster).type : undefined
    };

    setCanvasState(prev => ({
      ...prev,
      nodes: [...prev.nodes, newNode]
    }));
  };

  const handleNodeClick = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    if (isConnecting && connectionStart && connectionStart !== nodeId) {
      // Complete connection
      setQuantityModal({
        isOpen: true,
        sourceId: connectionStart,
        targetId: nodeId,
        onConfirm: (quantity: number) => {
          const newEdge: CanvasEdge = {
            id: `edge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            source: connectionStart,
            target: nodeId,
            quantity
          };
          
          setCanvasState(prev => ({
            ...prev,
            edges: [...prev.edges, newEdge]
          }));
          
          setIsConnecting(false);
          setConnectionStart(null);
          setQuantityModal({ isOpen: false });
        }
      });
    } else if (isConnecting) {
      // Start connection
      setConnectionStart(nodeId);
    } else {
      // Select node
      setCanvasState(prev => ({
        ...prev,
        selectedNode: prev.selectedNode === nodeId ? undefined : nodeId
      }));
    }
  };

  const handleNodeDrag = (nodeId: string, e: React.MouseEvent) => {
    if (!isDragging) return;
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = (e.clientX - rect.left - canvasState.pan.x) / canvasState.zoom;
    const y = (e.clientY - rect.top - canvasState.pan.y) / canvasState.zoom;

    setCanvasState(prev => ({
      ...prev,
      nodes: prev.nodes.map(node =>
        node.id === nodeId
          ? { ...node, position: { x, y } }
          : node
      )
    }));
  };

  const handleZoom = (delta: number) => {
    setCanvasState(prev => ({
      ...prev,
      zoom: Math.max(0.1, Math.min(3, prev.zoom + delta))
    }));
  };

  const handleReset = () => {
    setCanvasState(prev => ({
      ...prev,
      zoom: 1,
      pan: { x: 0, y: 0 },
      selectedNode: undefined,
      selectedEdge: undefined
    }));
  };

  const handleCodeApply = () => {
    try {
      const parsed = JSON.parse(codeContent);
      if (parsed.nodes && parsed.edges) {
        setCanvasState(prev => ({
          ...prev,
          nodes: parsed.nodes,
          edges: parsed.edges
        }));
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

  const getMaterialTypeColor = (type?: string) => {
    switch (type) {
      case 'raw_material': return 'bg-amber-500';
      case 'semi_finished': return 'bg-blue-500';
      case 'finished_product': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getMaterialTypeLabel = (type?: string) => {
    switch (type) {
      case 'raw_material': return '원자재';
      case 'semi_finished': return '반제품';
      case 'finished_product': return '완제품';
      default: return '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <span>레이아웃을 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      {/* Left Sidebar - Toolbox */}
      <div className="w-80 bg-card border-r border-border overflow-y-auto">
        <div className="p-4">
          <h2 className="text-lg font-semibold mb-4">도구상자</h2>
          
          <Tabs defaultValue="processes">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="processes">공정</TabsTrigger>
              <TabsTrigger value="materials">자재</TabsTrigger>
            </TabsList>
            
            <TabsContent value="processes" className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground mb-2">
                공정 노드 ({processes.length})
              </h3>
              {processes.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  설정에서 공정을 추가해주세요.
                </p>
              ) : (
                <ScrollArea className="h-64">
                  {processes.map((process) => (
                    <div
                      key={process.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, 'process', process.id)}
                      className="flex items-center space-x-2 p-2 border rounded cursor-move hover:bg-secondary/50 mb-2"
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
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              )}
            </TabsContent>
            
            <TabsContent value="materials" className="space-y-2">
              <h3 className="text-sm font-medium text-muted-foreground mb-2">
                자재 노드 ({materials.length})
              </h3>
              {materials.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  설정에서 자재를 추가해주세요.
                </p>
              ) : (
                <ScrollArea className="h-64">
                  {materials.map((material) => (
                    <div
                      key={material.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, 'material', material.id)}
                      className="flex items-center space-x-2 p-2 border rounded cursor-move hover:bg-secondary/50 mb-2"
                    >
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: material.color }}
                      />
                      <div className="flex-1">
                        <div className="flex items-center space-x-1">
                          <Package className="h-3 w-3" />
                          <span className="text-sm font-medium">{material.name}</span>
                        </div>
                        <div className="flex items-center space-x-1 mt-1">
                          <Badge className={`text-xs ${getMaterialTypeColor(material.type)} text-white`}>
                            {getMaterialTypeLabel(material.type)}
                          </Badge>
                        </div>
                        {material.description && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {material.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Toolbar */}
        <div className="factory-toolbar border-b border-border p-2 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              variant={viewMode.mode === 'visual' ? 'default' : 'outline'}
              onClick={() => setViewMode({ mode: 'visual' })}
            >
              <Eye className="h-4 w-4 mr-1" />
              비주얼
            </Button>
            <Button
              size="sm"
              variant={viewMode.mode === 'code' ? 'default' : 'outline'}
              onClick={() => setViewMode({ mode: 'code' })}
            >
              <Code className="h-4 w-4 mr-1" />
              코드
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            {viewMode.mode === 'visual' && (
              <>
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
                <Button
                  size="sm"
                  variant={isConnecting ? 'default' : 'outline'}
                  onClick={() => {
                    setIsConnecting(!isConnecting);
                    setConnectionStart(null);
                  }}
                >
                  연결 모드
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
          {viewMode.mode === 'visual' ? (
            <svg
              ref={canvasRef}
              className="factory-canvas w-full h-full cursor-crosshair"
              onDrop={handleCanvasDrop}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => {
                setCanvasState(prev => ({ ...prev, selectedNode: undefined }));
                if (isConnecting) {
                  setIsConnecting(false);
                  setConnectionStart(null);
                }
              }}
            >
              {/* Grid Pattern */}
              <defs>
                <pattern
                  id="grid"
                  width={20 * canvasState.zoom}
                  height={20 * canvasState.zoom}
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d={`M ${20 * canvasState.zoom} 0 L 0 0 0 ${20 * canvasState.zoom}`}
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
              
              <g transform={`translate(${canvasState.pan.x}, ${canvasState.pan.y}) scale(${canvasState.zoom})`}>
                {/* Render Edges */}
                {canvasState.edges.map((edge) => {
                  const sourceNode = canvasState.nodes.find(n => n.id === edge.source);
                  const targetNode = canvasState.nodes.find(n => n.id === edge.target);
                  
                  if (!sourceNode || !targetNode) return null;
                  
                  return (
                    <g key={edge.id}>
                      <line
                        x1={sourceNode.position.x + 50}
                        y1={sourceNode.position.y + 25}
                        x2={targetNode.position.x + 50}
                        y2={targetNode.position.y + 25}
                        className="factory-connection"
                      />
                      <text
                        x={(sourceNode.position.x + targetNode.position.x) / 2 + 50}
                        y={(sourceNode.position.y + targetNode.position.y) / 2 + 20}
                        fill="hsl(var(--foreground))"
                        fontSize="12"
                        textAnchor="middle"
                        className="pointer-events-none"
                      >
                        {edge.quantity}
                      </text>
                    </g>
                  );
                })}
                
                {/* Render Nodes */}
                {canvasState.nodes.map((node) => (
                  <g
                    key={node.id}
                    transform={`translate(${node.position.x}, ${node.position.y})`}
                    className="cursor-pointer"
                    onClick={(e) => handleNodeClick(node.id, e)}
                    onMouseDown={() => setIsDragging(true)}
                    onMouseUp={() => setIsDragging(false)}
                    onMouseMove={(e) => handleNodeDrag(node.id, e)}
                  >
                    <rect
                      width="100"
                      height="50"
                      rx="8"
                      fill={node.color}
                      stroke={canvasState.selectedNode === node.id ? 'hsl(var(--factory-selection))' : 'transparent'}
                      strokeWidth="2"
                      className="factory-node"
                    />
                    <text
                      x="50"
                      y="25"
                      fill="white"
                      fontSize="12"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="pointer-events-none font-medium"
                    >
                      {node.name}
                    </text>
                    {node.type === 'process' && (
                      <Cog
                        x="5"
                        y="5"
                        width="12"
                        height="12"
                        className="fill-white/70"
                      />
                    )}
                    {node.type === 'material' && (
                      <Package
                        x="5"
                        y="5"
                        width="12"
                        height="12"
                        className="fill-white/70"
                      />
                    )}
                  </g>
                ))}
              </g>
            </svg>
          ) : (
            <div className="p-4 h-full flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">JSON 편집기</h3>
                <Button onClick={handleCodeApply}>
                  캔버스에 적용
                </Button>
              </div>
              <Textarea
                value={codeContent}
                onChange={(e) => setCodeContent(e.target.value)}
                className="flex-1 font-mono text-sm"
                placeholder="JSON 형식으로 노드와 엣지를 편집하세요..."
              />
            </div>
          )}
        </div>

        {/* Mini Map */}
        {viewMode.mode === 'visual' && canvasState.nodes.length > 0 && (
          <div className="absolute bottom-4 right-4 w-48 h-32 bg-card border border-border rounded-lg p-2">
            <div className="flex items-center space-x-1 mb-2">
              <Map className="h-3 w-3" />
              <span className="text-xs font-medium">미니맵</span>
            </div>
            <svg className="w-full h-full bg-background rounded">
              {canvasState.nodes.map((node) => (
                <rect
                  key={node.id}
                  x={node.position.x * 0.1}
                  y={node.position.y * 0.1}
                  width="8"
                  height="4"
                  fill={node.color}
                  rx="1"
                />
              ))}
            </svg>
          </div>
        )}
      </div>

      <QuantityModal
        isOpen={quantityModal.isOpen}
        onClose={() => setQuantityModal({ isOpen: false })}
        onConfirm={quantityModal.onConfirm}
      />
    </div>
  );
};