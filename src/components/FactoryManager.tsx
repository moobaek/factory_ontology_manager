import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Factory } from '@/types/factory';
import { factoryApi } from '@/lib/api';
import { Plus, Settings, Factory as FactoryIcon, Loader2 } from 'lucide-react';

interface FactoryManagerProps {
  onFactorySelect: (factory: Factory) => void;
  onSettingsOpen: (factory: Factory) => void;
}

export const FactoryManager: React.FC<FactoryManagerProps> = ({
  onFactorySelect,
  onSettingsOpen
}) => {
  const [factories, setFactories] = useState<Factory[]>([]);
  const [selectedFactory, setSelectedFactory] = useState<Factory | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [newFactoryName, setNewFactoryName] = useState('');
  const [newFactoryDescription, setNewFactoryDescription] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadFactories();
  }, []);

  const loadFactories = async () => {
    try {
      setIsLoading(true);
      const data = await factoryApi.getFactories();
      setFactories(data);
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
    if (!newFactoryName.trim()) {
      toast({
        title: '오류',
        description: '공장 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const newFactory = await factoryApi.createFactory(
        newFactoryName.trim(),
        newFactoryDescription.trim() || undefined
      );
      
      setFactories(prev => [newFactory, ...prev]);
      setNewFactoryName('');
      setNewFactoryDescription('');
      setIsCreateModalOpen(false);
      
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

  const handleFactorySelect = (factoryId: string) => {
    const factory = factories.find(f => f.id === factoryId);
    if (factory) {
      setSelectedFactory(factory);
      onFactorySelect(factory);
    }
  };

  const handleSettingsClick = () => {
    if (selectedFactory) {
      onSettingsOpen(selectedFactory);
    } else {
      toast({
        title: '알림',
        description: '먼저 공장을 선택해주세요.',
        variant: 'destructive',
      });
    }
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
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2 bg-gradient-primary bg-clip-text text-transparent">
            Gamified Factory Ontology Manager
          </h1>
          <p className="text-muted-foreground">
            shapez.io 스타일의 공장 생산라인 설계 도구
          </p>
        </div>

        <Card className="factory-toolbar mb-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FactoryIcon className="h-5 w-5" />
              <span>공장 관리</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4">
              {/* Create New Factory Button */}
              <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
                <DialogTrigger asChild>
                  <Button className="factory-button">
                    <Plus className="h-4 w-4 mr-2" />
                    새 공장 만들기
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
                      <Label htmlFor="factory-description">설명 (선택사항)</Label>
                      <Textarea
                        id="factory-description"
                        value={newFactoryDescription}
                        onChange={(e) => setNewFactoryDescription(e.target.value)}
                        placeholder="공장에 대한 설명을 입력하세요"
                        rows={3}
                      />
                    </div>
                    <div className="flex justify-end space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => setIsCreateModalOpen(false)}
                      >
                        취소
                      </Button>
                      <Button onClick={handleCreateFactory}>
                        생성
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              {/* Factory Selection */}
              <div className="flex-1 min-w-[200px]">
                <Select
                  value={selectedFactory?.id || "none"}
                  onValueChange={(value) => value !== "none" && handleFactorySelect(value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="기존 공장 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">공장을 선택하세요</SelectItem>
                    {factories.map((factory) => (
                      <SelectItem key={factory.id} value={factory.id}>
                        {factory.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Settings Button */}
              <Button
                variant="outline"
                onClick={handleSettingsClick}
                disabled={!selectedFactory}
              >
                <Settings className="h-4 w-4 mr-2" />
                설정
              </Button>
            </div>

            {selectedFactory && (
              <Card className="bg-secondary/50">
                <CardContent className="pt-4">
                  <h3 className="font-semibold mb-2">{selectedFactory.name}</h3>
                  {selectedFactory.description && (
                    <p className="text-sm text-muted-foreground">
                      {selectedFactory.description}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground mt-2">
                    생성일: {new Date(selectedFactory.created_at).toLocaleDateString('ko-KR')}
                  </p>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>

        {factories.length === 0 && (
          <Card>
            <CardContent className="text-center py-8">
              <FactoryIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">공장이 없습니다</h3>
              <p className="text-muted-foreground mb-4">
                첫 번째 공장을 만들어 시작해보세요!
              </p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                첫 공장 만들기
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};