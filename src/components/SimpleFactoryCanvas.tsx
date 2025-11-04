import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Plus, Settings, Wrench, Zap, Package, Cpu, Gauge, MousePointer, Move, Link, RotateCcw, Map, Edit3, Trash2 } from 'lucide-react';
import { dictFactoryApi } from '@/lib/dict-api';
import { SimpleFactory, SimpleWorkshop, SimpleProductionLine, SimpleProcess, SimpleMaterial, SimpleSensor, SimplePLC } from '@/types/simple-factory';
import { SimpleMasterDataModal } from '@/components/SimpleMasterDataModal';

interface CurrentContext {
  factory: SimpleFactory;
  workshop?: SimpleWorkshop;
  line?: SimpleProductionLine;
}

interface SimpleFactoryCanvasProps {
  context: CurrentContext;
  onBack: () => void;
}

interface ProcessNode {
  id: string;
  processId: string;
  processName: string;
  processColor: string;
  position: { x: number; y: number };
  estimatedDuration?: number;
  standardCycleTime?: number; // 표준 사이클 타임(S)
  standardSetupTime?: number; // 표준 셋업 타임(S)
  hourlyCapacity?: number; // 시간당 처리 용량
  physicalAssetId?: string; // 물리적 자산 ID
  sensorGroupId?: string; // 센서 그룹 ID
  parallelProcessing?: boolean; // 병렬 처리 가능 여부
  inputs: MaterialConnection[];
  outputs: MaterialConnection[];
  sensors: SensorConnection[];
  plcs: PLCConnection[];
}

interface MaterialConnection {
  id: string;
  materialId: string;
  materialName: string;
  materialColor: string;
  quantity: number;
  position: 'input' | 'output';
  connectionType?: 'incoming' | 'outgoing'; // 연결 방향
  autoConnect?: boolean; // 자동 연결 여부
}

interface SensorConnection {
  id: string;
  sensorId: string;
  sensorName: string;
  sensorType: string;
}

interface PLCConnection {
  id: string;
  plcId: string;
  plcName: string;
  plcType: string;
}

interface ProcessConnection {
  id: string;
  sourceProcessId: string;
  targetProcessId: string;
  materialId: string;
  materialName: string;
  quantity: number;
  path?: string;
}

type CanvasMode = 'select' | 'move' | 'connect';

