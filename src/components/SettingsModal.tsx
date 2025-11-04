import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Factory, ProcessMaster, MaterialMaster } from '@/types/factory';
import { factoryApi } from '@/lib/api';
import { Plus, Edit, Trash2, Cog, Package, Loader2 } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  factory: Factory | null;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  factory
}) => {
  const [processes, setProcesses] = useState<ProcessMaster[]>([]);
  const [materials, setMaterials] = useState<MaterialMaster[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  // Process form state
  const [processForm, setProcessForm] = useState({
    name: '',
    description: '',
    color: '#3B82F6'
  });
  const [editingProcess, setEditingProcess] = useState<ProcessMaster | null>(null);
  
  // Material form state
  const [materialForm, setMaterialForm] = useState({
    name: '',
    description: '',
    type: 'raw_material' as 'raw_material' | 'semi_finished' | 'finished_product',
    color: '#10B981'
  });
  const [editingMaterial, setEditingMaterial] = useState<MaterialMaster | null>(null);
  
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen && factory) {
      loadData();
    }
  }, [isOpen, factory]);

  const loadData = async () => {
    if (!factory) return;
    
    try {
      setIsLoading(true);
      const [processData, materialData] = await Promise.all([
        factoryApi.getProcessMasters(factory.id),
        factoryApi.getMaterialMasters(factory.id)
      ]);
      setProcesses(processData);
      setMaterials(materialData);
    } catch (error) {
      console.error('Failed to load settings data:', error);
      toast({
        title: '오류',
        description: '설정 데이터를 불러오는데 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Process handlers
  const handleProcessSubmit = async () => {
    if (!factory || !processForm.name.trim()) return;

    try {
      if (editingProcess) {
        const updated = await factoryApi.updateProcessMaster(editingProcess.id, {
          name: processForm.name.trim(),
          description: processForm.description.trim() || undefined,
          color: processForm.color
        });
        setProcesses(prev => prev.map(p => p.id === updated.id ? updated : p));
        toast({ title: '성공', description: '공정이 수정되었습니다.' });
      } else {
        const newProcess = await factoryApi.createProcessMaster({
          factory_id: factory.id,
          name: processForm.name.trim(),
          description: processForm.description.trim() || undefined,
          color: processForm.color
        });
        setProcesses(prev => [newProcess, ...prev]);
        toast({ title: '성공', description: '새 공정이 추가되었습니다.' });
      }
      
      resetProcessForm();
    } catch (error) {
      console.error('Failed to save process:', error);
      toast({
        title: '오류',
        description: '공정 저장에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleProcessEdit = (process: ProcessMaster) => {
    setEditingProcess(process);
    setProcessForm({
      name: process.name,
      description: process.description || '',
      color: process.color
    });
  };

  const handleProcessDelete = async (processId: string) => {
    try {
      await factoryApi.deleteProcessMaster(processId);
      setProcesses(prev => prev.filter(p => p.id !== processId));
      toast({ title: '성공', description: '공정이 삭제되었습니다.' });
    } catch (error) {
      console.error('Failed to delete process:', error);
      toast({
        title: '오류',
        description: '공정 삭제에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const resetProcessForm = () => {
    setProcessForm({ name: '', description: '', color: '#3B82F6' });
    setEditingProcess(null);
  };

  // Material handlers
  const handleMaterialSubmit = async () => {
    if (!factory || !materialForm.name.trim()) return;

    try {
      if (editingMaterial) {
        const updated = await factoryApi.updateMaterialMaster(editingMaterial.id, {
          name: materialForm.name.trim(),
          description: materialForm.description.trim() || undefined,
          type: materialForm.type,
          color: materialForm.color
        });
        setMaterials(prev => prev.map(m => m.id === updated.id ? updated : m));
        toast({ title: '성공', description: '자재가 수정되었습니다.' });
      } else {
        const newMaterial = await factoryApi.createMaterialMaster({
          factory_id: factory.id,
          name: materialForm.name.trim(),
          description: materialForm.description.trim() || undefined,
          type: materialForm.type,
          color: materialForm.color
        });
        setMaterials(prev => [newMaterial, ...prev]);
        toast({ title: '성공', description: '새 자재가 추가되었습니다.' });
      }
      
      resetMaterialForm();
    } catch (error) {
      console.error('Failed to save material:', error);
      toast({
        title: '오류',
        description: '자재 저장에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const handleMaterialEdit = (material: MaterialMaster) => {
    setEditingMaterial(material);
    setMaterialForm({
      name: material.name,
      description: material.description || '',
      type: material.type,
      color: material.color
    });
  };

  const handleMaterialDelete = async (materialId: string) => {
    try {
      await factoryApi.deleteMaterialMaster(materialId);
      setMaterials(prev => prev.filter(m => m.id !== materialId));
      toast({ title: '성공', description: '자재가 삭제되었습니다.' });
    } catch (error) {
      console.error('Failed to delete material:', error);
      toast({
        title: '오류',
        description: '자재 삭제에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  const resetMaterialForm = () => {
    setMaterialForm({ name: '', description: '', type: 'raw_material', color: '#10B981' });
    setEditingMaterial(null);
  };

  const getMaterialTypeLabel = (type: string) => {
    switch (type) {
      case 'raw_material': return '원자재';
      case 'semi_finished': return '반제품';
      case 'finished_product': return '완제품';
      default: return type;
    }
  };

  const getMaterialTypeColor = (type: string) => {
    switch (type) {
      case 'raw_material': return 'bg-amber-500';
      case 'semi_finished': return 'bg-blue-500';
      case 'finished_product': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  if (!factory) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Cog className="h-5 w-5" />
            <span>{factory.name} - 설정</span>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>데이터를 불러오는 중...</span>
          </div>
        ) : (
          <Tabs defaultValue="processes" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="processes">공정 마스터</TabsTrigger>
              <TabsTrigger value="materials">자재 마스터</TabsTrigger>
            </TabsList>

            {/* Process Masters Tab */}
            <TabsContent value="processes" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {editingProcess ? '공정 수정' : '새 공정 추가'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="process-name">공정 이름</Label>
                      <Input
                        id="process-name"
                        value={processForm.name}
                        onChange={(e) => setProcessForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="공정 이름을 입력하세요"
                      />
                    </div>
                    <div>
                      <Label htmlFor="process-color">색상</Label>
                      <div className="flex space-x-2">
                        <Input
                          id="process-color"
                          type="color"
                          value={processForm.color}
                          onChange={(e) => setProcessForm(prev => ({ ...prev, color: e.target.value }))}
                          className="w-16 h-10"
                        />
                        <Input
                          value={processForm.color}
                          onChange={(e) => setProcessForm(prev => ({ ...prev, color: e.target.value }))}
                          placeholder="#3B82F6"
                          className="flex-1"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="process-description">설명</Label>
                    <Textarea
                      id="process-description"
                      value={processForm.description}
                      onChange={(e) => setProcessForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="공정에 대한 설명을 입력하세요"
                      rows={2}
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={handleProcessSubmit}>
                      {editingProcess ? '수정' : '추가'}
                    </Button>
                    {editingProcess && (
                      <Button variant="outline" onClick={resetProcessForm}>
                        취소
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">공정 목록</CardTitle>
                </CardHeader>
                <CardContent>
                  {processes.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      등록된 공정이 없습니다.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {processes.map((process) => (
                        <div
                          key={process.id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-4 h-4 rounded"
                              style={{ backgroundColor: process.color }}
                            />
                            <div>
                              <h4 className="font-medium">{process.name}</h4>
                              {process.description && (
                                <p className="text-sm text-muted-foreground">
                                  {process.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleProcessEdit(process)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleProcessDelete(process.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Material Masters Tab */}
            <TabsContent value="materials" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">
                    {editingMaterial ? '자재 수정' : '새 자재 추가'}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="material-name">자재 이름</Label>
                      <Input
                        id="material-name"
                        value={materialForm.name}
                        onChange={(e) => setMaterialForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="자재 이름을 입력하세요"
                      />
                    </div>
                    <div>
                      <Label htmlFor="material-type">자재 타입</Label>
                      <Select
                        value={materialForm.type}
                        onValueChange={(value: 'raw_material' | 'semi_finished' | 'finished_product') =>
                          setMaterialForm(prev => ({ ...prev, type: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="raw_material">원자재</SelectItem>
                          <SelectItem value="semi_finished">반제품</SelectItem>
                          <SelectItem value="finished_product">완제품</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="material-color">색상</Label>
                    <div className="flex space-x-2">
                      <Input
                        id="material-color"
                        type="color"
                        value={materialForm.color}
                        onChange={(e) => setMaterialForm(prev => ({ ...prev, color: e.target.value }))}
                        className="w-16 h-10"
                      />
                      <Input
                        value={materialForm.color}
                        onChange={(e) => setMaterialForm(prev => ({ ...prev, color: e.target.value }))}
                        placeholder="#10B981"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="material-description">설명</Label>
                    <Textarea
                      id="material-description"
                      value={materialForm.description}
                      onChange={(e) => setMaterialForm(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="자재에 대한 설명을 입력하세요"
                      rows={2}
                    />
                  </div>
                  <div className="flex space-x-2">
                    <Button onClick={handleMaterialSubmit}>
                      {editingMaterial ? '수정' : '추가'}
                    </Button>
                    {editingMaterial && (
                      <Button variant="outline" onClick={resetMaterialForm}>
                        취소
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">자재 목록</CardTitle>
                </CardHeader>
                <CardContent>
                  {materials.length === 0 ? (
                    <p className="text-muted-foreground text-center py-4">
                      등록된 자재가 없습니다.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {materials.map((material) => (
                        <div
                          key={material.id}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-4 h-4 rounded"
                              style={{ backgroundColor: material.color }}
                            />
                            <div>
                              <div className="flex items-center space-x-2">
                                <h4 className="font-medium">{material.name}</h4>
                                <Badge
                                  className={`text-xs ${getMaterialTypeColor(material.type)} text-white`}
                                >
                                  {getMaterialTypeLabel(material.type)}
                                </Badge>
                              </div>
                              {material.description && (
                                <p className="text-sm text-muted-foreground">
                                  {material.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMaterialEdit(material)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleMaterialDelete(material.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};