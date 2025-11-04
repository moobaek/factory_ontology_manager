import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { dictFactoryApi } from '@/lib/dict-api';
import { SimpleFactory, SimpleWorkshop, SimpleProductionLine } from '@/types/simple-factory';

interface CurrentContext {
  factory: SimpleFactory;
  workshop?: SimpleWorkshop;
  line?: SimpleProductionLine;
}

interface SimpleMasterDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: CurrentContext;
  onDataAdded: () => void;
}

export const SimpleMasterDataModal: React.FC<SimpleMasterDataModalProps> = ({
  isOpen,
  onClose,
  context,
  onDataAdded
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();

  // 공정 생성 상태
  const [processName, setProcessName] = useState('');
  const [processDescription, setProcessDescription] = useState('');
  const [processColor, setProcessColor] = useState('#3B82F6');
  const [processDuration, setProcessDuration] = useState('60');

  // 자재 생성 상태
  const [materialName, setMaterialName] = useState('');
  const [materialType, setMaterialType] = useState<'raw_material' | 'semi_finished' | 'finished_product'>('raw_material');
  const [materialDescription, setMaterialDescription] = useState('');
  const [materialColor, setMaterialColor] = useState('#10B981');
  const [materialUnit, setMaterialUnit] = useState('');

  // 센서 생성 상태
  const [sensorName, setSensorName] = useState('');
  const [sensorType, setSensorType] = useState<'temperature' | 'pressure' | 'flow' | 'level' | 'vibration' | 'proximity' | 'other'>('temperature');
  const [sensorDescription, setSensorDescription] = useState('');
  const [sensorModel, setSensorModel] = useState('');
  const [sensorManufacturer, setSensorManufacturer] = useState('');
  const [sensorSpecs, setSensorSpecs] = useState('');

  // PLC 생성 상태
  const [plcName, setPlcName] = useState('');
  const [plcType, setPlcType] = useState<'input' | 'output' | 'controller'>('controller');
  const [plcDescription, setPlcDescription] = useState('');
  const [plcModel, setPlcModel] = useState('');
  const [plcManufacturer, setPlcManufacturer] = useState('');
  const [plcIOPoints, setPlcIOPoints] = useState('16');
  const [plcSpecs, setPlcSpecs] = useState('');

  const resetForms = () => {
    // 공정 폼 리셋
    setProcessName('');
    setProcessDescription('');
    setProcessColor('#3B82F6');
    setProcessDuration('60');

    // 자재 폼 리셋
    setMaterialName('');
    setMaterialType('raw_material');
    setMaterialDescription('');
    setMaterialColor('#10B981');
    setMaterialUnit('');

    // 센서 폼 리셋
    setSensorName('');
    setSensorType('temperature');
    setSensorDescription('');
    setSensorModel('');
    setSensorManufacturer('');
    setSensorSpecs('');

    // PLC 폼 리셋
    setPlcName('');
    setPlcType('controller');
    setPlcDescription('');
    setPlcModel('');
    setPlcManufacturer('');
    setPlcIOPoints('16');
    setPlcSpecs('');
  };

  const handleCreateProcess = async () => {
    if (!processName.trim()) return;

    try {
      setIsSubmitting(true);
      
      // 현재 컨텍스트에 따라 공정을 추가할 위치 결정
      const targetWorkshopId = context.workshop?.id || Object.keys(context.factory.data.workshops)[0];
      const targetLineId = context.line?.id || Object.keys(context.factory.data.workshops[targetWorkshopId]?.lines || {})[0];
      
      if (!targetWorkshopId || !targetLineId) {
        toast({
          title: '오류',
          description: '공정을 추가할 작업장과 생산라인이 필요합니다.',
          variant: 'destructive',
        });
        return;
      }

      await dictFactoryApi.addProcess(
        context.factory.id,
        targetWorkshopId,
        targetLineId,
        {
          name: processName.trim(),
          description: processDescription.trim() || undefined,
          color: processColor,
          estimatedDuration: parseInt(processDuration) || undefined
        }
      );

      toast({
        title: '성공',
        description: '새 공정이 생성되었습니다.',
      });

      resetForms();
      onDataAdded();
    } catch (error) {
      console.error('Process creation error:', error);
      toast({
        title: '오류',
        description: '공정 생성에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateMaterial = async () => {
    if (!materialName.trim()) return;

    try {
      setIsSubmitting(true);
      
      await dictFactoryApi.addMaterial(context.factory.id, {
        name: materialName.trim(),
        type: materialType,
        description: materialDescription.trim() || undefined,
        color: materialColor,
        unit: materialUnit.trim() || undefined
      });

      toast({
        title: '성공',
        description: '새 자재가 생성되었습니다.',
      });

      resetForms();
      onDataAdded();
    } catch (error) {
      console.error('Material creation error:', error);
      toast({
        title: '오류',
        description: '자재 생성에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSensor = async () => {
    if (!sensorName.trim()) return;

    try {
      setIsSubmitting(true);
      
      await dictFactoryApi.addSensor(context.factory.id, {
        name: sensorName.trim(),
        type: sensorType,
        description: sensorDescription.trim() || undefined,
        model: sensorModel.trim() || undefined,
        manufacturer: sensorManufacturer.trim() || undefined,
        specifications: sensorSpecs.trim() || undefined
      });

      toast({
        title: '성공',
        description: '새 센서가 생성되었습니다.',
      });

      resetForms();
      onDataAdded();
    } catch (error) {
      console.error('Sensor creation error:', error);
      toast({
        title: '오류',
        description: '센서 생성에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePLC = async () => {
    if (!plcName.trim()) return;

    try {
      setIsSubmitting(true);
      
      await dictFactoryApi.addPLC(context.factory.id, {
        name: plcName.trim(),
        type: plcType,
        description: plcDescription.trim() || undefined,
        model: plcModel.trim() || undefined,
        manufacturer: plcManufacturer.trim() || undefined,
        io_points: parseInt(plcIOPoints) || undefined,
        specifications: plcSpecs.trim() || undefined
      });

      toast({
        title: '성공',
        description: '새 PLC가 생성되었습니다.',
      });

      resetForms();
      onDataAdded();
    } catch (error) {
      console.error('PLC creation error:', error);
      toast({
        title: '오류',
        description: 'PLC 생성에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-800 border-slate-700 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-white">마스터 데이터 추가</DialogTitle>
          <DialogDescription className="text-slate-300">
            {context.factory.name}에 새로운 마스터 데이터를 추가합니다.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="process" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-slate-700">
            <TabsTrigger value="process" className="text-white">공정</TabsTrigger>
            <TabsTrigger value="material" className="text-white">자재</TabsTrigger>
            <TabsTrigger value="sensor" className="text-white">센서</TabsTrigger>
            <TabsTrigger value="plc" className="text-white">PLC</TabsTrigger>
          </TabsList>

          {/* 공정 탭 */}
          <TabsContent value="process" className="space-y-4">
            <div className="space-y-4">
              <Input
                placeholder="공정 이름"
                value={processName}
                onChange={(e) => setProcessName(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <Textarea
                placeholder="공정 설명 (선택사항)"
                value={processDescription}
                onChange={(e) => setProcessDescription(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-white text-sm">색상:</label>
                  <input
                    type="color"
                    value={processColor}
                    onChange={(e) => setProcessColor(e.target.value)}
                    className="w-8 h-8 rounded border border-slate-600"
                  />
                </div>
                <Input
                  placeholder="예상 소요시간 (분)"
                  type="number"
                  value={processDuration}
                  onChange={(e) => setProcessDuration(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleCreateProcess} 
                  disabled={isSubmitting || !processName.trim()}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {isSubmitting ? '생성 중...' : '공정 생성'}
                </Button>
                <Button variant="outline" onClick={onClose}>
                  취소
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* 자재 탭 */}
          <TabsContent value="material" className="space-y-4">
            <div className="space-y-4">
              <Input
                placeholder="자재 이름"
                value={materialName}
                onChange={(e) => setMaterialName(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <Select value={materialType} onValueChange={(value: any) => setMaterialType(value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="자재 유형 선택" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="raw_material">원자재</SelectItem>
                  <SelectItem value="semi_finished">반제품</SelectItem>
                  <SelectItem value="finished_product">완제품</SelectItem>
                </SelectContent>
              </Select>
              <Textarea
                placeholder="자재 설명 (선택사항)"
                value={materialDescription}
                onChange={(e) => setMaterialDescription(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-white text-sm">색상:</label>
                  <input
                    type="color"
                    value={materialColor}
                    onChange={(e) => setMaterialColor(e.target.value)}
                    className="w-8 h-8 rounded border border-slate-600"
                  />
                </div>
                <Input
                  placeholder="단위 (예: kg, pcs, L)"
                  value={materialUnit}
                  onChange={(e) => setMaterialUnit(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={handleCreateMaterial} 
                  disabled={isSubmitting || !materialName.trim()}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isSubmitting ? '생성 중...' : '자재 생성'}
                </Button>
                <Button variant="outline" onClick={onClose}>
                  취소
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* 센서 탭 */}
          <TabsContent value="sensor" className="space-y-4">
            <div className="space-y-4">
              <Input
                placeholder="센서 이름"
                value={sensorName}
                onChange={(e) => setSensorName(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <Select value={sensorType} onValueChange={(value: any) => setSensorType(value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="센서 유형 선택" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="temperature">온도</SelectItem>
                  <SelectItem value="pressure">압력</SelectItem>
                  <SelectItem value="flow">유량</SelectItem>
                  <SelectItem value="level">레벨</SelectItem>
                  <SelectItem value="vibration">진동</SelectItem>
                  <SelectItem value="proximity">근접</SelectItem>
                  <SelectItem value="other">기타</SelectItem>
                </SelectContent>
              </Select>
              <Textarea
                placeholder="센서 설명 (선택사항)"
                value={sensorDescription}
                onChange={(e) => setSensorDescription(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="모델명"
                  value={sensorModel}
                  onChange={(e) => setSensorModel(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
                <Input
                  placeholder="제조사"
                  value={sensorManufacturer}
                  onChange={(e) => setSensorManufacturer(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <Textarea
                placeholder="사양 (선택사항)"
                value={sensorSpecs}
                onChange={(e) => setSensorSpecs(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <div className="flex gap-2">
                <Button 
                  onClick={handleCreateSensor} 
                  disabled={isSubmitting || !sensorName.trim()}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  {isSubmitting ? '생성 중...' : '센서 생성'}
                </Button>
                <Button variant="outline" onClick={onClose}>
                  취소
                </Button>
              </div>
            </div>
          </TabsContent>

          {/* PLC 탭 */}
          <TabsContent value="plc" className="space-y-4">
            <div className="space-y-4">
              <Input
                placeholder="PLC 이름"
                value={plcName}
                onChange={(e) => setPlcName(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <Select value={plcType} onValueChange={(value: any) => setPlcType(value)}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="PLC 유형 선택" />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  <SelectItem value="input">입력</SelectItem>
                  <SelectItem value="output">출력</SelectItem>
                  <SelectItem value="controller">제어기</SelectItem>
                </SelectContent>
              </Select>
              <Textarea
                placeholder="PLC 설명 (선택사항)"
                value={plcDescription}
                onChange={(e) => setPlcDescription(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <div className="grid grid-cols-3 gap-4">
                <Input
                  placeholder="모델명"
                  value={plcModel}
                  onChange={(e) => setPlcModel(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
                <Input
                  placeholder="제조사"
                  value={plcManufacturer}
                  onChange={(e) => setPlcManufacturer(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
                <Input
                  placeholder="I/O 포인트"
                  type="number"
                  value={plcIOPoints}
                  onChange={(e) => setPlcIOPoints(e.target.value)}
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>
              <Textarea
                placeholder="사양 (선택사항)"
                value={plcSpecs}
                onChange={(e) => setPlcSpecs(e.target.value)}
                className="bg-slate-700 border-slate-600 text-white"
              />
              <div className="flex gap-2">
                <Button 
                  onClick={handleCreatePLC} 
                  disabled={isSubmitting || !plcName.trim()}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  {isSubmitting ? '생성 중...' : 'PLC 생성'}
                </Button>
                <Button variant="outline" onClick={onClose}>
                  취소
                </Button>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};