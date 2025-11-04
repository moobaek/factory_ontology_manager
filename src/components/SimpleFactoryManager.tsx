import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Plus, Factory, Settings, Wrench, Zap } from 'lucide-react';
import { dictFactoryApi } from '@/lib/dict-api';
import { SimpleFactory, SimpleWorkshop, SimpleProductionLine } from '@/types/simple-factory';
import { SimpleFactoryCanvas } from '@/components/SimpleFactoryCanvas';

interface CurrentContext {
  factory: SimpleFactory;
  workshop?: SimpleWorkshop;
  line?: SimpleProductionLine;
}

export const SimpleFactoryManager: React.FC = () => {
  const [factories, setFactories] = useState<SimpleFactory[]>([]);
  const [currentContext, setCurrentContext] = useState<CurrentContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showCanvas, setShowCanvas] = useState(false);
  
  // 새 공장 생성 상태
  const [showCreateFactory, setShowCreateFactory] = useState(false);
  const [newFactoryName, setNewFactoryName] = useState('');
  const [newFactoryDescription, setNewFactoryDescription] = useState('');
  
  // 새 작업장 생성 상태
  const [showCreateWorkshop, setShowCreateWorkshop] = useState(false);
  const [newWorkshopName, setNewWorkshopName] = useState('');
  const [newWorkshopDescription, setNewWorkshopDescription] = useState('');
  const [newWorkshopColor, setNewWorkshopColor] = useState('#3B82F6');
  
  // 새 생산라인 생성 상태
  const [showCreateLine, setShowCreateLine] = useState(false);
  const [newLineName, setNewLineName] = useState('');
  const [newLineDescription, setNewLineDescription] = useState('');
  const [newLineColor, setNewLineColor] = useState('#10B981');

  const { toast } = useToast();

  useEffect(() => {
    loadFactories();
  }, []);

  const loadFactories = async () => {
    try {
      setIsLoading(true);
      const factoryData = await dictFactoryApi.getFactories();
      setFactories(factoryData);
      
      // 첫 번째 공장을 자동으로 선택
      if (factoryData.length > 0) {
        setCurrentContext({ factory: factoryData[0] });
      }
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

  const handleCreateFactory = async () => {
    if (!newFactoryName.trim()) return;

    try {
      const newFactory = await dictFactoryApi.createFactory(
        newFactoryName.trim(),
        newFactoryDescription.trim() || undefined
      );
      
      await loadFactories();
      setCurrentContext({ factory: newFactory });
      setShowCreateFactory(false);
      setNewFactoryName('');
      setNewFactoryDescription('');
      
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
    if (!newWorkshopName.trim() || !currentContext) return;

    try {
      const newWorkshop = await dictFactoryApi.addWorkshop(currentContext.factory.id, {
        name: newWorkshopName.trim(),
        description: newWorkshopDescription.trim() || undefined,
        color: newWorkshopColor,
        lines: {}
      });
      
      await loadFactories();
      const updatedFactory = factories.find(f => f.id === currentContext.factory.id);
      if (updatedFactory) {
        setCurrentContext({ factory: updatedFactory });
      }
      
      setShowCreateWorkshop(false);
      setNewWorkshopName('');
      setNewWorkshopDescription('');
      setNewWorkshopColor('#3B82F6');
      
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
    if (!newLineName.trim() || !currentContext?.workshop) return;

    try {
      const newLine = await dictFactoryApi.addProductionLine(
        currentContext.factory.id,
        currentContext.workshop.id,
        {
          name: newLineName.trim(),
          description: newLineDescription.trim() || undefined,
          color: newLineColor,
          processes: {}
        }
      );
      
      await loadFactories();
      const updatedFactory = factories.find(f => f.id === currentContext.factory.id);
      if (updatedFactory) {
        setCurrentContext({ 
          factory: updatedFactory,
          workshop: updatedFactory.data.workshops[currentContext.workshop.id]
        });
      }
      
      setShowCreateLine(false);
      setNewLineName('');
      setNewLineDescription('');
      setNewLineColor('#10B981');
      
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

  const handleNodeClick = (type: 'factory' | 'workshop' | 'line', id: string) => {
    if (!currentContext) return;

    if (type === 'factory') {
      const factory = factories.find(f => f.id === id);
      if (factory) {
        setCurrentContext({ factory });
      }
    } else if (type === 'workshop') {
      const workshop = currentContext.factory.data?.workshops?.[id];
      if (workshop) {
        setCurrentContext({ 
          factory: currentContext.factory, 
          workshop 
        });
      }
    } else if (type === 'line') {
      const workshop = currentContext.workshop;
      const line = workshop?.lines?.[id];
      if (workshop && line) {
        setCurrentContext({ 
          factory: currentContext.factory, 
          workshop, 
          line 
        });
      }
    }
  };

  const handleCanvasAccess = () => {
    setShowCanvas(true);
  };

  const handleBackToManager = () => {
    setShowCanvas(false);
  };

  if (showCanvas && currentContext) {
    return (
      <SimpleFactoryCanvas
        context={currentContext}
        onBack={handleBackToManager}
      />
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">로딩 중...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Gamified Factory Ontology Manager
          </h1>
          <p className="text-slate-300">
            shapez.io 스타일의 공장 생산 라인 설계 및 관리 시스템
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 공장 목록 */}
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Factory className="w-5 h-5 text-blue-400" />
                  <CardTitle className="text-white">공장</CardTitle>
                </div>
                <Dialog open={showCreateFactory} onOpenChange={setShowCreateFactory}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-1" />
                      새 공장
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-slate-800 border-slate-700">
                    <DialogHeader>
                      <DialogTitle className="text-white">새 공장 생성</DialogTitle>
                      <DialogDescription className="text-slate-300">
                        새로운 공장을 생성합니다.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <Input
                        placeholder="공장 이름"
                        value={newFactoryName}
                        onChange={(e) => setNewFactoryName(e.target.value)}
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                      <Textarea
                        placeholder="공장 설명 (선택사항)"
                        value={newFactoryDescription}
                        onChange={(e) => setNewFactoryDescription(e.target.value)}
                        className="bg-slate-700 border-slate-600 text-white"
                      />
                      <div className="flex gap-2">
                        <Button onClick={handleCreateFactory} className="bg-blue-600 hover:bg-blue-700">
                          생성
                        </Button>
                        <Button variant="outline" onClick={() => setShowCreateFactory(false)}>
                          취소
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {factories.map((factory) => (
                <div
                  key={factory.id}
                  className={`p-3 rounded-lg cursor-pointer transition-colors ${
                    currentContext?.factory.id === factory.id
                      ? 'bg-blue-600/20 border border-blue-500'
                      : 'bg-slate-700/50 hover:bg-slate-700'
                  }`}
                  onClick={() => handleNodeClick('factory', factory.id)}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-white font-medium">{factory.name}</h3>
                      {factory.description && (
                        <p className="text-slate-400 text-sm">{factory.description}</p>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Badge variant="secondary" className="text-xs">
                        {Object.keys(factory.data?.workshops || {}).length} 작업장
                      </Badge>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentContext({ factory });
                          handleCanvasAccess();
                        }}
                        className="text-blue-400 hover:text-blue-300"
                      >
                        캔버스
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* 작업장 목록 */}
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-green-400" />
                  <CardTitle className="text-white">작업장</CardTitle>
                </div>
                {currentContext && (
                  <Dialog open={showCreateWorkshop} onOpenChange={setShowCreateWorkshop}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700">
                        <Plus className="w-4 h-4 mr-1" />
                        새 작업장
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-800 border-slate-700">
                      <DialogHeader>
                        <DialogTitle className="text-white">새 작업장 생성</DialogTitle>
                        <DialogDescription className="text-slate-300">
                          {currentContext.factory.name}에 새로운 작업장을 생성합니다.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <Input
                          placeholder="작업장 이름"
                          value={newWorkshopName}
                          onChange={(e) => setNewWorkshopName(e.target.value)}
                          className="bg-slate-700 border-slate-600 text-white"
                        />
                        <Textarea
                          placeholder="작업장 설명 (선택사항)"
                          value={newWorkshopDescription}
                          onChange={(e) => setNewWorkshopDescription(e.target.value)}
                          className="bg-slate-700 border-slate-600 text-white"
                        />
                        <div className="flex items-center gap-2">
                          <label className="text-white text-sm">색상:</label>
                          <input
                            type="color"
                            value={newWorkshopColor}
                            onChange={(e) => setNewWorkshopColor(e.target.value)}
                            className="w-8 h-8 rounded border border-slate-600"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleCreateWorkshop} className="bg-green-600 hover:bg-green-700">
                            생성
                          </Button>
                          <Button variant="outline" onClick={() => setShowCreateWorkshop(false)}>
                            취소
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {currentContext ? (
                Object.values(currentContext.factory.data?.workshops || {}).map((workshop) => (
                  <div
                    key={workshop.id}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      currentContext.workshop?.id === workshop.id
                        ? 'bg-green-600/20 border border-green-500'
                        : 'bg-slate-700/50 hover:bg-slate-700'
                    }`}
                    onClick={() => handleNodeClick('workshop', workshop.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-white font-medium">{workshop.name}</h3>
                        {workshop.description && (
                          <p className="text-slate-400 text-sm">{workshop.description}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: workshop.color }}
                        />
                        <Badge variant="secondary" className="text-xs">
                          {Object.keys(workshop.lines || {}).length} 라인
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentContext({ factory: currentContext.factory, workshop });
                            handleCanvasAccess();
                          }}
                          className="text-green-400 hover:text-green-300"
                        >
                          캔버스
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-center py-4">공장을 선택하세요</p>
              )}
            </CardContent>
          </Card>

          {/* 생산라인 목록 */}
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-400" />
                  <CardTitle className="text-white">생산라인</CardTitle>
                </div>
                {currentContext?.workshop && (
                  <Dialog open={showCreateLine} onOpenChange={setShowCreateLine}>
                    <DialogTrigger asChild>
                      <Button size="sm" className="bg-yellow-600 hover:bg-yellow-700">
                        <Plus className="w-4 h-4 mr-1" />
                        새 라인
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-800 border-slate-700">
                      <DialogHeader>
                        <DialogTitle className="text-white">새 생산라인 생성</DialogTitle>
                        <DialogDescription className="text-slate-300">
                          {currentContext.workshop.name}에 새로운 생산라인을 생성합니다.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <Input
                          placeholder="생산라인 이름"
                          value={newLineName}
                          onChange={(e) => setNewLineName(e.target.value)}
                          className="bg-slate-700 border-slate-600 text-white"
                        />
                        <Textarea
                          placeholder="생산라인 설명 (선택사항)"
                          value={newLineDescription}
                          onChange={(e) => setNewLineDescription(e.target.value)}
                          className="bg-slate-700 border-slate-600 text-white"
                        />
                        <div className="flex items-center gap-2">
                          <label className="text-white text-sm">색상:</label>
                          <input
                            type="color"
                            value={newLineColor}
                            onChange={(e) => setNewLineColor(e.target.value)}
                            className="w-8 h-8 rounded border border-slate-600"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button onClick={handleCreateLine} className="bg-yellow-600 hover:bg-yellow-700">
                            생성
                          </Button>
                          <Button variant="outline" onClick={() => setShowCreateLine(false)}>
                            취소
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {currentContext?.workshop ? (
                Object.values(currentContext.workshop.lines || {}).map((line) => (
                  <div
                    key={line.id}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      currentContext.line?.id === line.id
                        ? 'bg-yellow-600/20 border border-yellow-500'
                        : 'bg-slate-700/50 hover:bg-slate-700'
                    }`}
                    onClick={() => handleNodeClick('line', line.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-white font-medium">{line.name}</h3>
                        {line.description && (
                          <p className="text-slate-400 text-sm">{line.description}</p>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <div
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: line.color }}
                        />
                        <Badge variant="secondary" className="text-xs">
                          {Object.keys(line.processes || {}).length} 공정
                        </Badge>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCurrentContext({ 
                              factory: currentContext.factory, 
                              workshop: currentContext.workshop, 
                              line 
                            });
                            handleCanvasAccess();
                          }}
                          className="text-yellow-400 hover:text-yellow-300"
                        >
                          캔버스
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-slate-400 text-center py-4">작업장을 선택하세요</p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* 하단 정보 */}
        {currentContext && (
          <Card className="mt-6 bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Settings className="w-5 h-5" />
                현재 선택된 컨텍스트
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <h4 className="text-white font-medium mb-2">공장</h4>
                  <p className="text-slate-300">{currentContext.factory.name}</p>
                  <div className="mt-2 space-y-1">
                    <Badge variant="outline" className="text-xs">
                      자재: {Object.keys(currentContext.factory.data?.materials || {}).length}개
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      센서: {Object.keys(currentContext.factory.data?.sensors || {}).length}개
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      PLC: {Object.keys(currentContext.factory.data?.plcs || {}).length}개
                    </Badge>
                  </div>
                </div>
                {currentContext.workshop && (
                  <div>
                    <h4 className="text-white font-medium mb-2">작업장</h4>
                    <p className="text-slate-300">{currentContext.workshop.name}</p>
                    <Badge variant="outline" className="text-xs mt-2">
                      생산라인: {Object.keys(currentContext.workshop.lines || {}).length}개
                    </Badge>
                  </div>
                )}
                {currentContext.line && (
                  <div>
                    <h4 className="text-white font-medium mb-2">생산라인</h4>
                    <p className="text-slate-300">{currentContext.line.name}</p>
                    <Badge variant="outline" className="text-xs mt-2">
                      공정: {Object.keys(currentContext.line.processes || {}).length}개
                    </Badge>
                  </div>
                )}
              </div>
              
              <div className="mt-4 flex gap-2">
                <Button 
                  onClick={handleCanvasAccess}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  캔버스로 이동
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};