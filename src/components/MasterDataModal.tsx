import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { hierarchicalFactoryApi } from '@/lib/hierarchical-api';
import { simpleFactoryApi } from '@/lib/simple-api';
import { ProcessMaster, MaterialMaster, SensorMaster, PLCMaster } from '@/types/hierarchical-factory';
import { Cog, Package, Activity, Cpu } from 'lucide-react';

interface MasterDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  factoryId: string;
  lineId?: string;
  onDataAdded: () => void;
}

export const MasterDataModal: React.FC<MasterDataModalProps> = ({
  isOpen,
  onClose,
  factoryId,
  lineId,
  onDataAdded
}) => {
  const [activeTab, setActiveTab] = useState('process');
  const { toast } = useToast();

  // Process form state
  const [processName, setProcessName] = useState('');
  const [processDescription, setProcessDescription] = useState('');
  const [processColor, setProcessColor] = useState('#3B82F6');
  const [processDuration, setProcessDuration] = useState('60');

  // Material form state
  const [materialName, setMaterialName] = useState('');
  const [materialType, setMaterialType] = useState<'raw_material' | 'semi_finished' | 'finished_product'>('raw_material');
  const [materialDescription, setMaterialDescription] = useState('');
  const [materialColor, setMaterialColor] = useState('#10B981');
  const [materialUnit, setMaterialUnit] = useState('');

  // Sensor form state
  const [sensorName, setSensorName] = useState('');
  const [sensorType, setSensorType] = useState<'temperature' | 'pressure' | 'flow' | 'level' | 'vibration' | 'proximity' | 'other'>('temperature');
  const [sensorDescription, setSensorDescription] = useState('');
  const [sensorModel, setSensorModel] = useState('');
  const [sensorManufacturer, setSensorManufacturer] = useState('');
  const [sensorSpecs, setSensorSpecs] = useState('');

  // PLC form state
  const [plcName, setPLCName] = useState('');
  const [plcType, setPLCType] = useState<'input' | 'output' | 'controller'>('controller');
  const [plcDescription, setPLCDescription] = useState('');
  const [plcModel, setPLCModel] = useState('');
  const [plcManufacturer, setPLCManufacturer] = useState('');
  const [plcIOPoints, setPLCIOPoints] = useState('16');
  const [plcSpecs, setPLCSpecs] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForms = () => {
    // Reset process form
    setProcessName('');
    setProcessDescription('');
    setProcessColor('#3B82F6');
    setProcessDuration('60');

    // Reset material form
    setMaterialName('');
    setMaterialType('raw_material');
    setMaterialDescription('');
    setMaterialColor('#10B981');
    setMaterialUnit('');

    // Reset sensor form
    setSensorName('');
    setSensorType('temperature');
    setSensorDescription('');
    setSensorModel('');
    setSensorManufacturer('');
    setSensorSpecs('');

    // Reset PLC form
    setPLCName('');
    setPLCType('controller');
    setPLCDescription('');
    setPLCModel('');
    setPLCManufacturer('');
    setPLCIOPoints('16');
    setPLCSpecs('');
  };

  const handleClose = () => {
    resetForms();
    onClose();
  };

  const handleCreateProcess = async () => {
    if (!processName.trim()) {
      toast({
        title: '오류',
        description: '공정 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    // lineId가 없으면 factoryId를 사용
    const targetId = lineId || factoryId;
    if (!targetId) {
      toast({
        title: '오류',
        description: '공장 또는 생산라인을 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await simpleFactoryApi.createProcessMaster({
        line_id: targetId,
        name: processName.trim(),
        description: processDescription.trim() || undefined,
        color: processColor,
        estimated_duration_minutes: parseInt(processDuration) || undefined
      });

      toast({
        title: '성공',
        description: '새 공정이 생성되었습니다.',
      });

      resetForms();
      onDataAdded();
    } catch (error) {
      console.error('Failed to create process:', error);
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
    if (!materialName.trim()) {
      toast({
        title: '오류',
        description: '자재 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await simpleFactoryApi.createMaterialMaster({
        factory_id: factoryId,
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
      console.error('Failed to create material:', error);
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
    if (!sensorName.trim()) {
      toast({
        title: '오류',
        description: '센서 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await simpleFactoryApi.createSensorMaster({
        factory_id: factoryId,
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
      console.error('Failed to create sensor:', error);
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
    if (!plcName.trim()) {
      toast({
        title: '오류',
        description: 'PLC 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    try {
      setIsSubmitting(true);
      await simpleFactoryApi.createPLCMaster({
        factory_id: factoryId,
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
      console.error('Failed to create PLC:', error);
      toast({
        title: '오류',
        description: 'PLC 생성에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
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

  const getSensorTypeLabel = (type: string) => {
    switch (type) {
      case 'temperature': return '온도';
      case 'pressure': return '압력';
      case 'flow': return '유량';
      case 'level': return '레벨';
      case 'vibration': return '진동';
      case 'proximity': return '근접';
      case 'other': return '기타';
      default: return '';
    }
  };

  const getPLCTypeLabel = (type: string) => {
    switch (type) {
      case 'input': return '입력';
      case 'output': return '출력';
      case 'controller': return '제어기';
      default: return '';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>마스터 데이터 추가</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="process" className="flex items-center space-x-1">
              <Cog className="h-4 w-4" />
              <span>공정</span>
            </TabsTrigger>
            <TabsTrigger value="material" className="flex items-center space-x-1">
              <Package className="h-4 w-4" />
              <span>자재</span>
            </TabsTrigger>
            <TabsTrigger value="sensor" className="flex items-center space-x-1">
              <Activity className="h-4 w-4" />
              <span>센서</span>
            </TabsTrigger>
            <TabsTrigger value="plc" className="flex items-center space-x-1">
              <Cpu className="h-4 w-4" />
              <span>PLC</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="process" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="process-name">공정 이름 *</Label>
                <Input
                  id="process-name"
                  value={processName}
                  onChange={(e) => setProcessName(e.target.value)}
                  placeholder="공정 이름을 입력하세요"
                />
              </div>
              <div>
                <Label htmlFor="process-duration">예상 소요시간 (분)</Label>
                <Input
                  id="process-duration"
                  type="number"
                  min="1"
                  value={processDuration}
                  onChange={(e) => setProcessDuration(e.target.value)}
                  placeholder="60"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="process-color">색상</Label>
              <div className="flex space-x-2">
                <Input
                  type="color"
                  value={processColor}
                  onChange={(e) => setProcessColor(e.target.value)}
                  className="w-16 h-10"
                />
                <Input
                  value={processColor}
                  onChange={(e) => setProcessColor(e.target.value)}
                  placeholder="#3B82F6"
                  className="flex-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="process-description">설명</Label>
              <Textarea
                id="process-description"
                value={processDescription}
                onChange={(e) => setProcessDescription(e.target.value)}
                placeholder="공정에 대한 설명을 입력하세요"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={handleClose}>
                취소
              </Button>
              <Button onClick={handleCreateProcess} disabled={isSubmitting}>
                {isSubmitting ? '생성 중...' : '공정 생성'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="material" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="material-name">자재 이름 *</Label>
                <Input
                  id="material-name"
                  value={materialName}
                  onChange={(e) => setMaterialName(e.target.value)}
                  placeholder="자재 이름을 입력하세요"
                />
              </div>
              <div>
                <Label htmlFor="material-type">자재 유형</Label>
                <Select value={materialType} onValueChange={(value: any) => setMaterialType(value)}>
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
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="material-unit">단위</Label>
                <Input
                  id="material-unit"
                  value={materialUnit}
                  onChange={(e) => setMaterialUnit(e.target.value)}
                  placeholder="kg, pcs, L 등"
                />
              </div>
              <div>
                <Label htmlFor="material-color">색상</Label>
                <div className="flex space-x-2">
                  <Input
                    type="color"
                    value={materialColor}
                    onChange={(e) => setMaterialColor(e.target.value)}
                    className="w-16 h-10"
                  />
                  <Input
                    value={materialColor}
                    onChange={(e) => setMaterialColor(e.target.value)}
                    placeholder="#10B981"
                    className="flex-1"
                  />
                </div>
              </div>
            </div>
            <div>
              <Label htmlFor="material-description">설명</Label>
              <Textarea
                id="material-description"
                value={materialDescription}
                onChange={(e) => setMaterialDescription(e.target.value)}
                placeholder="자재에 대한 설명을 입력하세요"
                rows={3}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={handleClose}>
                취소
              </Button>
              <Button onClick={handleCreateMaterial} disabled={isSubmitting}>
                {isSubmitting ? '생성 중...' : '자재 생성'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="sensor" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sensor-name">센서 이름 *</Label>
                <Input
                  id="sensor-name"
                  value={sensorName}
                  onChange={(e) => setSensorName(e.target.value)}
                  placeholder="센서 이름을 입력하세요"
                />
              </div>
              <div>
                <Label htmlFor="sensor-type">센서 유형</Label>
                <Select value={sensorType} onValueChange={(value: any) => setSensorType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="temperature">온도</SelectItem>
                    <SelectItem value="pressure">압력</SelectItem>
                    <SelectItem value="flow">유량</SelectItem>
                    <SelectItem value="level">레벨</SelectItem>
                    <SelectItem value="vibration">진동</SelectItem>
                    <SelectItem value="proximity">근접</SelectItem>
                    <SelectItem value="other">기타</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="sensor-model">모델명</Label>
                <Input
                  id="sensor-model"
                  value={sensorModel}
                  onChange={(e) => setSensorModel(e.target.value)}
                  placeholder="센서 모델명"
                />
              </div>
              <div>
                <Label htmlFor="sensor-manufacturer">제조사</Label>
                <Input
                  id="sensor-manufacturer"
                  value={sensorManufacturer}
                  onChange={(e) => setSensorManufacturer(e.target.value)}
                  placeholder="제조사명"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="sensor-description">설명</Label>
              <Textarea
                id="sensor-description"
                value={sensorDescription}
                onChange={(e) => setSensorDescription(e.target.value)}
                placeholder="센서에 대한 설명을 입력하세요"
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="sensor-specs">사양</Label>
              <Textarea
                id="sensor-specs"
                value={sensorSpecs}
                onChange={(e) => setSensorSpecs(e.target.value)}
                placeholder="센서 사양을 입력하세요"
                rows={2}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={handleClose}>
                취소
              </Button>
              <Button onClick={handleCreateSensor} disabled={isSubmitting}>
                {isSubmitting ? '생성 중...' : '센서 생성'}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="plc" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="plc-name">PLC 이름 *</Label>
                <Input
                  id="plc-name"
                  value={plcName}
                  onChange={(e) => setPLCName(e.target.value)}
                  placeholder="PLC 이름을 입력하세요"
                />
              </div>
              <div>
                <Label htmlFor="plc-type">PLC 유형</Label>
                <Select value={plcType} onValueChange={(value: any) => setPLCType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="input">입력</SelectItem>
                    <SelectItem value="output">출력</SelectItem>
                    <SelectItem value="controller">제어기</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="plc-model">모델명</Label>
                <Input
                  id="plc-model"
                  value={plcModel}
                  onChange={(e) => setPLCModel(e.target.value)}
                  placeholder="PLC 모델명"
                />
              </div>
              <div>
                <Label htmlFor="plc-manufacturer">제조사</Label>
                <Input
                  id="plc-manufacturer"
                  value={plcManufacturer}
                  onChange={(e) => setPLCManufacturer(e.target.value)}
                  placeholder="제조사명"
                />
              </div>
              <div>
                <Label htmlFor="plc-io-points">I/O 포인트 수</Label>
                <Input
                  id="plc-io-points"
                  type="number"
                  min="1"
                  value={plcIOPoints}
                  onChange={(e) => setPLCIOPoints(e.target.value)}
                  placeholder="16"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="plc-description">설명</Label>
              <Textarea
                id="plc-description"
                value={plcDescription}
                onChange={(e) => setPLCDescription(e.target.value)}
                placeholder="PLC에 대한 설명을 입력하세요"
                rows={2}
              />
            </div>
            <div>
              <Label htmlFor="plc-specs">사양</Label>
              <Textarea
                id="plc-specs"
                value={plcSpecs}
                onChange={(e) => setPLCSpecs(e.target.value)}
                placeholder="PLC 사양을 입력하세요"
                rows={2}
              />
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={handleClose}>
                취소
              </Button>
              <Button onClick={handleCreatePLC} disabled={isSubmitting}>
                {isSubmitting ? '생성 중...' : 'PLC 생성'}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};