export const SimpleFactoryCanvas: React.FC<SimpleFactoryCanvasProps> = ({ context, onBack }) => {
  const [processNodes, setProcessNodes] = useState<ProcessNode[]>([]);
  const [processConnections, setProcessConnections] = useState<ProcessConnection[]>([]);
  const [showMasterModal, setShowMasterModal] = useState(false);
  const [draggedItem, setDraggedItem] = useState<{ type: string; data: any } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [canvasMode, setCanvasMode] = useState<CanvasMode>('select');
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [connectionStart, setConnectionStart] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [tempConnection, setTempConnection] = useState<{ start: { x: number; y: number }; end: { x: number; y: number } } | null>(null);
  const [mousePosition, setMousePosition] = useState<{ x: number; y: number } | null>(null);
  const [showMinimap, setShowMinimap] = useState(true);
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });
  const [canvasZoom, setCanvasZoom] = useState(1);
  const [zoomEnabled, setZoomEnabled] = useState(false); // 줌 인아웃 활성화 여부
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [showSensorModal, setShowSensorModal] = useState(false);
  const [showPLCModal, setShowPLCModal] = useState(false);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showProcessDetailModal, setShowProcessDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [showProcessPropertiesModal, setShowProcessPropertiesModal] = useState(false);
  const [processProperties, setProcessProperties] = useState<any>(null);
  const [selectedNodeForAssignment, setSelectedNodeForAssignment] = useState<string | null>(null);
  const [selectedNodeForDetail, setSelectedNodeForDetail] = useState<ProcessNode | null>(null);
  const [materialQuantity, setMaterialQuantity] = useState(1);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>('');
  const [selectedSensorId, setSelectedSensorId] = useState<string>('');
  const [selectedPLCId, setSelectedPLCId] = useState<string>('');
  const [materialConnectionType, setMaterialConnectionType] = useState<'incoming' | 'outgoing'>('incoming');
  const [autoConnectEnabled, setAutoConnectEnabled] = useState(false);
  const [isFromRightClick, setIsFromRightClick] = useState(false); // 우클릭으로 열렸는지 확인
  const [isMaterialAssignmentMode, setIsMaterialAssignmentMode] = useState(false); // 자재 할당 후 연결 대기 모드
  const [connectingNodeId, setConnectingNodeId] = useState<string | null>(null); // 연결 중인 노드 ID
  const [connectingMaterial, setConnectingMaterial] = useState<{ id: string; name: string } | null>(null); // 연결할 자재 정보
  const [connectingQuantity, setConnectingQuantity] = useState(1); // 연결할 수량
  const [connectingType, setConnectingType] = useState<'incoming' | 'outgoing'>('incoming'); // 연결 타입
  const [codeContent, setCodeContent] = useState('');
  const [backupLayout, setBackupLayout] = useState<{ processNodes: ProcessNode[]; processConnections: ProcessConnection[] } | null>(null);
  const [layoutHistory, setLayoutHistory] = useState<Array<{ timestamp: string; data: any }>>([]);
  const [showHistoryList, setShowHistoryList] = useState(false);
  const [reloadCounter, setReloadCounter] = useState(0); // 데이터 리로드 카운터
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; item: any; type: string } | null>(null);
  const [copiedItem, setCopiedItem] = useState<any>(null);
  const [freshMaterials, setFreshMaterials] = useState<SimpleMaterial[]>([]);
  const [freshSensors, setFreshSensors] = useState<SimpleSensor[]>([]);
  const [freshPLCs, setFreshPLCs] = useState<SimplePLC[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // 현재 컨텍스트에서 사용 가능한 공정 데이터
  const availableProcesses = useMemo(() => {
    return context.line 
    ? Object.values(context.line.processes || {})
    : context.workshop
    ? Object.values(context.workshop.lines || {}).flatMap(line => Object.values(line.processes || {}))
    : Object.values(context.factory.data?.workshops || {}).flatMap(workshop => 
        Object.values(workshop.lines || {}).flatMap(line => Object.values(line.processes || {}))
      );
  }, [context, reloadCounter]);

  // API에서 직접 로드한 자재, 센서, PLC 데이터
  const availableMaterials = freshMaterials.length > 0 ? freshMaterials : Object.values(context.factory.data?.materials || {});
  const availableSensors = freshSensors.length > 0 ? freshSensors : Object.values(context.factory.data?.sensors || {});
  const availablePLCs = freshPLCs.length > 0 ? freshPLCs : Object.values(context.factory.data?.plcs || {});

  useEffect(() => {
    loadLayout();
  }, [context]);

  // 초기 마스터 데이터 로드 (자재, 센서, PLC)
  useEffect(() => {
    const loadMasterData = async () => {
      try {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        
        if (factory) {
          const materials = Object.values(factory.data?.materials || {});
          const sensors = Object.values(factory.data?.sensors || {});
          const plcs = Object.values(factory.data?.plcs || {});
          
          setFreshMaterials(materials);
          setFreshSensors(sensors);
          setFreshPLCs(plcs);
        }
      } catch (error) {
        console.error('Master data load error:', error);
      }
    };
    
    loadMasterData();
  }, [context.factory.id]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isConnecting && connectionStart && canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        setTempConnection({
          start: getNodeCenter(connectionStart),
          end: { x: e.clientX - rect.left, y: e.clientY - rect.top }
        });
      }
    };

    const handleMouseUp = () => {
      if (isConnecting) {
        setIsConnecting(false);
        setConnectionStart(null);
        setTempConnection(null);
      }
    };

    const handleClickOutside = () => {
      setContextMenu(null);
    };

    if (isConnecting) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isConnecting, connectionStart]);

  // Ctrl + 마우스 휠로 줌 제어 (zoomEnabled가 true일 때만)
  useEffect(() => {
    if (!zoomEnabled) return;

    const handleWheel = (e: WheelEvent) => {
      // Ctrl 키가 눌려있을 때만 줌 제어
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = e.deltaY;
        const zoomSpeed = 0.05;
        
        setCanvasZoom(prev => {
          const newZoom = prev - (delta > 0 ? zoomSpeed : -zoomSpeed);
          return Math.max(0.5, Math.min(3, newZoom)); // 0.5배 ~ 3배 제한
        });
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      window.removeEventListener('wheel', handleWheel);
    };
  }, [zoomEnabled]);

  // 컨텍스트 메뉴 외부 클릭 시 닫기
  useEffect(() => {
    if (contextMenu) {
      const handleClickOutside = () => {
        setContextMenu(null);
      };
      document.addEventListener('click', handleClickOutside);
      return () => {
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [contextMenu]);

  const getNodeCenter = (nodeId: string): { x: number; y: number } => {
    const node = processNodes.find(n => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    return {
      x: node.position.x + 60, // 노드 중심점
      y: node.position.y + 40
    };
  };

  const loadLayout = async () => {
    try {
      // 히스토리 키 생성 (saveLayout과 동일한 로직)
      let historyKey = '';
      if (context.line) {
        historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop!.id}-line-${context.line.id}`;
      } else if (context.workshop) {
        historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop.id}`;
      } else {
        historyKey = `layout-history-${context.factory.id}`;
      }
      
      console.log('loadLayout - 히스토리 키:', historyKey);
      
      // 히스토리 로드
      const loadedHistory = JSON.parse(localStorage.getItem(historyKey) || '[]');
      console.log('히스토리 개수:', loadedHistory.length);
      setLayoutHistory(loadedHistory);
      
      // 히스토리의 최신 버전이 있으면 먼저 사용
      if (loadedHistory.length > 0) {
        const latestHistory = loadedHistory[0]; // 히스토리는 최신이 앞에 있음
        console.log('히스토리에서 로드:', latestHistory.timestamp);
        setProcessNodes(latestHistory.data.processNodes || []);
        setProcessConnections(latestHistory.data.processConnections || []);
        return; // 히스토리에서 로드했으면 API 호출 스킵
      }
      
      // 히스토리가 없으면 API에서 로드
      if (context.line && context.workshop) {
        const layout = await dictFactoryApi.getLayout(
          context.factory.id,
          context.workshop.id,
          context.line.id
        );
        
        if (layout && layout.processNodes) {
          // 기존 노드에 sensors, plcs 필드가 없으면 추가
          const updatedNodes = layout.processNodes.map((node: any) => ({
            ...node,
            sensors: node.sensors || [],
            plcs: node.plcs || []
          }));
          setProcessNodes(updatedNodes);
          setProcessConnections(layout.processConnections || []);
          console.log('API에서 로드됨');
        } else {
          console.log('API에 저장된 레이아웃 없음');
        }
      }
    } catch (error) {
      console.error('Layout load error:', error);
    }
  };

  const saveLayout = async () => {
    try {
      console.log('saveLayout 호출됨', { 
        hasFactory: !!context.factory,
        hasWorkshop: !!context.workshop,
        hasLine: !!context.line,
        factoryId: context.factory?.id,
        workshopId: context.workshop?.id,
        lineId: context.line?.id,
        processNodesCount: processNodes.length,
        connectionsCount: processConnections.length
      });
      
      // 히스토리 키 생성
      let historyKey = '';
      if (context.line) {
        historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop!.id}-line-${context.line.id}`;
      } else if (context.workshop) {
        historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop.id}`;
      } else {
        historyKey = `layout-history-${context.factory.id}`;
      }
      
      console.log('히스토리 키:', historyKey);
      const currentHistory = JSON.parse(localStorage.getItem(historyKey) || '[]');
      console.log('현재 히스토리:', currentHistory.length, '개');
      
      const newEntry = {
        timestamp: new Date().toISOString(),
        data: { processNodes, processConnections }
      };
      console.log('새 엔트리 생성:', newEntry.timestamp);
      
      // 최근 10개만 유지 (각 캔버스당 최대 10개)
      const updatedHistory = [newEntry, ...currentHistory].slice(0, 10);
      if (updatedHistory.length > 10) {
        console.log('히스토리가 10개를 초과하여 오래된 항목을 제거합니다.');
      }
      console.log('업데이트된 히스토리:', updatedHistory.length, '개 (최대 10개)');
      
      localStorage.setItem(historyKey, JSON.stringify(updatedHistory));
      console.log('LocalStorage에 저장됨, 키:', historyKey);
      
      setLayoutHistory(updatedHistory);
      console.log('상태 업데이트됨');
      
      // 실제 레이아웃 저장 (line이 있을 때만 API 호출)
      if (context.line && context.workshop) {
        await dictFactoryApi.saveLayout(
          context.factory.id,
          context.workshop.id,
          context.line.id,
          { processNodes, processConnections }
        );
        console.log('API 저장 완료');
      } else {
        console.log('API 저장 스킵 (line 또는 workshop이 없음)');
      }
        
        toast({
        title: '저장 완료',
        description: `${new Date().toLocaleString('ko-KR')}에 저장되었습니다. (히스토리: ${updatedHistory.length}개)`,
        });
    } catch (error) {
      console.error('Layout save error:', error);
      toast({
        title: '오류',
        description: `레이아웃 저장에 실패했습니다: ${error.message}`,
        variant: 'destructive',
      });
    }
  };

  const handleDragStart = (type: string, data: any) => {
    setDraggedItem({ type, data });
    setIsDragging(true);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setIsDragging(false);
  };

  const handleCanvasDrop = (e: React.DragEvent) => {
    e.preventDefault();
    
    if (!draggedItem) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (draggedItem.type === 'process') {
      const newNode: ProcessNode = {
        id: `node-${Date.now()}`,
        processId: draggedItem.data.id,
        processName: draggedItem.data.name,
        processColor: draggedItem.data.color,
        position: { x, y },
        estimatedDuration: draggedItem.data.estimatedDuration,
        inputs: [],
        outputs: [],
        sensors: [],
        plcs: []
      };
      
      setProcessNodes(prev => [...prev, newNode]);
    }

    handleDragEnd();
  };

  const handleNodeClick = (nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    // 자재 할당 연결 모드일 때
    if (isMaterialAssignmentMode && connectingNodeId && connectingMaterial) {
      const sourceNode = processNodes.find(n => n.id === connectingNodeId);
      const targetNode = processNodes.find(n => n.id === nodeId);
      
      if (sourceNode && targetNode && sourceNode.id !== targetNode.id) {
        // 연결선 생성
        const newConnection: ProcessConnection = {
          id: `conn-${Date.now()}`,
          sourceProcessId: connectingType === 'outgoing' ? sourceNode.id : targetNode.id,
          targetProcessId: connectingType === 'outgoing' ? targetNode.id : sourceNode.id,
          materialId: connectingMaterial.id,
          materialName: connectingMaterial.name,
          quantity: connectingQuantity
        };
        
        setProcessConnections(prev => [...prev, newConnection]);
        
        toast({
          title: '연결 완료',
          description: `${sourceNode.processName}과 ${targetNode.processName}이 ${connectingMaterial.name}으로 연결되었습니다.`,
        });
      }
      
      setIsMaterialAssignmentMode(false);
      setConnectingNodeId(null);
      setConnectingMaterial(null);
      setConnectingQuantity(1);
      setConnectingType('incoming');
      return;
    }
    
    if (canvasMode === 'select') {
      setSelectedNode(selectedNode === nodeId ? null : nodeId);
    } else if (canvasMode === 'connect') {
      // 연결 모드에서는 자재 할당 모달 열기
      setSelectedNodeForAssignment(nodeId);
      setIsFromRightClick(false); // 연결 모드에서는 연결 기능 활성화
      setShowMaterialModal(true);
      
      toast({
        title: '자재 선택',
        description: '연결할 자재를 선택하세요.',
      });
    }
  };

  const createConnection = (sourceId: string, targetId: string) => {
    const sourceNode = processNodes.find(n => n.id === sourceId);
    const targetNode = processNodes.find(n => n.id === targetId);
    
    if (!sourceNode || !targetNode) return;

    // 자동 연결 로직: 반제품이나 완제품 자재가 있으면 자동으로 연결
    let connectionMaterial = null;
    
    // 소스 노드의 출력에서 반제품이나 완제품 찾기
    const sourceOutputs = sourceNode.outputs;
    const semiOrFinishedOutputs = sourceOutputs.filter(output => {
      const material = availableMaterials.find(m => m.id === output.materialId);
      return material && (material.type === 'semi_finished' || material.type === 'finished_product');
    });
    
    if (semiOrFinishedOutputs.length > 0) {
      // 첫 번째 반제품/완제품을 연결 자재로 사용
      const output = semiOrFinishedOutputs[0];
      connectionMaterial = availableMaterials.find(m => m.id === output.materialId);
    } else if (availableMaterials.length > 0) {
      // 기본 자재로 연결 (첫 번째 자재 사용)
      connectionMaterial = availableMaterials[0];
    }
    
    // 자재가 있어도 없어도 연결선은 생성
    const newConnection: ProcessConnection = {
      id: `conn-${Date.now()}`,
      sourceProcessId: sourceId,
      targetProcessId: targetId,
      materialId: connectionMaterial?.id || 'default-material',
      materialName: connectionMaterial?.name || '연결',
      quantity: 1
    };

    setProcessConnections(prev => {
      console.log('새 연결선 추가:', newConnection);
      console.log('업데이트된 연결선:', [...prev, newConnection]);
      return [...prev, newConnection];
    });
    
    // 자재가 있는 경우에만 타겟 노드에 입력 자재 추가
    if (connectionMaterial && (connectionMaterial.type === 'semi_finished' || connectionMaterial.type === 'finished_product')) {
      const newMaterialConnection: MaterialConnection = {
        id: `auto-mat-${Date.now()}`,
        materialId: connectionMaterial.id,
        materialName: connectionMaterial.name,
        materialColor: connectionMaterial.color,
        quantity: 1,
        position: 'input'
      };

      setProcessNodes(prev => 
        prev.map(node => 
          node.id === targetId
            ? { ...node, inputs: [...node.inputs, newMaterialConnection] }
            : node
        )
      );
    }
    
    toast({
      title: '연결 완료',
      description: `${sourceNode.processName}과 ${targetNode.processName}이 연결되었습니다.`,
    });
  };

  const handleNodeDrag = (nodeId: string, newPosition: { x: number; y: number }) => {
    if (canvasMode !== 'move' && canvasMode !== 'select') return;
    
    setProcessNodes(prev => 
      prev.map(node => 
        node.id === nodeId 
          ? { ...node, position: newPosition }
          : node
      )
    );
  };

  const handleCanvasClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setSelectedNode(null);
      if (isConnecting) {
        setIsConnecting(false);
        setConnectionStart(null);
        setTempConnection(null);
      }
      if (isMaterialAssignmentMode) {
        setIsMaterialAssignmentMode(false);
        setConnectingNodeId(null);
        setConnectingMaterial(null);
        setConnectingQuantity(1);
        setConnectingType('incoming');
        toast({
          title: '연결 취소',
          description: '연결 모드가 취소되었습니다.',
        });
      }
    }
  };

  const handleDeleteNode = (nodeId: string) => {
    setProcessNodes(prev => prev.filter(node => node.id !== nodeId));
    setProcessConnections(prev => prev.filter(conn => 
      conn.sourceProcessId !== nodeId && conn.targetProcessId !== nodeId
    ));
    setSelectedNode(null);
  };

  const handleDeleteConnection = (connectionId: string) => {
    setProcessConnections(prev => prev.filter(conn => conn.id !== connectionId));
  };

  const resetCanvas = () => {
    setProcessNodes([]);
    setProcessConnections([]);
    setSelectedNode(null);
    setConnectionStart(null);
    setIsConnecting(false);
    setTempConnection(null);
  };

  const handleCanvasDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleNodeRightClick = (nodeId: string, e: React.MouseEvent) => {
    console.log('우클릭 이벤트 발생:', nodeId);
    e.preventDefault();
    e.stopPropagation();
    setSelectedNodeForAssignment(nodeId);
    setIsFromRightClick(true); // 우클릭으로 열렸음을 표시
    setShowMaterialModal(true);
    console.log('모달 열림:', showMaterialModal);
  };

  const handleNodeDoubleClick = (nodeId: string) => {
    const node = processNodes.find(n => n.id === nodeId);
    if (node) {
      setSelectedNodeForDetail(node);
      setShowProcessDetailModal(true);
    }
  };

  const handleShowSensorModal = () => {
    console.log('handleShowSensorModal 호출:', { selectedNodeForAssignment });
    setShowMaterialModal(false);
    setShowSensorModal(true);
  };

  const handleShowPLCModal = () => {
    console.log('handleShowPLCModal 호출:', { selectedNodeForAssignment });
    setShowMaterialModal(false);
    setShowPLCModal(true);
  };

  const handleAddMaterialToNode = () => {
    if (!selectedNodeForAssignment || !selectedMaterialId) return;

    const material = availableMaterials.find(m => m.id === selectedMaterialId);
    if (!material) return;

    const newMaterialConnection: MaterialConnection = {
      id: `mat-${Date.now()}`,
      materialId: material.id,
      materialName: material.name,
      materialColor: material.color,
      quantity: materialQuantity,
      position: materialConnectionType === 'incoming' ? 'input' : 'output',
      connectionType: materialConnectionType,
      autoConnect: autoConnectEnabled
    };

    // 강제 리렌더링을 위해 새로운 배열 참조 반환
    setProcessNodes(prev => {
      const updated = prev.map(node => 
        node.id === selectedNodeForAssignment
          ? { 
              ...node, 
              [materialConnectionType === 'incoming' ? 'inputs' : 'outputs']: [
                ...(materialConnectionType === 'incoming' ? node.inputs : node.outputs), 
                newMaterialConnection
              ]
            }
          : node
    );
      return [...updated];
    });

    // 우클릭으로 열렸으면 자재만 추가하고 연결 모드로 진입하지 않음
    if (isFromRightClick) {
      setShowMaterialModal(false);
      setSelectedMaterialId('');
      setMaterialQuantity(1);
      setAutoConnectEnabled(false);
      setIsMaterialAssignmentMode(false);
      
      toast({
        title: '자재 추가됨',
        description: `${material.name}이(가) 공정에 추가되었습니다.`,
      });
    } else {
      // 자동 연결 처리
      if (autoConnectEnabled) {
        handleAutoConnect(selectedNodeForAssignment, material, materialConnectionType);

        // 자동 연결된 경우 모달 닫고 완료
        setShowMaterialModal(false);
        setSelectedMaterialId('');
        setMaterialQuantity(1);
        setAutoConnectEnabled(false);
        setIsMaterialAssignmentMode(false);

        toast({
          title: '성공',
          description: `${material.name}이(가) 공정에 추가되었습니다. (자동 연결됨)`,
        });
      } else {
        // 자동 연결이 비활성화된 경우 무조건 연결 모드로 진입
        setConnectingNodeId(selectedNodeForAssignment);
        setConnectingMaterial({ id: material.id, name: material.name });
        setConnectingQuantity(materialQuantity);
        setConnectingType(materialConnectionType);
        setIsMaterialAssignmentMode(true);
        
        // 모달 닫기
        setShowMaterialModal(false);
        setSelectedMaterialId('');
        setMaterialQuantity(1);
        setAutoConnectEnabled(false);
        
        toast({
          title: '자재 추가됨',
          description: `${material.name}이(가) 추가되었습니다. 다른 공정을 클릭하여 연결하세요.`,
        });
      }
    }
  };

  const handleAutoConnect = (nodeId: string, material: any, connectionType: 'incoming' | 'outgoing') => {
    const currentNode = processNodes.find(n => n.id === nodeId);
    if (!currentNode) return;

    if (connectionType === 'outgoing') {
      // 나가는 자재 - 다른 공정의 입력과 연결
      const targetNodes = processNodes.filter(n => 
        n.id !== nodeId && 
        n.inputs.some(input => input.materialId === material.id)
      );

      targetNodes.forEach(targetNode => {
        const newConnection: ProcessConnection = {
          id: `auto-conn-${Date.now()}-${Math.random()}`,
          sourceProcessId: nodeId,
          targetProcessId: targetNode.id,
          materialId: material.id,
          materialName: material.name,
          quantity: materialQuantity
        };

        setProcessConnections(prev => [...prev, newConnection]);
      });
    } else {
      // 들어오는 자재 - 다른 공정의 출력과 연결
      const sourceNodes = processNodes.filter(n => 
        n.id !== nodeId && 
        n.outputs.some(output => output.materialId === material.id)
      );

      sourceNodes.forEach(sourceNode => {
        const newConnection: ProcessConnection = {
          id: `auto-conn-${Date.now()}-${Math.random()}`,
          sourceProcessId: sourceNode.id,
          targetProcessId: nodeId,
          materialId: material.id,
          materialName: material.name,
          quantity: materialQuantity
        };

        setProcessConnections(prev => [...prev, newConnection]);
      });
    }
  };

  const handleAddSensorToNode = () => {
    console.log('handleAddSensorToNode 호출:', { selectedNodeForAssignment, selectedSensorId });
    
    if (!selectedNodeForAssignment) {
      console.error('selectedNodeForAssignment가 없습니다');
      toast({
        title: '오류',
        description: '공정이 선택되지 않았습니다.',
        variant: 'destructive',
      });
      return;
    }
    
    if (!selectedSensorId) {
      console.error('selectedSensorId가 없습니다');
      toast({
        title: '오류',
        description: '센서를 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    const sensor = availableSensors.find(s => s.id === selectedSensorId);
    if (!sensor) {
      console.error('센서를 찾을 수 없습니다:', selectedSensorId);
      toast({
        title: '오류',
        description: '선택한 센서를 찾을 수 없습니다.',
        variant: 'destructive',
      });
      return;
    }

    console.log('센서 정보:', sensor);

    const newSensorConnection: SensorConnection = {
      id: `sensor-${Date.now()}`,
      sensorId: sensor.id,
      sensorName: sensor.name,
      sensorType: sensor.type
    };

    console.log('새로운 센서 연결:', newSensorConnection);

    // 상태 업데이트
    const targetNodeId = selectedNodeForAssignment;
    
    // 즉시 상태 업데이트 - 강제 리렌더링을 위해 새로운 배열 참조
    setProcessNodes(prev => {
      const updated = prev.map(node => 
        node.id === targetNodeId
          ? { ...node, sensors: [...node.sensors, newSensorConnection] }
          : node
    );
      console.log('업데이트된 노드:', updated);
      // 새로운 배열 반환하여 React가 변경을 감지하도록 함
      return [...updated];
    });

    // 성공 메시지 즉시 표시
    toast({
      title: '추가됨',
      description: `${sensor.name}이(가) 공정에 추가되었습니다.`,
    });

    // 선택 초기화 (다시 선택하도록)
    setSelectedSensorId('');
    
    // 모달은 열어둠 (계속 추가 가능)
    // setShowSensorModal(false);
  };

  const handleAddPLCToNode = () => {
    console.log('handleAddPLCToNode 호출:', { selectedNodeForAssignment, selectedPLCId });
    
    if (!selectedNodeForAssignment) {
      console.error('selectedNodeForAssignment가 없습니다');
      toast({
        title: '오류',
        description: '공정이 선택되지 않았습니다.',
        variant: 'destructive',
      });
      return;
    }
    
    if (!selectedPLCId) {
      console.error('selectedPLCId가 없습니다');
      toast({
        title: '오류',
        description: 'PLC를 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    const plc = availablePLCs.find(p => p.id === selectedPLCId);
    if (!plc) {
      console.error('PLC를 찾을 수 없습니다:', selectedPLCId);
      toast({
        title: '오류',
        description: '선택한 PLC를 찾을 수 없습니다.',
        variant: 'destructive',
      });
      return;
    }

    console.log('PLC 정보:', plc);

    const newPLCConnection: PLCConnection = {
      id: `plc-${Date.now()}`,
      plcId: plc.id,
      plcName: plc.name,
      plcType: plc.type
    };

    console.log('새로운 PLC 연결:', newPLCConnection);

    // 상태 업데이트
    const targetNodeId = selectedNodeForAssignment;
    
    // 즉시 상태 업데이트 - 강제 리렌더링을 위해 새로운 배열 참조
    setProcessNodes(prev => {
      const updated = prev.map(node => 
        node.id === targetNodeId
          ? { ...node, plcs: [...node.plcs, newPLCConnection] }
          : node
    );
      console.log('업데이트된 노드:', updated);
      // 새로운 배열 반환하여 React가 변경을 감지하도록 함
      return [...updated];
    });

    // 성공 메시지 즉시 표시
    toast({
      title: '추가됨',
      description: `${plc.name}이(가) 공정에 추가되었습니다.`,
    });

    // 선택 초기화 (다시 선택하도록)
    setSelectedPLCId('');
    
    // 모달은 열어둠 (계속 추가 가능)
    // setShowPLCModal(false);
  };

  const handleUpdateProcessDetails = (updatedNode: ProcessNode) => {
    setProcessNodes(prev => 
      prev.map(node => 
        node.id === updatedNode.id ? updatedNode : node
      )
    );
    
    setShowProcessDetailModal(false);
    setSelectedNodeForDetail(null);
    
    toast({
      title: '성공',
      description: '공정 세부정보가 업데이트되었습니다.',
    });
  };


  const handleShowCodeModal = () => {
    // 현재 레이아웃을 백업
    setBackupLayout({ processNodes, processConnections });
    
    // 히스토리 키 생성 (saveLayout과 동일한 로직)
    let historyKey = '';
    if (context.line) {
      historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop!.id}-line-${context.line.id}`;
    } else if (context.workshop) {
      historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop.id}`;
    } else {
      historyKey = `layout-history-${context.factory.id}`;
    }
    
    console.log('코드 모드 열기 - 히스토리 키:', historyKey);
    const loadedHistory = JSON.parse(localStorage.getItem(historyKey) || '[]');
    console.log('로드된 히스토리:', loadedHistory.length, '개');
    console.log('현재 layoutHistory 상태:', layoutHistory.length, '개');
    setLayoutHistory(loadedHistory);
    
    // 현재 레이아웃을 JSON으로 변환
    const layoutData = {
      processNodes,
      processConnections
    };
    setCodeContent(JSON.stringify(layoutData, null, 2));
    setShowCodeModal(true);
  };

  // 검증 함수 - 별도로 분리
  const validateCodeData = (parsedData: any) => {
    const results: { type: string; status: string; details: string }[] = [];
    
    // 1. 기본 구조 검증
    toast({
      title: '검증 시작',
      description: '코드 데이터 검증 중...',
    });
    
      if (!parsedData.processNodes || !Array.isArray(parsedData.processNodes)) {
        throw new Error('processNodes가 유효하지 않습니다.');
      }
      
      if (!parsedData.processConnections || !Array.isArray(parsedData.processConnections)) {
        throw new Error('processConnections가 유효하지 않습니다.');
      }

    // 2. 실제 존재하는 ID와 이름 목록
    const existingProcessIds = availableProcesses.map(p => p.id);
    const existingProcessNames = availableProcesses.map(p => p.name);
    const existingMaterialIds = availableMaterials.map(m => m.id);
    const existingMaterialNames = availableMaterials.map(m => m.name);
    const existingSensorIds = availableSensors.map(s => s.id);
    const existingSensorNames = availableSensors.map(s => s.name);
    const existingPLCIds = availablePLCs.map(p => p.id);
    const existingPLCNames = availablePLCs.map(p => p.name);
    
    console.log('검증 데이터:', {
      processes: existingProcessIds.length,
      materials: existingMaterialIds.length,
      sensors: existingSensorIds.length,
      plcs: existingPLCIds.length
    });
    
    console.log('존재하는 공정 ID:', existingProcessIds);
    console.log('존재하는 공정 이름:', existingProcessNames);
    console.log('존재하는 자재 ID:', existingMaterialIds);
    console.log('존재하는 자재 이름:', existingMaterialNames);
    console.log('존재하는 센서 ID:', existingSensorIds);
    console.log('존재하는 센서 이름:', existingSensorNames);
    console.log('존재하는 PLC ID:', existingPLCIds);
    console.log('존재하는 PLC 이름:', existingPLCNames);

    return { existingProcessIds, existingProcessNames, existingMaterialIds, existingMaterialNames, 
             existingSensorIds, existingSensorNames, existingPLCIds, existingPLCNames };
  };

  const handleApplyCode = async () => {
    try {
      const parsedData = JSON.parse(codeContent);
      
      // 데이터 유효성 검사
      const validation = validateCodeData(parsedData);
      
      const { existingProcessIds, existingProcessNames, existingMaterialIds, existingMaterialNames,
              existingSensorIds, existingSensorNames, existingPLCIds, existingPLCNames } = validation;

      // 각 노드에 필수 필드가 있는지 확인 및 ID 유효성 검사
      let validNodesCount = 0;
      let totalNodesCount = parsedData.processNodes.length;
      
      for (let i = 0; i < parsedData.processNodes.length; i++) {
        const node = parsedData.processNodes[i];
        
        console.log(`검증 중 (${i + 1}/${totalNodesCount}): ${node.processName || node.id}`);
        
        if (!node.id || !node.processName || !node.position) {
          throw new Error('노드에 필수 필드가 누락되었습니다.');
        }
        
        // processId 유효성 검사
        if (node.processId && !existingProcessIds.includes(node.processId)) {
          const errorMsg = `존재하지 않는 공정 ID: ${node.processId} (${node.processName})`;
          console.error(errorMsg);
          throw new Error(errorMsg);
        }
        
        // processName도 검사
        if (node.processName && !existingProcessNames.includes(node.processName)) {
          const errorMsg = `존재하지 않는 공정 이름: "${node.processName}"`;
          console.error(errorMsg);
          throw new Error(errorMsg);
        }
        
        validNodesCount++;
        
        // inputs/outputs의 materialId 검사
        const allMaterials = [...(node.inputs || []), ...(node.outputs || [])];
        for (const material of allMaterials) {
          if (material.materialId && !existingMaterialIds.includes(material.materialId)) {
            throw new Error(`존재하지 않는 자재 ID: ${material.materialId} (${material.materialName})`);
          }
          // materialName도 검사
          if (material.materialName && !existingMaterialNames.includes(material.materialName)) {
            throw new Error(`존재하지 않는 자재 이름: "${material.materialName}"`);
          }
        }
        
        // sensors의 sensorId 검사
        for (const sensor of node.sensors || []) {
          if (sensor.sensorId && !existingSensorIds.includes(sensor.sensorId)) {
            throw new Error(`존재하지 않는 센서 ID: ${sensor.sensorId} (${sensor.sensorName})`);
          }
          // sensorName도 검사
          if (sensor.sensorName && !existingSensorNames.includes(sensor.sensorName)) {
            throw new Error(`존재하지 않는 센서 이름: "${sensor.sensorName}"`);
          }
        }
        
        // plcs의 plcId 검사
        for (const plc of node.plcs || []) {
          if (plc.plcId && !existingPLCIds.includes(plc.plcId)) {
            throw new Error(`존재하지 않는 PLC ID: ${plc.plcId} (${plc.plcName})`);
          }
          // plcName도 검사
          if (plc.plcName && !existingPLCNames.includes(plc.plcName)) {
            throw new Error(`존재하지 않는 PLC 이름: "${plc.plcName}"`);
          }
        }
        
        // 누락된 필드 보완
        node.inputs = node.inputs || [];
        node.outputs = node.outputs || [];
        node.sensors = node.sensors || [];
        node.plcs = node.plcs || [];
      }

      // 연결선의 materialId도 검사
      for (const connection of parsedData.processConnections) {
        if (connection.materialId && !existingMaterialIds.includes(connection.materialId)) {
          throw new Error(`연결선에 존재하지 않는 자재 ID: ${connection.materialId} (${connection.materialName})`);
        }
        // 연결선의 materialName도 검사
        if (connection.materialName && !existingMaterialNames.includes(connection.materialName)) {
          throw new Error(`연결선에 존재하지 않는 자재 이름: "${connection.materialName}"`);
        }
        
        // sourceProcessId와 targetProcessId가 실제 노드에 존재하는지 확인
        const sourceExists = parsedData.processNodes.some(n => n.id === connection.sourceProcessId);
        const targetExists = parsedData.processNodes.some(n => n.id === connection.targetProcessId);
        
        if (!sourceExists) {
          throw new Error(`연결선의 sourceProcessId ${connection.sourceProcessId}가 존재하지 않습니다.`);
        }
        
        if (!targetExists) {
          throw new Error(`연결선의 targetProcessId ${connection.targetProcessId}가 존재하지 않습니다.`);
        }
      }

      // 적용
      setProcessNodes(parsedData.processNodes);
      setProcessConnections(parsedData.processConnections);
      
      // 검증 결과 표시
      console.log(`검증 완료: ${validNodesCount}/${totalNodesCount} 노드, ${parsedData.processConnections.length} 연결선`);
      
      toast({
        title: '✅ 검증 완료',
        description: `노드: ${validNodesCount}개, 연결선: ${parsedData.processConnections.length}개 모두 유효합니다.`,
        duration: 3000,
      });
      
      // 성공 메시지
      setTimeout(() => {
        toast({
          title: '적용 성공',
        description: '코드가 성공적으로 적용되었습니다.',
      });
      }, 500);
    } catch (error) {
      console.error('Code apply error:', error);
      toast({
        title: '오류',
        description: `코드 적용 실패: ${error.message}`,
        variant: 'destructive',
      });
    }
  };

  const handleRestoreBackup = () => {
    if (backupLayout) {
      setProcessNodes(backupLayout.processNodes);
      setProcessConnections(backupLayout.processConnections);
      setShowCodeModal(false);
      
      toast({
        title: '복원 완료',
        description: '이전 상태로 복원되었습니다.',
      });
    }
  };

  const handleMasterDataAdded = async () => {
    // 마스터 데이터가 추가되면 데이터를 새로고침하되 페이지는 유지
    setShowMasterModal(false);
    
    try {
      // 최신 공장 데이터를 다시 로드
      console.log('마스터 데이터 추가됨, 최신 데이터 로드 시작');
      const factories = await dictFactoryApi.getFactories();
      const updatedFactory = factories.find(f => f.id === context.factory.id);
      
      if (updatedFactory) {
        const freshMaterialsData = Object.values(updatedFactory.data?.materials || {});
        const freshSensorsData = Object.values(updatedFactory.data?.sensors || {});
        const freshPLCsData = Object.values(updatedFactory.data?.plcs || {});
      
        console.log('갱신된 데이터:', { 
          materials: freshMaterialsData.length,
          sensors: freshSensorsData.length,
          plcs: freshPLCsData.length 
        });
        
        // fresh 데이터 업데이트
        setFreshMaterials(freshMaterialsData);
        setFreshSensors(freshSensorsData);
        setFreshPLCs(freshPLCsData);
        
        // 리로드 카운터 증가
        setReloadCounter(prev => prev + 1);
      
      toast({
        title: '성공',
          description: '마스터 데이터가 추가되었습니다. 좌측 목록이 자동으로 갱신됩니다.',
      });
      }
    } catch (error) {
      console.error('데이터 갱신 오류:', error);
      toast({
        title: '알림',
        description: '데이터를 불러오는 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    }
  };

  // 우클릭 컨텍스트 메뉴 핸들러
  const handleContextMenu = (e: React.MouseEvent, item: any, type: string) => {
    e.preventDefault();
    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      item,
      type
    });
  };

  const handleDeleteItem = async () => {
    if (!contextMenu) return;
    
    try {
      // 항목 타입에 따라 삭제 API 호출
      if (contextMenu.type === 'material') {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        if (factory && factory.data.materials[contextMenu.item.id]) {
          delete factory.data.materials[contextMenu.item.id];
          await dictFactoryApi.updateFactory(factory);
          setFreshMaterials(Object.values(factory.data.materials || {}));
        }
      } else if (contextMenu.type === 'sensor') {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        if (factory && factory.data.sensors[contextMenu.item.id]) {
          delete factory.data.sensors[contextMenu.item.id];
          await dictFactoryApi.updateFactory(factory);
          setFreshSensors(Object.values(factory.data.sensors || {}));
        }
      } else if (contextMenu.type === 'plc') {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        if (factory && factory.data.plcs[contextMenu.item.id]) {
          delete factory.data.plcs[contextMenu.item.id];
          await dictFactoryApi.updateFactory(factory);
          setFreshPLCs(Object.values(factory.data.plcs || {}));
        }
      } else if (contextMenu.type === 'process') {
        // 공정 삭제는 더 복잡하므로 구현 필요
        toast({
          title: '알림',
          description: '공정 삭제 기능은 아직 구현되지 않았습니다.',
        });
      }
      
      setContextMenu(null);
      toast({
        title: '삭제됨',
        description: '항목이 삭제되었습니다.',
      });
    } catch (error) {
      console.error('삭제 오류:', error);
      toast({
        title: '오류',
        description: '항목 삭제에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleEditItem = () => {
    if (!contextMenu) return;
    
    // 수정할 항목 저장
    setEditingItem(contextMenu.item);
    setShowEditModal(true);
    setContextMenu(null);
  };

  const handleCopyItem = () => {
    if (!contextMenu) return;
    setCopiedItem(contextMenu.item);
    setContextMenu(null);
    
    toast({
      title: '복사됨',
      description: '항목이 복사되었습니다.',
    });
  };

  const handlePasteItem = async () => {
    if (!copiedItem) return;
    
    try {
      // 중복되지 않는 새로운 ID 생성
      const generateUniqueId = (existingIds: string[], baseId: string): string => {
        let newId = baseId;
        let counter = 0;
        
        while (existingIds.includes(newId)) {
          newId = `${baseId}_${counter.toString().padStart(2, '0')}`;
          counter++;
        }
        
        return newId;
      };
      
      // 타입에 따라 붙여넣기 처리
      if (copiedItem.id.startsWith('material-')) {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        if (factory) {
          const existingIds = Object.keys(factory.data.materials || {});
          const newId = generateUniqueId(existingIds, copiedItem.id);
          
          const newMaterial = {
            ...copiedItem,
            id: newId,
            name: `${copiedItem.name}_copy`
          };
          
          factory.data.materials[newId] = newMaterial;
          await dictFactoryApi.updateFactory(factory);
          setFreshMaterials(Object.values(factory.data.materials || {}));
        }
      } else if (copiedItem.id.startsWith('sensor-')) {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        if (factory) {
          const existingIds = Object.keys(factory.data.sensors || {});
          const newId = generateUniqueId(existingIds, copiedItem.id);
          
          const newSensor = {
            ...copiedItem,
            id: newId,
            name: `${copiedItem.name}_copy`
          };
          
          factory.data.sensors[newId] = newSensor;
          await dictFactoryApi.updateFactory(factory);
          setFreshSensors(Object.values(factory.data.sensors || {}));
        }
      } else if (copiedItem.id.startsWith('plc-')) {
        const factories = await dictFactoryApi.getFactories();
        const factory = factories.find(f => f.id === context.factory.id);
        if (factory) {
          const existingIds = Object.keys(factory.data.plcs || {});
          const newId = generateUniqueId(existingIds, copiedItem.id);
          
          const newPLC = {
            ...copiedItem,
            id: newId,
            name: `${copiedItem.name}_copy`
          };
          
          factory.data.plcs[newId] = newPLC;
          await dictFactoryApi.updateFactory(factory);
          setFreshPLCs(Object.values(factory.data.plcs || {}));
        }
      }
      
      setCopiedItem(null);
      
      toast({
        title: '붙여넣기 완료',
        description: '항목이 붙여넣기되었습니다.',
      });
    } catch (error) {
      console.error('붙여넣기 오류:', error);
      toast({
        title: '오류',
        description: '항목 붙여넣기에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleRefreshLeftSidebar = () => {
    console.log('좌측 목록 새로고침');
    setReloadCounter(prev => prev + 1);
    toast({
      title: '새로고침됨',
      description: '좌측 목록이 갱신되었습니다.',
    });
  };

  const getContextTitle = () => {
    if (context.line) {
      return `${context.factory.name} > ${context.workshop!.name} > ${context.line.name}`;
    } else if (context.workshop) {
      return `${context.factory.name} > ${context.workshop.name}`;
    } else {
      return context.factory.name;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 헤더 */}
      <div className="bg-slate-800/50 border-b border-slate-700 p-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Button
              variant="ghost"
              onClick={onBack}
              className="text-white hover:bg-slate-700 flex-shrink-0"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              돌아가기
            </Button>
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-white truncate">{getContextTitle()}</h1>
              <p className="text-slate-400 text-sm truncate">shapez.io 스타일 공정 설계 캔버스</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={() => setShowMasterModal(true)}
              className="bg-green-600 hover:bg-green-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              추가
            </Button>
            <Button
              onClick={saveLayout}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Settings className="w-4 h-4 mr-2" />
              저장
            </Button>
            <Button
              onClick={resetCanvas}
              variant="outline"
              className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              초기화
            </Button>
            <Button
              onClick={() => setShowMinimap(!showMinimap)}
              variant="outline"
              className={showMinimap ? 'bg-blue-600 text-white' : ''}
            >
              <Map className="w-4 h-4 mr-2" />
              미니맵
            </Button>
            <Button
              onClick={handleShowCodeModal}
              variant="outline"
              className="border-purple-600 text-purple-600 hover:bg-purple-600 hover:text-white"
            >
              <Edit3 className="w-4 h-4 mr-2" />
              코드 모드
            </Button>
          </div>
        </div>
      </div>

      {/* 모드 선택 툴바 */}
      <div className="bg-slate-800/50 border-b border-slate-700 p-2">
        <div className="flex items-center gap-2">
          <span className="text-white text-sm mr-4">모드:</span>
          <Button
            variant={canvasMode === 'select' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCanvasMode('select')}
            className={canvasMode === 'select' ? 'bg-blue-600' : ''}
          >
            <MousePointer className="w-4 h-4 mr-1" />
            선택
          </Button>
          <Button
            variant={canvasMode === 'move' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCanvasMode('move')}
            className={canvasMode === 'move' ? 'bg-green-600' : ''}
          >
            <Move className="w-4 h-4 mr-1" />
            이동
          </Button>
          <Button
            variant={canvasMode === 'connect' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCanvasMode('connect')}
            className={canvasMode === 'connect' ? 'bg-yellow-600' : ''}
          >
            <Link className="w-4 h-4 mr-1" />
            연결
          </Button>
          {selectedNode && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDeleteNode(selectedNode)}
              className="ml-4 border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              삭제
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-white text-sm">줌: {Math.round(canvasZoom * 100)}%</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCanvasZoom(1)}
            >
              100%
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setZoomEnabled(!zoomEnabled)}
              className={zoomEnabled ? 'bg-green-600 text-white' : ''}
            >
              {zoomEnabled ? '✓ 활성화' : '비활성화'}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row h-[calc(100vh-80px)]">
        {/* 좌측 도구상자 */}
        <div 
          className={`w-full sm:w-80 bg-slate-800/50 border-r border-slate-700 p-4 overflow-y-auto transition-all duration-300 ${showCodeModal ? 'hidden sm:block sm:w-0 sm:p-0 sm:border-0 sm:overflow-hidden' : ''}`}
          onContextMenu={(e) => {
            // 빈 공간 우클릭 시에만 처리
            const target = e.target as HTMLElement;
            const isItemClick = target.closest('[data-item-id]') !== null;
            const isCardClick = target.closest('.bg-slate-700\\/50') !== null && !target.closest('[data-item-id]');
            
            if (!isItemClick && (e.target === e.currentTarget || isCardClick)) {
              e.preventDefault();
              setContextMenu({
                x: e.clientX,
                y: e.clientY,
                item: null,
                type: 'empty'
              });
            }
          }}
          onClick={() => setContextMenu(null)}
        >
          <div className="space-y-6">
            {/* 공정 목록 */}
            <Card className="bg-slate-700/50 border-slate-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Wrench className="w-4 h-4" />
                  공정 ({availableProcesses.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {availableProcesses.map((process) => (
                  <div
                    key={process.id}
                    data-item-id={process.id}
                    draggable
                    onDragStart={() => handleDragStart('process', process)}
                    onDragEnd={handleDragEnd}
                    onContextMenu={(e) => handleContextMenu(e, process, 'process')}
                    className="p-2 bg-slate-600/50 rounded cursor-move hover:bg-slate-600 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: process.color }}
                      />
                      <span className="text-white text-sm font-medium">{process.name}</span>
                    </div>
                    {process.estimatedDuration && (
                      <div className="text-slate-400 text-xs mt-1">
                        {process.estimatedDuration}분
                      </div>
                    )}
                    {process.description && (
                      <div className="text-slate-400 text-xs mt-1">
                        {process.description}
                      </div>
                    )}
                  </div>
                ))}
                {availableProcesses.length === 0 && (
                  <p className="text-slate-400 text-sm text-center py-2">
                    공정이 없습니다
                  </p>
                )}
              </CardContent>
            </Card>

            {/* 자재 목록 */}
            <Card className="bg-slate-700/50 border-slate-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Package className="w-4 h-4" />
                  자재 ({availableMaterials.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {availableMaterials.map((material) => (
                  <div
                    key={material.id}
                    data-item-id={material.id}
                    onContextMenu={(e) => handleContextMenu(e, material, 'material')}
                    className="p-2 bg-slate-600/50 rounded cursor-pointer hover:bg-slate-600"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: material.color }}
                      />
                      <span className="text-white text-sm font-medium">{material.name}</span>
                    </div>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {material.type}
                      </Badge>
                      {material.unit && (
                        <Badge variant="outline" className="text-xs">
                          {material.unit}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
                {availableMaterials.length === 0 && (
                  <p className="text-slate-400 text-sm text-center py-2">
                    자재가 없습니다
                  </p>
                )}
              </CardContent>
            </Card>

            {/* 센서 목록 */}
            <Card className="bg-slate-700/50 border-slate-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Gauge className="w-4 h-4" />
                  센서 ({availableSensors.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {availableSensors.map((sensor) => (
                  <div
                    key={sensor.id}
                    data-item-id={sensor.id}
                    onContextMenu={(e) => handleContextMenu(e, sensor, 'sensor')}
                    className="p-2 bg-slate-600/50 rounded cursor-pointer hover:bg-slate-600"
                  >
                    <div className="text-white text-sm font-medium">{sensor.name}</div>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {sensor.type}
                      </Badge>
                      {sensor.model && (
                        <Badge variant="outline" className="text-xs">
                          {sensor.model}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
                {availableSensors.length === 0 && (
                  <p className="text-slate-400 text-sm text-center py-2">
                    센서가 없습니다
                  </p>
                )}
              </CardContent>
            </Card>

            {/* PLC 목록 */}
            <Card className="bg-slate-700/50 border-slate-600">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Cpu className="w-4 h-4" />
                  PLC ({availablePLCs.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {availablePLCs.map((plc) => (
                  <div
                    key={plc.id}
                    data-item-id={plc.id}
                    onContextMenu={(e) => handleContextMenu(e, plc, 'plc')}
                    className="p-2 bg-slate-600/50 rounded cursor-pointer hover:bg-slate-600"
                  >
                    <div className="text-white text-sm font-medium">{plc.name}</div>
                    <div className="flex gap-2 mt-1">
                      <Badge variant="outline" className="text-xs">
                        {plc.type}
                      </Badge>
                      {plc.io_points && (
                        <Badge variant="outline" className="text-xs">
                          {plc.io_points}점
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
                {availablePLCs.length === 0 && (
                  <p className="text-slate-400 text-sm text-center py-2">
                    PLC가 없습니다
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* 메인 캔버스 */}
        <div className="flex-1 relative">
          <div
            ref={canvasRef}
            className="w-full h-full bg-slate-900/50 relative overflow-hidden cursor-crosshair"
            style={{
              transform: `scale(${canvasZoom})`,
              transformOrigin: 'top left',
              width: `${100 / canvasZoom}%`,
              height: `${100 / canvasZoom}%`
            }}
            onDrop={handleCanvasDrop}
            onDragOver={handleCanvasDragOver}
            onClick={handleCanvasClick}
            onWheel={(e) => {
              if (!zoomEnabled) return; // 줌이 비활성화되어 있으면 동작 안함
              e.preventDefault();
              const delta = e.deltaY > 0 ? -0.1 : 0.1;
              const newZoom = Math.max(0.5, Math.min(3, canvasZoom + delta));
              setCanvasZoom(newZoom);
            }}
          >
            {/* 그리드 배경 */}
            <div 
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: `
                  linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px),
                  linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)
                `,
                backgroundSize: '20px 20px'
              }}
            />

            {/* SVG for connections */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {/* 기존 연결선들 */}
              {processConnections.map((connection) => {
                const sourceNode = processNodes.find(n => n.id === connection.sourceProcessId);
                const targetNode = processNodes.find(n => n.id === connection.targetProcessId);
                
                if (!sourceNode || !targetNode) return null;
                
                const start = { x: sourceNode.position.x + 120, y: sourceNode.position.y + 40 };
                const end = { x: targetNode.position.x, y: targetNode.position.y + 40 };
                
                // 더 매끄러운 베지어 곡선 계산
                const controlPoint1 = { x: start.x + 100, y: start.y };
                const controlPoint2 = { x: end.x - 100, y: end.y };
                
                return (
                  <g key={connection.id}>
                    {/* 연결선 배경 (클릭 영역 확대) */}
                    <path
                      d={`M ${start.x} ${start.y} C ${controlPoint1.x} ${controlPoint1.y} ${controlPoint2.x} ${controlPoint2.y} ${end.x} ${end.y}`}
                      stroke="transparent"
                      strokeWidth="12"
                      fill="none"
                      className="cursor-pointer"
                      style={{ pointerEvents: 'all' }}
                      onClick={() => handleDeleteConnection(connection.id)}
                    />
                    {/* 실제 연결선 */}
                    <path
                      d={`M ${start.x} ${start.y} C ${controlPoint1.x} ${controlPoint1.y} ${controlPoint2.x} ${controlPoint2.y} ${end.x} ${end.y}`}
                      stroke="#60A5FA"
                      strokeWidth="3"
                      fill="none"
                      className="hover:stroke-blue-300 transition-colors"
                      style={{ pointerEvents: 'none' }}
                    />
                    {/* 화살표 */}
                    <defs>
                      <marker
                        id={`arrowhead-${connection.id}`}
                        markerWidth="10"
                        markerHeight="7"
                        refX="9"
                        refY="3.5"
                        orient="auto"
                      >
                        <polygon
                          points="0 0, 10 3.5, 0 7"
                          fill="#60A5FA"
                        />
                      </marker>
                    </defs>
                    <path
                      d={`M ${start.x} ${start.y} C ${controlPoint1.x} ${controlPoint1.y} ${controlPoint2.x} ${controlPoint2.y} ${end.x} ${end.y}`}
                      stroke="#60A5FA"
                      strokeWidth="3"
                      fill="none"
                      markerEnd={`url(#arrowhead-${connection.id})`}
                      style={{ pointerEvents: 'none' }}
                    />
                    {/* 수량 표시 */}
                    <circle
                      cx={(start.x + end.x) / 2}
                      cy={(start.y + end.y) / 2}
                      r="12"
                      fill="#1E293B"
                      stroke="#60A5FA"
                      strokeWidth="2"
                      className="cursor-pointer"
                      style={{ pointerEvents: 'all' }}
                      onClick={() => handleDeleteConnection(connection.id)}
                    />
                    <text
                      x={(start.x + end.x) / 2}
                      y={(start.y + end.y) / 2 + 4}
                      textAnchor="middle"
                      className="text-xs fill-white pointer-events-none font-medium"
                    >
                      {connection.quantity}
                    </text>
                  </g>
                );
              })}
              
              {/* 임시 연결선 (연결 중일 때) */}
              {tempConnection && (
                <g>
                  <path
                    d={`M ${tempConnection.start.x} ${tempConnection.start.y} C ${tempConnection.start.x + 100} ${tempConnection.start.y} ${tempConnection.end.x - 100} ${tempConnection.end.y} ${tempConnection.end.x} ${tempConnection.end.y}`}
                    stroke="#FCD34D"
                    strokeWidth="3"
                    strokeDasharray="8,4"
                    fill="none"
                    className="animate-pulse"
                  />
                </g>
              )}
            </svg>

            {/* 공정 노드들 */}
            {processNodes.map((node) => (
              <EnhancedProcessNode
                key={node.id}
                node={node}
                isSelected={selectedNode === node.id}
                canvasMode={canvasMode}
                onDrag={(newPosition) => handleNodeDrag(node.id, newPosition)}
                onClick={(e) => handleNodeClick(node.id, e)}
                onRightClick={(e) => handleNodeRightClick(node.id, e)}
                onDoubleClick={() => handleNodeDoubleClick(node.id)}
              />
            ))}

            {/* 드래그 중일 때 안내 메시지 */}
            {isDragging && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="bg-blue-600/20 border-2 border-dashed border-blue-400 rounded-lg p-8">
                  <p className="text-blue-300 text-lg font-medium">
                    여기에 드롭하여 캔버스에 추가하세요
                  </p>
                </div>
              </div>
            )}

            {/* 자재 연결 모드 안내 메시지 */}
            {isMaterialAssignmentMode && connectingMaterial && (
              <div className="absolute top-4 left-1/2 transform -translate-x-1/2 pointer-events-none z-10">
                <div className="bg-yellow-600/90 border-2 border-yellow-400 rounded-lg p-4 shadow-lg">
                  <p className="text-white text-lg font-medium">
                    📍 다른 공정을 클릭하여 {connectingMaterial.name}으로 연결하세요
                  </p>
                  <p className="text-yellow-100 text-sm mt-1">
                    아무 곳이나 클릭하면 취소됩니다
                  </p>
                </div>
              </div>
            )}

            {/* 빈 캔버스 안내 */}
            {processNodes.length === 0 && !isDragging && (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <Wrench className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                  <h3 className="text-slate-400 text-xl font-medium mb-2">
                    캔버스가 비어있습니다
                  </h3>
                  <p className="text-slate-500">
                    좌측에서 공정을 드래그하여 캔버스에 추가하세요
                  </p>
                  <p className="text-slate-500 mt-2">
                    우클릭으로 공정에 자재를 할당할 수 있습니다
                  </p>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* 미니맵 - 캔버스 밖에 고정 위치 */}
            {showMinimap && processNodes.length > 0 && (
          <div className="fixed bottom-20 right-4 z-50">
            <Minimap 
              processNodes={processNodes}
              onPan={(offset) => {
                setCanvasOffset(prev => ({ x: prev.x + offset.x, y: prev.y + offset.y }));
              }}
            />
          </div>
        )}

        {/* 우측 코드 모드 사이드바 */}
        {showCodeModal && (
          <div className="w-96 bg-slate-800 border-l border-slate-700 flex flex-col transition-all duration-300">
            {/* 헤더 */}
            <div className="p-4 border-b border-slate-700 flex items-center justify-between">
              <h3 className="text-white font-semibold">코드 편집 모드</h3>
                  <Button
                    size="sm"
                    variant="ghost"
                onClick={() => setShowCodeModal(false)}
                className="text-slate-400 hover:text-white"
                  >
                ✕
                  </Button>
                </div>

            {/* 히스토리 버튼 */}
            <div className="p-4 border-b border-slate-700 flex gap-2">
              <Button 
                onClick={() => setShowHistoryList(!showHistoryList)}
                className={`flex-1 ${showHistoryList ? 'bg-green-600' : 'bg-slate-700 hover:bg-slate-600'}`}
                size="sm"
              >
                📋 히스토리 ({layoutHistory.length})
              </Button>
            </div>

            {/* 히스토리 목록 */}
            {showHistoryList && (
              <div className="border-b border-slate-700 bg-slate-900/50 max-h-80 overflow-y-auto">
                <div className="p-3 space-y-2">
                  {layoutHistory.length === 0 ? (
                    <p className="text-slate-400 text-sm text-center py-4">히스토리가 없습니다</p>
                  ) : (
                    layoutHistory.map((entry, index) => (
                      <div
                        key={index}
                        className="bg-slate-700/50 p-3 rounded cursor-pointer hover:bg-slate-600 transition-colors border border-slate-600"
                        onClick={() => {
                          setCodeContent(JSON.stringify(entry.data, null, 2));
                          setShowHistoryList(false);
                          toast({
                            title: '히스토리 로드됨',
                            description: new Date(entry.timestamp).toLocaleString('ko-KR'),
                          });
                        }}
                      >
                        <div className="text-white text-sm font-medium">
                          {new Date(entry.timestamp).toLocaleString('ko-KR')}
                </div>
                        <div className="text-slate-400 text-xs mt-1">
                          노드: {entry.data.processNodes?.length || 0}개
              </div>
                      </div>
                    ))
            )}
          </div>
        </div>
            )}

            {/* JSON 에디터 */}
            <div className="flex-1 overflow-hidden flex flex-col">
              <div className="flex-1 overflow-auto">
                <textarea
                  value={codeContent}
                  onChange={(e) => setCodeContent(e.target.value)}
                  className="w-full h-full bg-slate-900 border-0 text-white font-mono text-xs p-4 resize-none focus:outline-none"
                  placeholder="JSON 데이터를 입력하세요..."
                />
              </div>
            </div>

            {/* 하단 액션 버튼 */}
            <div className="p-4 border-t border-slate-700 space-y-2">
              <Button 
                onClick={async () => {
                  try {
                    // 1단계: 검증 및 코드 적용 (handleApplyCode 함수 사용)
                    const parsedData = JSON.parse(codeContent);
                    
                    if (!parsedData.processNodes || !Array.isArray(parsedData.processNodes)) {
                      throw new Error('processNodes가 유효하지 않습니다.');
                    }
                    
                    if (!parsedData.processConnections || !Array.isArray(parsedData.processConnections)) {
                      throw new Error('processConnections가 유효하지 않습니다.');
                    }

                    // 검증 실행 - handleApplyCode의 검증 로직 사용
                    const validation = validateCodeData(parsedData);
                    const { existingProcessIds, existingProcessNames, existingMaterialIds, existingMaterialNames,
                            existingSensorIds, existingSensorNames, existingPLCIds, existingPLCNames } = validation;

                    // 각 노드에 필수 필드 보완 및 검증
                    let validNodesCount = 0;
                    let totalNodesCount = parsedData.processNodes.length;
                    const warnings: string[] = [];
                    
                    for (let i = 0; i < parsedData.processNodes.length; i++) {
                      const node = parsedData.processNodes[i];
                      
                      console.log(`검증 중 (${i + 1}/${totalNodesCount}): ${node.processName || node.id}`);
                      
                      if (!node.id || !node.processName || !node.position) {
                        throw new Error('노드에 필수 필드가 누락되었습니다.');
                      }
                      
                      // processId 유효성 검사 - ID는 엄격하게 검사
                      if (node.processId && !existingProcessIds.includes(node.processId)) {
                        const errorMsg = `존재하지 않는 공정 ID: ${node.processId} (${node.processName})`;
                        console.error(errorMsg);
                        throw new Error(errorMsg);
                      }
                      
                      // processName은 경고만 (자동 매칭 시도)
                      if (node.processName && !existingProcessNames.includes(node.processName)) {
                        warnings.push(`공정 이름 "${node.processName}" 매칭 실패 (ID만으로 저장됨)`);
                        console.warn(`공정 이름 "${node.processName}" 매칭 실패 (ID만으로 저장됨)`);
                      }
                      
                      validNodesCount++;
                      
                      // inputs/outputs의 materialId 검사 - ID는 엄격하게
                      const allMaterials = [...(node.inputs || []), ...(node.outputs || [])];
                      for (const material of allMaterials) {
                        if (material.materialId && !existingMaterialIds.includes(material.materialId)) {
                          throw new Error(`존재하지 않는 자재 ID: ${material.materialId} (${material.materialName})`);
                        }
                        // materialName은 경고만
                        if (material.materialName && !existingMaterialNames.includes(material.materialName)) {
                          warnings.push(`자재 이름 "${material.materialName}" 매칭 실패 (ID만으로 저장됨)`);
                          console.warn(`자재 이름 "${material.materialName}" 매칭 실패`);
                        }
                      }
                      
                      // sensors의 sensorId 검사 - ID는 엄격하게
                      for (const sensor of node.sensors || []) {
                        if (sensor.sensorId && !existingSensorIds.includes(sensor.sensorId)) {
                          throw new Error(`존재하지 않는 센서 ID: ${sensor.sensorId} (${sensor.sensorName})`);
                        }
                        // sensorName은 경고만
                        if (sensor.sensorName && !existingSensorNames.includes(sensor.sensorName)) {
                          warnings.push(`센서 이름 "${sensor.sensorName}" 매칭 실패 (ID만으로 저장됨)`);
                          console.warn(`센서 이름 "${sensor.sensorName}" 매칭 실패`);
                        }
                      }
                      
                      // plcs의 plcId 검사 - ID는 엄격하게
                      for (const plc of node.plcs || []) {
                        if (plc.plcId && !existingPLCIds.includes(plc.plcId)) {
                          throw new Error(`존재하지 않는 PLC ID: ${plc.plcId} (${plc.plcName})`);
                        }
                        // plcName은 경고만
                        if (plc.plcName && !existingPLCNames.includes(plc.plcName)) {
                          warnings.push(`PLC 이름 "${plc.plcName}" 매칭 실패 (ID만으로 저장됨)`);
                          console.warn(`PLC 이름 "${plc.plcName}" 매칭 실패`);
                        }
                      }
                      
                      // 누락된 필드 보완
                      node.inputs = node.inputs || [];
                      node.outputs = node.outputs || [];
                      node.sensors = node.sensors || [];
                      node.plcs = node.plcs || [];
                    }
                    
                    // 경고 메시지 표시
                    if (warnings.length > 0) {
                      console.warn('검증 경고:', warnings);
                      toast({
                        title: '⚠️ 경고',
                        description: `${warnings.length}개의 이름 매칭 실패 (ID로 저장됨)`,
                        duration: 3000,
                      });
                    }

                    // 연결선의 materialId도 검사 - ID는 엄격하게
                    for (const connection of parsedData.processConnections) {
                      if (connection.materialId && !existingMaterialIds.includes(connection.materialId)) {
                        throw new Error(`연결선에 존재하지 않는 자재 ID: ${connection.materialId} (${connection.materialName})`);
                      }
                      // 연결선의 materialName은 경고만
                      if (connection.materialName && !existingMaterialNames.includes(connection.materialName)) {
                        warnings.push(`연결선 자재 이름 "${connection.materialName}" 매칭 실패 (ID만으로 저장됨)`);
                        console.warn(`연결선 자재 이름 "${connection.materialName}" 매칭 실패`);
                      }
                      
                      // sourceProcessId와 targetProcessId가 실제 노드에 존재하는지 확인
                      const sourceExists = parsedData.processNodes.some(n => n.id === connection.sourceProcessId);
                      const targetExists = parsedData.processNodes.some(n => n.id === connection.targetProcessId);
                      
                      if (!sourceExists) {
                        throw new Error(`연결선의 sourceProcessId ${connection.sourceProcessId}가 존재하지 않습니다.`);
                      }
                      
                      if (!targetExists) {
                        throw new Error(`연결선의 targetProcessId ${connection.targetProcessId}가 존재하지 않습니다.`);
                      }
                    }
                    
                    // 검증 완료 메시지
                    console.log(`검증 완료: ${validNodesCount}/${totalNodesCount} 노드, ${parsedData.processConnections.length} 연결선`);
                    
                    toast({
                      title: '✅ 검증 완료',
                      description: `노드: ${validNodesCount}개, 연결선: ${parsedData.processConnections.length}개 모두 유효합니다.`,
                      duration: 2000,
                    });

                    // 2단계: 상태 적용
                    setProcessNodes(parsedData.processNodes);
                    setProcessConnections(parsedData.processConnections);
                    
                    // 3단계: 저장
                    await saveLayout();
                    
                    // 히스토리 다시 로드 (saveLayout과 동일한 키 생성 로직)
                    let historyKey = '';
                    if (context.line) {
                      historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop!.id}-line-${context.line.id}`;
                    } else if (context.workshop) {
                      historyKey = `layout-history-${context.factory.id}-workshop-${context.workshop.id}`;
                    } else {
                      historyKey = `layout-history-${context.factory.id}`;
                    }
                    
                    const reloadedHistory = JSON.parse(localStorage.getItem(historyKey) || '[]');
                    console.log('저장 후 다시 로드된 히스토리:', reloadedHistory.length, '개');
                    setLayoutHistory(reloadedHistory);
                    
                    // 4단계: 모달은 열어둠
                    // setShowCodeModal(false); // 창을 닫지 않음
                    
                    toast({
                      title: '저장 완료',
                      description: `${reloadedHistory.length}개 히스토리가 저장되었습니다.`,
                    });
                  } catch (error) {
                    console.error('검증/저장 오류:', error);
                    toast({
                      title: '검증 실패',
                      description: `코드 검증 실패: ${error.message}`,
                      variant: 'destructive',
                    });
                  }
                }} 
                className="w-full bg-purple-600 hover:bg-purple-700"
              >
                💾 저장 및 적용
              </Button>
              <div className="flex gap-2">
                <Button 
                  onClick={handleRestoreBackup} 
                  variant="outline" 
                  className="flex-1 border-orange-600 text-orange-600 hover:bg-orange-600 hover:text-white"
                >
                  이전으로 복원
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCodeModal(false)}
                  className="flex-1"
                >
                  닫기
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 자재 할당 모달 */}
      <Dialog open={showMaterialModal} onOpenChange={(open) => {
        setShowMaterialModal(open);
        if (!open) {
          setIsFromRightClick(false); // 모달 닫을 때 초기화
        }
      }}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">공정에 자재 할당</DialogTitle>
            <DialogDescription className="text-slate-300">
              선택한 공정에 자재를 할당하고 자동 연결을 설정합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedMaterialId || 'none'} onValueChange={(value) => setSelectedMaterialId(value === 'none' ? '' : value)}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue placeholder="자재 선택" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                <SelectItem value="none">
                  <div className="flex items-center gap-2 text-slate-400">
                    <div className="w-3 h-3 rounded border border-slate-500" />
                    미선택
                  </div>
                </SelectItem>
                {availableMaterials.map((material) => (
                  <SelectItem key={material.id} value={material.id}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded"
                        style={{ backgroundColor: material.color }}
                      />
                      {material.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Input
              type="number"
              placeholder="수량"
              value={materialQuantity}
              onChange={(e) => setMaterialQuantity(parseInt(e.target.value) || 1)}
              className="bg-slate-700 border-slate-600 text-white"
            />
            
            {!isFromRightClick && (
              <>
                <Select value={materialConnectionType} onValueChange={(value: 'incoming' | 'outgoing') => setMaterialConnectionType(value)}>
                  <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                    <SelectValue placeholder="연결 방향 선택" />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-700 border-slate-600">
                    <SelectItem value="incoming">들어오는 위치 (입력)</SelectItem>
                    <SelectItem value="outgoing">나가는 위치 (출력)</SelectItem>
                  </SelectContent>
                </Select>
                
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="autoConnect"
                    checked={autoConnectEnabled}
                    onChange={(e) => setAutoConnectEnabled(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="autoConnect" className="text-white text-sm">
                    자동 연결 활성화 (같은 자재를 사용하는 다른 공정과 자동 연결)
                  </label>
                </div>
              </>
            )}
            
            <div className="flex gap-2">
              <Button onClick={handleAddMaterialToNode} className="bg-blue-600 hover:bg-blue-700">
                {isFromRightClick ? '할당' : '할당 및 연결'}
              </Button>
              <Button onClick={handleShowSensorModal} variant="outline" className="border-green-600 text-green-600">
                센서 할당
              </Button>
              <Button onClick={handleShowPLCModal} variant="outline" className="border-yellow-600 text-yellow-600">
                PLC 할당
              </Button>
              <Button variant="outline" onClick={() => setShowMaterialModal(false)}>
                취소
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 센서 할당 모달 */}
      <Dialog open={showSensorModal} onOpenChange={(open) => {
        if (!open && selectedNodeForAssignment) {
          console.log('센서 모달 닫힘, selectedNodeForAssignment 유지');
        }
        setShowSensorModal(open);
      }}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">공정에 센서 할당</DialogTitle>
            <DialogDescription className="text-slate-300">
              선택한 공정에 센서를 할당합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedSensorId} onValueChange={setSelectedSensorId}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue placeholder="센서 선택" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                {availableSensors.map((sensor) => (
                  <SelectItem key={sensor.id} value={sensor.id}>
                    <div className="flex items-center gap-2">
                      <Gauge className="w-4 h-4 text-green-400" />
                      {sensor.name} ({sensor.type})
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button onClick={handleAddSensorToNode} className="bg-green-600 hover:bg-green-700">
                할당
              </Button>
              <Button variant="outline" onClick={() => setShowSensorModal(false)}>
                완료
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* PLC 할당 모달 */}
      <Dialog open={showPLCModal} onOpenChange={(open) => {
        if (!open && selectedNodeForAssignment) {
          console.log('PLC 모달 닫힘, selectedNodeForAssignment 유지');
        }
        setShowPLCModal(open);
      }}>
        <DialogContent className="bg-slate-800 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white">공정에 PLC 할당</DialogTitle>
            <DialogDescription className="text-slate-300">
              선택한 공정에 PLC를 할당합니다.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Select value={selectedPLCId} onValueChange={setSelectedPLCId}>
              <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                <SelectValue placeholder="PLC 선택" />
              </SelectTrigger>
              <SelectContent className="bg-slate-700 border-slate-600">
                {availablePLCs.map((plc) => (
                  <SelectItem key={plc.id} value={plc.id}>
                    <div className="flex items-center gap-2">
                      <Cpu className="w-4 h-4 text-yellow-400" />
                      {plc.name} ({plc.type})
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2">
              <Button onClick={handleAddPLCToNode} className="bg-yellow-600 hover:bg-yellow-700">
                할당
              </Button>
              <Button variant="outline" onClick={() => setShowPLCModal(false)}>
                완료
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 공정 세부정보 모달 */}
      <Dialog open={showProcessDetailModal} onOpenChange={setShowProcessDetailModal}>
        <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-white">공정 세부정보 편집</DialogTitle>
            <DialogDescription className="text-slate-300">
              공정의 상세 정보를 편집합니다. (더블클릭으로 접근)
            </DialogDescription>
          </DialogHeader>
          {selectedNodeForDetail && (
            <ProcessDetailForm 
              node={selectedNodeForDetail} 
              onUpdate={handleUpdateProcessDetails}
              onCancel={() => setShowProcessDetailModal(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* 마스터 데이터 추가 모달 */}
      <SimpleMasterDataModal
        isOpen={showMasterModal}
        onClose={() => setShowMasterModal(false)}
        context={context}
        onDataAdded={handleMasterDataAdded}
      />

      {/* 수정 모달 */}
      {showEditModal && editingItem && (
        <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
          <DialogContent className="bg-slate-800 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingItem.name} 수정
              </DialogTitle>
              <DialogDescription className="text-slate-300">
                항목 정보를 수정합니다.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-white mb-2">이름</label>
                <Input
                  defaultValue={editingItem.name}
                  onChange={(e) => {
                    setEditingItem({ ...editingItem, name: e.target.value });
                  }}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div>
                <label className="text-sm text-white mb-2">설명 (선택사항)</label>
                <Input
                  defaultValue={editingItem.description || ''}
                  onChange={(e) => {
                    setEditingItem({ ...editingItem, description: e.target.value });
                  }}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              {editingItem.type && (
                <div>
                  <label className="text-sm text-white mb-2">타입</label>
                  <Select 
                    defaultValue={editingItem.type}
                    onValueChange={(value) => {
                      setEditingItem({ ...editingItem, type: value });
                    }}
                  >
                    <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      {editingItem.type === 'raw_material' || editingItem.type === 'semi_finished' || editingItem.type === 'finished_product' ? (
                        <>
                          <SelectItem value="raw_material">원자재</SelectItem>
                          <SelectItem value="semi_finished">반제품</SelectItem>
                          <SelectItem value="finished_product">완제품</SelectItem>
                        </>
                      ) : (
                        <>
                          <SelectItem value="input">입력</SelectItem>
                          <SelectItem value="output">출력</SelectItem>
                          <SelectItem value="controller">컨트롤러</SelectItem>
                        </>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              )}
              {editingItem.unit && (
                <div>
                  <label className="text-sm text-white mb-2">단위</label>
                  <Input
                    defaultValue={editingItem.unit}
                    onChange={(e) => {
                      setEditingItem({ ...editingItem, unit: e.target.value });
                    }}
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                </div>
              )}
              <div className="flex gap-2">
                <Button 
                  onClick={async () => {
                    try {
                      const factories = await dictFactoryApi.getFactories();
                      const factory = factories.find(f => f.id === context.factory.id);
                      
                      if (factory) {
                        if (editingItem.id.startsWith('material-')) {
                          factory.data.materials[editingItem.id] = editingItem;
                        } else if (editingItem.id.startsWith('sensor-')) {
                          factory.data.sensors[editingItem.id] = editingItem;
                        } else if (editingItem.id.startsWith('plc-')) {
                          factory.data.plcs[editingItem.id] = editingItem;
                        }
                        
                        await dictFactoryApi.updateFactory(factory);
                        
                        // fresh 데이터 업데이트
                        setFreshMaterials(Object.values(factory.data.materials || {}));
                        setFreshSensors(Object.values(factory.data.sensors || {}));
                        setFreshPLCs(Object.values(factory.data.plcs || {}));
                      }
                      
                      setShowEditModal(false);
                      setEditingItem(null);
                      
                      toast({
                        title: '성공',
                        description: '항목이 수정되었습니다.',
                      });
                    } catch (error) {
                      console.error('수정 오류:', error);
                      toast({
                        title: '오류',
                        description: '항목 수정에 실패했습니다.',
                        variant: 'destructive',
                      });
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  수정
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingItem(null);
                  }}
                >
                  취소
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* 우클릭 컨텍스트 메뉴 */}
      {contextMenu && (
        <div
          className="fixed z-50 bg-slate-700 border border-slate-600 rounded-lg shadow-lg py-2 min-w-[150px]"
          style={{
            left: contextMenu.x,
            top: contextMenu.y,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.type === 'empty' ? (
            <>
              <div
                className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2"
                onClick={() => {
                  setShowMasterModal(true);
                  setContextMenu(null);
                }}
              >
                <Plus className="w-4 h-4" />
                <span className="text-white text-sm">추가</span>
              </div>
              <div
                className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2"
                onClick={handleRefreshLeftSidebar}
              >
                <RotateCcw className="w-4 h-4" />
                <span className="text-white text-sm">새로고침</span>
              </div>
              {copiedItem && (
                <div
                  className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2"
                  onClick={handlePasteItem}
                >
                  <span className="text-white text-sm">붙여넣기</span>
                </div>
              )}
            </>
          ) : contextMenu.type === 'process' ? (
            // 공정은 속성만 표시
            <div
              className="px-4 py-2 text-white text-sm"
              onClick={(e) => {
                e.stopPropagation();
                setProcessProperties(contextMenu.item);
                setShowProcessPropertiesModal(true);
                setContextMenu(null);
              }}
            >
              <span>속성 보기</span>
            </div>
          ) : (
            <>
              <div
                className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2"
                onClick={handleEditItem}
              >
                <Edit3 className="w-4 h-4" />
                <span className="text-white text-sm">수정</span>
              </div>
              <div
                className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2"
                onClick={handleCopyItem}
              >
                <span className="text-white text-sm">복사</span>
              </div>
              {copiedItem && (
                <div
                  className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2"
                  onClick={handlePasteItem}
                >
                  <span className="text-white text-sm">붙여넣기</span>
                </div>
              )}
              <div
                className="px-4 py-2 hover:bg-slate-600 cursor-pointer flex items-center gap-2 text-red-400"
                onClick={handleDeleteItem}
              >
                <Trash2 className="w-4 h-4" />
                <span className="text-sm">삭제</span>
              </div>
            </>
          )}
        </div>
      )}

      {/* 공정 속성 모달 */}
      {showProcessPropertiesModal && processProperties && (
        <Dialog open={showProcessPropertiesModal} onOpenChange={setShowProcessPropertiesModal}>
          <DialogContent className="bg-slate-800 border-slate-700 max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white flex items-center gap-2">
                <Wrench className="w-5 h-5" />
                공정 속성
              </DialogTitle>
              <DialogDescription className="text-slate-300">
                공정 정보를 확인합니다.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-300 mb-1 block">공정 이름</label>
                <div className="bg-slate-700 px-3 py-2 rounded border border-slate-600 text-white">
                  {processProperties.processName || processProperties.name}
                </div>
              </div>
              
              {processProperties.description && (
                <div>
                  <label className="text-sm text-slate-300 mb-1 block">설명</label>
                  <div className="bg-slate-700 px-3 py-2 rounded border border-slate-600 text-white">
                    {processProperties.description}
                  </div>
                </div>
              )}

              <div>
                <label className="text-sm text-slate-300 mb-1 block">색상</label>
                <div className="flex items-center gap-2">
                  <div
                    className="w-6 h-6 rounded border border-slate-600"
                    style={{ backgroundColor: processProperties.processColor || processProperties.color }}
                  />
                  <span className="text-slate-400 text-sm">
                    {processProperties.processColor || processProperties.color}
                  </span>
                </div>
              </div>

              {processProperties.estimatedDuration && (
                <div>
                  <label className="text-sm text-slate-300 mb-1 block">예상 소요 시간</label>
                  <div className="bg-slate-700 px-3 py-2 rounded border border-slate-600 text-white">
                    {processProperties.estimatedDuration}분
                  </div>
                </div>
              )}

              {processProperties.standardCycleTime && (
                <div>
                  <label className="text-sm text-slate-300 mb-1 block">표준 사이클 타임</label>
                  <div className="bg-slate-700 px-3 py-2 rounded border border-slate-600 text-white">
                    {processProperties.standardCycleTime}초
                  </div>
                </div>
              )}

              {processProperties.hourlyCapacity && (
                <div>
                  <label className="text-sm text-slate-300 mb-1 block">시간당 처리 용량</label>
                  <div className="bg-slate-700 px-3 py-2 rounded border border-slate-600 text-white">
                    {processProperties.hourlyCapacity}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button 
                  onClick={() => {
                    setShowProcessPropertiesModal(false);
                    setProcessProperties(null);
                  }}
                >
                  닫기
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

// 향상된 공정 노드 컴포넌트
interface EnhancedProcessNodeProps {
  node: ProcessNode;
  isSelected: boolean;
  canvasMode: CanvasMode;
  onDrag: (position: { x: number; y: number }) => void;
  onClick: (e: React.MouseEvent) => void;
  onRightClick: (e: React.MouseEvent) => void;
  onDoubleClick: () => void;
}

const EnhancedProcessNode: React.FC<EnhancedProcessNodeProps> = ({ 
  node, 
  isSelected, 
  canvasMode, 
  onDrag, 
  onClick,
  onRightClick,
  onDoubleClick 
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const handleMouseDown = (e: React.MouseEvent) => {
    if (canvasMode === 'move' || canvasMode === 'select') {
      setIsDragging(true);
      setDragStart({
        x: e.clientX - node.position.x,
        y: e.clientY - node.position.y
      });
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging && (canvasMode === 'move' || canvasMode === 'select')) {
      onDrag({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  const getCursorStyle = () => {
    if (canvasMode === 'move') return 'cursor-move';
    if (canvasMode === 'connect') return 'cursor-pointer';
    return 'cursor-pointer';
  };

  // 드래그 중일 때는 간소화된 버전 표시
  if (isDragging) {
    return (
      <div
        className={`absolute border-2 border-dashed rounded-lg select-none ${
          isSelected ? 'border-blue-400' : 'border-slate-500'
        } ${getCursorStyle()}`}
        style={{
          left: node.position.x,
          top: node.position.y,
          borderColor: isSelected ? '#60A5FA' : node.processColor,
          minWidth: '120px',
          opacity: 0.5,
          background: 'rgba(0, 0, 0, 0.3)'
        }}
        onMouseDown={handleMouseDown}
        onClick={onClick}
        onContextMenu={onRightClick}
        onDoubleClick={onDoubleClick}
      >
        {/* 드래그 중에는 이름만 표시 */}
        <div className="text-white font-medium text-sm p-2">
          {node.processName}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`absolute bg-slate-800 border-2 rounded-lg p-3 select-none transition-all duration-200 ${
        isSelected 
          ? 'border-blue-400 shadow-lg shadow-blue-400/20 scale-105' 
          : 'border-slate-600 hover:border-slate-500'
      } ${getCursorStyle()}`}
      style={{
        left: node.position.x,
        top: node.position.y,
        borderColor: isSelected ? '#60A5FA' : node.processColor,
        minWidth: '120px',
        maxWidth: '180px'
      }}
      onMouseDown={handleMouseDown}
      onClick={onClick}
      onContextMenu={onRightClick}
      onDoubleClick={onDoubleClick}
    >
      {/* 노드 헤더 */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-white font-medium text-sm truncate">
          {node.processName}
        </div>
        {canvasMode === 'connect' && (
          <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
        )}
      </div>
      
      {/* 예상 소요시간 */}
      {node.estimatedDuration && (
        <div className="text-slate-400 text-xs mb-2 flex items-center gap-1">
          <span>⏱️</span>
          <span>{node.estimatedDuration}분</span>
        </div>
      )}

      {/* 입력 포트들 */}
      <div className="flex flex-col gap-1 mb-2">
        {node.inputs.map((input, index) => (
          <div key={input.id} className="flex items-center gap-2 text-xs">
            <div 
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: input.materialColor }}
            />
            <span className="text-slate-300 truncate">
              {input.materialName} ({input.quantity})
            </span>
          </div>
        ))}
      </div>

      {/* 출력 포트들 */}
      <div className="flex flex-col gap-1 mb-2">
        {node.outputs.map((output, index) => (
          <div key={output.id} className="flex items-center gap-2 text-xs justify-end">
            <span className="text-slate-300 truncate">
              {output.materialName} ({output.quantity})
            </span>
            <div 
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: output.materialColor }}
            />
          </div>
        ))}
      </div>

      {/* 센서들 */}
      {node.sensors && node.sensors.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {node.sensors.map((sensor) => (
            <Badge
              key={sensor.id}
              variant="outline"
              className="text-xs border-green-400 text-green-400"
            >
              <Gauge className="w-3 h-3 mr-1" />
              {sensor.sensorName}
            </Badge>
          ))}
        </div>
      )}

      {/* PLC들 */}
      {node.plcs && node.plcs.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {node.plcs.map((plc) => (
            <Badge
              key={plc.id}
              variant="outline"
              className="text-xs border-yellow-400 text-yellow-400"
            >
              <Cpu className="w-3 h-3 mr-1" />
              {plc.plcName}
            </Badge>
          ))}
        </div>
      )}

      {/* 하단 색상 바 */}
      <div
        className="w-full h-1 rounded mt-2"
        style={{ backgroundColor: node.processColor }}
      />
      {/* 연결 포인트들 */}
      <div className="absolute left-0 top-1/2 w-2 h-2 bg-blue-400 rounded-full transform -translate-x-1 -translate-y-1/2" />
      <div className="absolute right-0 top-1/2 w-2 h-2 bg-green-400 rounded-full transform translate-x-1 -translate-y-1/2" />
    </div>
  );
};

// 공정 세부정보 편집 폼 컴포넌트
interface ProcessDetailFormProps {
  node: ProcessNode;
  onUpdate: (node: ProcessNode) => void;
  onCancel: () => void;
}

const ProcessDetailForm: React.FC<ProcessDetailFormProps> = ({ node, onUpdate, onCancel }) => {
  const [formData, setFormData] = useState({
    processName: node.processName,
    estimatedDuration: node.estimatedDuration || 0,
    standardCycleTime: node.standardCycleTime || 0,
    standardSetupTime: node.standardSetupTime || 0,
    hourlyCapacity: node.hourlyCapacity || 0,
    physicalAssetId: node.physicalAssetId || '',
    sensorGroupId: node.sensorGroupId || '',
    parallelProcessing: node.parallelProcessing || false
  });

  const handleSubmit = () => {
    const updatedNode: ProcessNode = {
      ...node,
      ...formData
    };
    onUpdate(updatedNode);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-white text-sm mb-2 block">공정명</label>
          <Input
            value={formData.processName}
            onChange={(e) => setFormData(prev => ({ ...prev, processName: e.target.value }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div>
          <label className="text-white text-sm mb-2 block">예상 소요시간 (분)</label>
          <Input
            type="number"
            value={formData.estimatedDuration}
            onChange={(e) => setFormData(prev => ({ ...prev, estimatedDuration: parseInt(e.target.value) || 0 }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div>
          <label className="text-white text-sm mb-2 block">표준 사이클 타임 (초)</label>
          <Input
            type="number"
            value={formData.standardCycleTime}
            onChange={(e) => setFormData(prev => ({ ...prev, standardCycleTime: parseInt(e.target.value) || 0 }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div>
          <label className="text-white text-sm mb-2 block">표준 셋업 타임 (초)</label>
          <Input
            type="number"
            value={formData.standardSetupTime}
            onChange={(e) => setFormData(prev => ({ ...prev, standardSetupTime: parseInt(e.target.value) || 0 }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div>
          <label className="text-white text-sm mb-2 block">시간당 처리 용량</label>
          <Input
            type="number"
            value={formData.hourlyCapacity}
            onChange={(e) => setFormData(prev => ({ ...prev, hourlyCapacity: parseInt(e.target.value) || 0 }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div>
          <label className="text-white text-sm mb-2 block">물리적 자산 ID</label>
          <Input
            value={formData.physicalAssetId}
            onChange={(e) => setFormData(prev => ({ ...prev, physicalAssetId: e.target.value }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div>
          <label className="text-white text-sm mb-2 block">센서 그룹 ID</label>
          <Input
            value={formData.sensorGroupId}
            onChange={(e) => setFormData(prev => ({ ...prev, sensorGroupId: e.target.value }))}
            className="bg-slate-700 border-slate-600 text-white"
          />
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            id="parallelProcessing"
            checked={formData.parallelProcessing}
            onChange={(e) => setFormData(prev => ({ ...prev, parallelProcessing: e.target.checked }))}
            className="rounded"
          />
          <label htmlFor="parallelProcessing" className="text-white text-sm">
            병렬 처리 가능
          </label>
        </div>
      </div>
      
      <div className="flex gap-2 pt-4">
        <Button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700">
          저장
        </Button>
        <Button variant="outline" onClick={onCancel}>
          취소
        </Button>
      </div>
    </div>
  );
};

// 미니맵 컴포넌트
interface MinimapProps {
  processNodes: ProcessNode[];
  onPan: (offset: { x: number; y: number }) => void;
}

const Minimap: React.FC<MinimapProps> = ({ processNodes, onPan }) => {
  const minimapRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // 미니맵 크기
  const MINIMAP_WIDTH = 200;
  const MINIMAP_HEIGHT = 150;

  // 전체 캔버스 크기 계산
  const bounds = processNodes.reduce(
    (acc, node) => ({
      minX: Math.min(acc.minX, node.position.x),
      minY: Math.min(acc.minY, node.position.y),
      maxX: Math.max(acc.maxX, node.position.x + 180),
      maxY: Math.max(acc.maxY, node.position.y + 150),
    }),
    { minX: 0, minY: 0, maxX: 1000, maxY: 1000 }
  );

  const canvasWidth = bounds.maxX - bounds.minX;
  const canvasHeight = bounds.maxY - bounds.minY;

  const scaleX = MINIMAP_WIDTH / Math.max(canvasWidth, MINIMAP_WIDTH);
  const scaleY = MINIMAP_HEIGHT / Math.max(canvasHeight, MINIMAP_HEIGHT);
  const scale = Math.min(scaleX, scaleY);

  // 뷰포트 영역 계산 (현재 화면이 보이는 영역)
  const viewportSize = {
    width: window.innerWidth - 320, // 좌측 사이드바 제외
    height: window.innerHeight - 200 // 상단 바 제외
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX,
      y: e.clientY
    });
    e.preventDefault();
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (isDragging && minimapRef.current) {
      const deltaX = e.clientX - dragStart.x;
      const deltaY = e.clientY - dragStart.y;
      
      // 미니맵 좌표를 실제 캔버스 좌표로 변환
      const realDeltaX = deltaX / scale;
      const realDeltaY = deltaY / scale;
      
      onPan({ x: -realDeltaX, y: -realDeltaY });
      
      setDragStart({
        x: e.clientX,
        y: e.clientY
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging, dragStart]);

  return (
    <div 
      ref={minimapRef}
      className="bg-slate-800/90 border border-slate-600 rounded-lg p-2 cursor-pointer"
      style={{
        width: '200px',
        height: '150px',
        minWidth: '200px',
        minHeight: '150px',
        maxWidth: '200px',
        maxHeight: '150px'
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="text-white text-xs mb-2 flex items-center justify-between">
        <span>미니맵</span>
      </div>
      <div className="relative w-full h-full bg-slate-900/50 rounded overflow-hidden">
        {/* 모든 노드를 점으로 표시 */}
        {processNodes.map((node) => (
          <div
            key={node.id}
            className="absolute w-2 h-2 rounded"
            style={{
              backgroundColor: node.processColor,
              left: (node.position.x - bounds.minX) * scale + 'px',
              top: (node.position.y - bounds.minY) * scale + 'px',
            }}
          />
        ))}
        
        {/* 뷰포트 영역 표시 (사각형) */}
        <div
          className="absolute border-2 border-blue-400 bg-blue-400/20"
          style={{
            left: (viewportSize.width * 0.1) + 'px',
            top: (viewportSize.height * 0.1) + 'px',
            width: viewportSize.width * scale + 'px',
            height: viewportSize.height * scale + 'px',
          }}
        />
      </div>
    </div>
  );
};