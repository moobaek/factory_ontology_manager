import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { 
  Factory, 
  Workshop, 
  ProductionLine, 
  HierarchyNode, 
  CurrentContext,
  BreadcrumbItem 
} from '@/types/hierarchical-factory';
import { hierarchicalFactoryApi } from '@/lib/hierarchical-api';
import { simpleFactoryApi } from '@/lib/simple-api';
import { 
  Plus, 
  Settings, 
  Factory as FactoryIcon, 
  Building2, 
  Zap, 
  ChevronRight,
  ChevronDown,
  Loader2,
  Home,
  Edit,
  Trash2
} from 'lucide-react';

interface HierarchicalFactoryManagerProps {
  onContextSelect: (context: CurrentContext) => void;
  onSettingsOpen: (context: CurrentContext) => void;
}

export const HierarchicalFactoryManager: React.FC<HierarchicalFactoryManagerProps> = ({
  onContextSelect,
  onSettingsOpen
}) => {
  const [factories, setFactories] = useState<Factory[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [lines, setLines] = useState<ProductionLine[]>([]);
  const [hierarchyTree, setHierarchyTree] = useState<HierarchyNode[]>([]);
  const [currentContext, setCurrentContext] = useState<CurrentContext>({ breadcrumbs: [] });
  const [isLoading, setIsLoading] = useState(true);
  
  // Modal states
  const [isCreateFactoryOpen, setIsCreateFactoryOpen] = useState(false);
  const [isCreateWorkshopOpen, setIsCreateWorkshopOpen] = useState(false);
  const [isCreateLineOpen, setIsCreateLineOpen] = useState(false);
  
  // Form states
  const [newFactoryName, setNewFactoryName] = useState('');
  const [newFactoryDescription, setNewFactoryDescription] = useState('');
  const [newWorkshopName, setNewWorkshopName] = useState('');
  const [newWorkshopDescription, setNewWorkshopDescription] = useState('');
  const [newWorkshopColor, setNewWorkshopColor] = useState('#3B82F6');
  const [newLineName, setNewLineName] = useState('');
  const [newLineDescription, setNewLineDescription] = useState('');
  const [newLineColor, setNewLineColor] = useState('#10B981');
  
  const { toast } = useToast();

  useEffect(() => {
    loadFactories();
  }, []);

  useEffect(() => {
    buildHierarchyTree();
  }, [factories, workshops, lines]);

  const loadFactories = async () => {
    try {
      setIsLoading(true);
      const factoryData = await simpleFactoryApi.getFactories();
      setFactories(factoryData);
    } catch (error) {
      console.error('Failed to load factories:', error);
      toast({
        title: '오류',
        description: '공장 목록을 불러오는데 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadWorkshops = async (factoryId: string) => {
    try {
      const workshopData = await simpleFactoryApi.getWorkshops(factoryId);
      setWorkshops(workshopData);
    } catch (error) {
      console.error('Failed to load workshops:', error);
      toast({
        title: '오류',
        description: '작업장 목록을 불러오는데 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const loadProductionLines = async (workshopId: string) => {
    try {
      const lineData = await simpleFactoryApi.getProductionLines(workshopId);
      setLines(lineData);
    } catch (error) {
      console.error('Failed to load production lines:', error);
      toast({
        title: '오류',
        description: '생산라인 목록을 불러오는데 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const buildHierarchyTree = () => {
    const tree: HierarchyNode[] = factories.map(factory => ({
      id: factory.id,
      name: factory.name,
      type: 'factory',
      children: workshops
        .filter(workshop => workshop.factory_id === factory.id)
        .map(workshop => ({
          id: workshop.id,
          name: workshop.name,
          type: 'workshop',
          parentId: factory.id,
          color: workshop.color,
          children: lines
            .filter(line => line.workshop_id === workshop.id)
            .map(line => ({
              id: line.id,
              name: line.name,
              type: 'line',
              parentId: workshop.id,
              color: line.color,
            }))
        }))
    }));
    setHierarchyTree(tree);
  };

  const handleCreateFactory = async () => {
    if (!newFactoryName.trim()) {
      toast({
        title: '오류',
        description: '공장 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const newFactory = await simpleFactoryApi.createFactory(
        newFactoryName.trim(),
        newFactoryDescription.trim() || undefined
      );
      
      setFactories(prev => [newFactory, ...prev]);
      setNewFactoryName('');
      setNewFactoryDescription('');
      setIsCreateFactoryOpen(false);
      
      toast({
        title: '성공',
        description: '새 공장이 생성되었습니다.',
      });
    } catch (error) {
      console.error('Failed to create factory:', error);
      toast({
        title: '오류',
        description: '공장 생성에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateWorkshop = async () => {
    if (!newWorkshopName.trim() || !currentContext.factory) {
      toast({
        title: '오류',
        description: '작업장 이름을 입력하고 공장을 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const newWorkshop = await simpleFactoryApi.createWorkshop({
        factory_id: currentContext.factory.id,
        name: newWorkshopName.trim(),
        description: newWorkshopDescription.trim() || undefined,
        color: newWorkshopColor
      });
      
      setWorkshops(prev => [newWorkshop, ...prev]);
      setNewWorkshopName('');
      setNewWorkshopDescription('');
      setNewWorkshopColor('#3B82F6');
      setIsCreateWorkshopOpen(false);
      
      toast({
        title: '성공',
        description: '새 작업장이 생성되었습니다.',
      });
    } catch (error) {
      console.error('Failed to create workshop:', error);
      toast({
        title: '오류',
        description: '작업장 생성에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateLine = async () => {
    if (!newLineName.trim() || !currentContext.workshop) {
      toast({
        title: '오류',
        description: '생산라인 이름을 입력하고 작업장을 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const newLine = await simpleFactoryApi.createProductionLine({
        workshop_id: currentContext.workshop.id,
        name: newLineName.trim(),
        description: newLineDescription.trim() || undefined,
        color: newLineColor
      });
      
      setLines(prev => [newLine, ...prev]);
      setNewLineName('');
      setNewLineDescription('');
      setNewLineColor('#10B981');
      setIsCreateLineOpen(false);
      
      toast({
        title: '성공',
        description: '새 생산라인이 생성되었습니다.',
      });
    } catch (error) {
      console.error('Failed to create production line:', error);
      toast({
        title: '오류',
        description: '생산라인 생성에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleNodeClick = async (node: HierarchyNode) => {
    let newContext: CurrentContext = { breadcrumbs: [] };
    
    if (node.type === 'factory') {
      const factory = factories.find(f => f.id === node.id);
      if (factory) {
        newContext = {
          factory,
          breadcrumbs: [{ id: factory.id, name: factory.name, type: 'factory' }]
        };
        await loadWorkshops(factory.id);
      }
    } else if (node.type === 'workshop') {
      const workshop = workshops.find(w => w.id === node.id);
      const factory = factories.find(f => f.id === workshop?.factory_id);
      if (workshop && factory) {
        newContext = {
          factory,
          workshop,
          breadcrumbs: [
            { id: factory.id, name: factory.name, type: 'factory' },
            { id: workshop.id, name: workshop.name, type: 'workshop' }
          ]
        };
        await loadProductionLines(workshop.id);
      }
    } else if (node.type === 'line') {
      const line = lines.find(l => l.id === node.id);
      const workshop = workshops.find(w => w.id === line?.workshop_id);
      const factory = factories.find(f => f.id === workshop?.factory_id);
      if (line && workshop && factory) {
        newContext = {
          factory,
          workshop,
          line,
          breadcrumbs: [
            { id: factory.id, name: factory.name, type: 'factory' },
            { id: workshop.id, name: workshop.name, type: 'workshop' },
            { id: line.id, name: line.name, type: 'line' }
          ]
        };
      }
    }
    
    setCurrentContext(newContext);
  };

  const handleCanvasAccess = (context: CurrentContext) => {
    onContextSelect(context);
  };

  const handleSettingsClick = () => {
    if (currentContext.factory) {
      onSettingsOpen(currentContext);
    } else {
      toast({
        title: '알림',
        description: '먼저 공장을 선택해주세요.',
        variant: 'destructive',
      });
    }
  };

  const renderHierarchyNode = (node: HierarchyNode, level: number = 0) => {
    const Icon = node.type === 'factory' ? FactoryIcon : 
                 node.type === 'workshop' ? Building2 : Zap;
    
    return (
      <div key={node.id} className="space-y-1">
        <div
          className={`flex items-center space-x-2 p-2 rounded cursor-pointer hover:bg-secondary/50 ${
            level > 0 ? `ml-${level * 4}` : ''
          }`}
          onClick={() => handleNodeClick(node)}
        >
          <Icon className="h-4 w-4" style={{ color: node.color }} />
          <span className="text-sm font-medium">{node.name}</span>
          {node.type === 'line' && (
            <Badge variant="outline" className="text-xs">
              라인
            </Badge>
          )}
        </div>
        {node.children && node.children.map(child => 
          renderHierarchyNode(child, level + 1)
        )}
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>공장 목록을 불러오는 중...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-primary bg-clip-text text-transparent">
            계층적 공장 관리 시스템
          </h1>
          <p className="text-muted-foreground">
            공장 → 작업장 → 생산라인 구조로 체계적인 관리
          </p>
        </div>

        {/* Breadcrumb */}
        {currentContext.breadcrumbs.length > 0 && (
          <div className="flex items-center space-x-2 mb-6 p-3 bg-secondary/20 rounded-lg">
            <Home className="h-4 w-4" />
            {currentContext.breadcrumbs.map((item, index) => (
              <React.Fragment key={item.id}>
                {index > 0 && <ChevronRight className="h-4 w-4 text-muted-foreground" />}
                <span className="text-sm font-medium">{item.name}</span>
              </React.Fragment>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Hierarchy Tree */}
          <Card className="factory-toolbar">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>공장 계층 구조</span>
                <div className="flex space-x-2">
                  <Dialog open={isCreateFactoryOpen} onOpenChange={setIsCreateFactoryOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="outline">
                        <Plus className="h-4 w-4 mr-1" />
                        공장
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>새 공장 만들기</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="factory-name">공장 이름</Label>
                          <Input
                            id="factory-name"
                            value={newFactoryName}
                            onChange={(e) => setNewFactoryName(e.target.value)}
                            placeholder="공장 이름을 입력하세요"
                          />
                        </div>
                        <div>
                          <Label htmlFor="factory-description">설명</Label>
                          <Textarea
                            id="factory-description"
                            value={newFactoryDescription}
                            onChange={(e) => setNewFactoryDescription(e.target.value)}
                            placeholder="공장에 대한 설명을 입력하세요"
                            rows={3}
                          />
                        </div>
                        <div className="flex justify-end space-x-2">
                          <Button variant="outline" onClick={() => setIsCreateFactoryOpen(false)}>
                            취소
                          </Button>
                          <Button onClick={handleCreateFactory}>
                            생성
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  
                  {currentContext.factory && (
                    <Dialog open={isCreateWorkshopOpen} onOpenChange={setIsCreateWorkshopOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline">
                          <Plus className="h-4 w-4 mr-1" />
                          작업장
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>새 작업장 만들기</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="workshop-name">작업장 이름</Label>
                            <Input
                              id="workshop-name"
                              value={newWorkshopName}
                              onChange={(e) => setNewWorkshopName(e.target.value)}
                              placeholder="작업장 이름을 입력하세요"
                            />
                          </div>
                          <div>
                            <Label htmlFor="workshop-color">색상</Label>
                            <div className="flex space-x-2">
                              <Input
                                type="color"
                                value={newWorkshopColor}
                                onChange={(e) => setNewWorkshopColor(e.target.value)}
                                className="w-16 h-10"
                              />
                              <Input
                                value={newWorkshopColor}
                                onChange={(e) => setNewWorkshopColor(e.target.value)}
                                placeholder="#3B82F6"
                                className="flex-1"
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="workshop-description">설명</Label>
                            <Textarea
                              id="workshop-description"
                              value={newWorkshopDescription}
                              onChange={(e) => setNewWorkshopDescription(e.target.value)}
                              placeholder="작업장에 대한 설명을 입력하세요"
                              rows={3}
                            />
                          </div>
                          <div className="flex justify-end space-x-2">
                            <Button variant="outline" onClick={() => setIsCreateWorkshopOpen(false)}>
                              취소
                            </Button>
                            <Button onClick={handleCreateWorkshop}>
                              생성
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                  
                  {currentContext.workshop && (
                    <Dialog open={isCreateLineOpen} onOpenChange={setIsCreateLineOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline">
                          <Plus className="h-4 w-4 mr-1" />
                          라인
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>새 생산라인 만들기</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <Label htmlFor="line-name">생산라인 이름</Label>
                            <Input
                              id="line-name"
                              value={newLineName}
                              onChange={(e) => setNewLineName(e.target.value)}
                              placeholder="생산라인 이름을 입력하세요"
                            />
                          </div>
                          <div>
                            <Label htmlFor="line-color">색상</Label>
                            <div className="flex space-x-2">
                              <Input
                                type="color"
                                value={newLineColor}
                                onChange={(e) => setNewLineColor(e.target.value)}
                                className="w-16 h-10"
                              />
                              <Input
                                value={newLineColor}
                                onChange={(e) => setNewLineColor(e.target.value)}
                                placeholder="#10B981"
                                className="flex-1"
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="line-description">설명</Label>
                            <Textarea
                              id="line-description"
                              value={newLineDescription}
                              onChange={(e) => setNewLineDescription(e.target.value)}
                              placeholder="생산라인에 대한 설명을 입력하세요"
                              rows={3}
                            />
                          </div>
                          <div className="flex justify-end space-x-2">
                            <Button variant="outline" onClick={() => setIsCreateLineOpen(false)}>
                              취소
                            </Button>
                            <Button onClick={handleCreateLine}>
                              생성
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {hierarchyTree.length === 0 ? (
                <div className="text-center py-8">
                  <FactoryIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">공장이 없습니다</h3>
                  <p className="text-muted-foreground mb-4">
                    첫 번째 공장을 만들어 시작해보세요!
                  </p>
                  <Button onClick={() => setIsCreateFactoryOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    첫 공장 만들기
                  </Button>
                </div>
              ) : (
                <ScrollArea className="h-96">
                  <div className="space-y-2">
                    {hierarchyTree.map(node => renderHierarchyNode(node))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>

          {/* Right Panel - Current Context Info */}
          <Card className="factory-toolbar">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>현재 선택</span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSettingsClick}
                  disabled={!currentContext.factory}
                >
                  <Settings className="h-4 w-4 mr-1" />
                  설정
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {currentContext.factory ? (
                <div className="space-y-4">
                  <div className="p-4 border rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <FactoryIcon className="h-5 w-5" />
                      <h3 className="font-semibold">{currentContext.factory.name}</h3>
                    </div>
                    {currentContext.factory.description && (
                      <p className="text-sm text-muted-foreground">
                        {currentContext.factory.description}
                      </p>
                    )}
                    <div className="mt-3">
                      <Button 
                        onClick={() => handleCanvasAccess(currentContext)}
                        variant="outline"
                        size="sm"
                        className="w-full"
                      >
                        공장 레벨 캔버스
                      </Button>
                    </div>
                  </div>

                  {currentContext.workshop && (
                    <div className="p-4 border rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Building2 className="h-5 w-5" style={{ color: currentContext.workshop.color }} />
                        <h3 className="font-semibold">{currentContext.workshop.name}</h3>
                      </div>
                      {currentContext.workshop.description && (
                        <p className="text-sm text-muted-foreground">
                          {currentContext.workshop.description}
                        </p>
                      )}
                      <div className="mt-3">
                        <Button 
                          onClick={() => handleCanvasAccess(currentContext)}
                          variant="outline"
                          size="sm"
                          className="w-full"
                        >
                          작업장 레벨 캔버스
                        </Button>
                      </div>
                    </div>
                  )}

                  {currentContext.line && (
                    <div className="p-4 border rounded-lg">
                      <div className="flex items-center space-x-2 mb-2">
                        <Zap className="h-5 w-5" style={{ color: currentContext.line.color }} />
                        <h3 className="font-semibold">{currentContext.line.name}</h3>
                      </div>
                      {currentContext.line.description && (
                        <p className="text-sm text-muted-foreground">
                          {currentContext.line.description}
                        </p>
                      )}
                      <div className="mt-3">
                        <Button 
                          onClick={() => handleCanvasAccess(currentContext)}
                          className="w-full"
                        >
                          생산라인 캔버스
                        </Button>
                      </div>
                    </div>
                  )}

                  {!currentContext.workshop && (
                    <div className="text-center py-8">
                      <Building2 className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                      <p className="text-muted-foreground mb-4">
                        작업장을 선택하거나 생성하세요.
                      </p>
                      <p className="text-xs text-muted-foreground">
                        각 단계에서 캔버스에 접근할 수 있습니다.
                      </p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FactoryIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    공장을 선택해주세요.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};