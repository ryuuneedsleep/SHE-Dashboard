import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { findingService } from '../../services/findingService.ts';
import { findingFormSchema, type FindingFormData } from '../../utils/validation.ts';
import type {
  FindingEvidence,
  DepartmentOption,
  FindingCategory,
  HazardCategory,
  RiskLevel,
  SeverityBand,
} from '../../types/finding.ts';
import {
  DEPARTMENT_LIST,
  OPERATIONAL_AREA_LIST,
} from '../../types/finding.ts';
import { useFindingOptions } from '../../hooks/useFindingOptions.ts';
import { DynamicSelect } from '../../components/common/DynamicSelect.tsx';
import { AddOptionModal } from '../../components/common/AddOptionModal.tsx';
import { EvidenceUploadField } from '../../components/findings/EvidenceUploadField.tsx';
import {
  ArrowLeft,
  Save,
  User,
  AlertTriangle,
  MapPin,
  CheckCircle2,
  Camera,
} from 'lucide-react';

type ActiveOptionModal = 'findingCategory' | 'hazardCategory' | 'riskLevel' | null;

export const CreateFindingPage: React.FC = () => {
  const navigate = useNavigate();
  const [evidences, setEvidences] = useState<FindingEvidence[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveOptionModal>(null);
  const [optionFeedback, setOptionFeedback] = useState<string | null>(null);

  const {
    findingCategories,
    hazardCategories,
    riskLevels,
    isLoadingOptions,
    addFindingCategory,
    addHazardCategory,
    addRiskLevel,
  } = useFindingOptions();

  const todayStr = new Date().toISOString().split('T')[0];

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<FindingFormData>({
    resolver: zodResolver(findingFormSchema),
    defaultValues: {
      findingDate: todayStr,
      reporterName: '',
      reporterDepartment: 'Warehouse',
      otherDepartmentName: '',
      reporterSection: '',
      title: '',
      description: '',
      findingCategory: 'UNSAFE_CONDITION',
      hazardCategory: 'PHYSICAL',
      riskLevel: 'MEDIUM',
      operationalArea: 'Warehouse Area A',
      locationDetail: '',
      correctiveAction: '',
      dueDate: '',
    },
  });

  const selectedDepartment = useWatch({ control, name: 'reporterDepartment' });

  const handleCreateOption = async (label: string, severityBand?: SeverityBand) => {
    if (activeModal === 'findingCategory') {
      const created = await addFindingCategory(label);
      setValue('findingCategory', created.value, { shouldValidate: true });
      setOptionFeedback(`Kategori temuan "${created.label}" berhasil ditambahkan.`);
    } else if (activeModal === 'hazardCategory') {
      const created = await addHazardCategory(label);
      setValue('hazardCategory', created.value, { shouldValidate: true });
      setOptionFeedback(`Kategori bahaya "${created.label}" berhasil ditambahkan.`);
    } else if (activeModal === 'riskLevel') {
      const created = await addRiskLevel(label, severityBand || 'MEDIUM');
      setValue('riskLevel', created.value, { shouldValidate: true });
      setOptionFeedback(`Tingkat risiko "${created.label}" berhasil ditambahkan.`);
    }
    setTimeout(() => setOptionFeedback(null), 3500);
  };

  const onSubmit = async (data: FindingFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setUploadStatus(null);

    try {
      const created = await findingService.createFinding({
        title: data.title,
        description: data.description,
        findingCategory: data.findingCategory as FindingCategory,
        hazardCategory: (data.hazardCategory as HazardCategory) || undefined,
        riskLevel: data.riskLevel as RiskLevel,
        findingDate: data.findingDate,
        reporterName: data.reporterName,
        reporterDepartment: data.reporterDepartment as DepartmentOption,
        otherDepartmentName: data.otherDepartmentName || undefined,
        reporterSection: data.reporterSection,
        operationalArea: data.operationalArea,
        locationDetail: data.locationDetail,
        correctiveAction: data.correctiveAction || undefined,
        dueDate: data.dueDate || undefined,
      });

      // Upload pending evidence files if any
      const pendingFiles = evidences.filter((ev) => ev.file);
      if (pendingFiles.length > 0) {
        for (let i = 0; i < pendingFiles.length; i++) {
          const item = pendingFiles[i];
          if (item.file) {
            setUploadStatus(`Mengunggah foto bukti (${i + 1}/${pendingFiles.length})...`);
            await findingService.uploadEvidence(created.id, item.file);
          }
        }
      }

      navigate(`/findings/${created.id}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan laporan.');
    } finally {
      setIsSubmitting(false);
      setUploadStatus(null);
    }
  };

  const modalMeta: Record<
    Exclude<ActiveOptionModal, null>,
    { title: string; fieldLabel: string; placeholder: string; showSeverityBand: boolean }
  > = {
    findingCategory: {
      title: 'Tambah Kategori Temuan Baru',
      fieldLabel: 'Nama Kategori Temuan',
      placeholder: 'Contoh: Near Miss, Environmental Hazard',
      showSeverityBand: false,
    },
    hazardCategory: {
      title: 'Tambah Kategori Bahaya Baru',
      fieldLabel: 'Nama Kategori Bahaya',
      placeholder: 'Contoh: Radiation, Electrical, Fire',
      showSeverityBand: false,
    },
    riskLevel: {
      title: 'Tambah Tingkat Risiko Baru',
      fieldLabel: 'Nama Tingkat Risiko',
      placeholder: 'Contoh: Very High, Moderate, Extreme',
      showSeverityBand: true,
    },
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/findings')}
            className="p-1.5 rounded-[4px] border border-[#E5E7EB] bg-white text-[#666666] hover:text-[#000000] hover:bg-[#F7F8FA] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#000000] tracking-tight">
              Buat Laporan Temuan K3
            </h1>
            <p className="text-xs text-[#666666]">
              Formulir pelaporan bahaya keselamatan kerja (Status awal otomatis OPEN)
            </p>
          </div>
        </div>
      </div>

      {submitError && (
        <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-[4px] text-[#991B1B] text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#DC2626]" />
          <span>{submitError}</span>
        </div>
      )}

      {optionFeedback && (
        <div className="p-3 bg-[#F0FDF4] border border-[#BBF7D0] rounded-[4px] text-[#15803D] text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16A34A]" />
          <span>{optionFeedback}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Section 1: Reporter Information */}
        <div className="bg-white rounded-[6px] border border-[#E5E7EB] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#000000] uppercase tracking-wide border-b border-[#E5E7EB] pb-2">
            <User className="w-4 h-4 text-[#9E2638]" />
            <span>1. Informasi Pelapor</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Nama Pelapor <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('reporterName')}
                placeholder="Nama lengkap pelapor"
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
              {errors.reporterName && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.reporterName.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Departemen Pelapor <span className="text-[#DC2626]">*</span>
              </label>
              <select
                {...register('reporterDepartment')}
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              >
                {DEPARTMENT_LIST.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
              {errors.reporterDepartment && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.reporterDepartment.message}</p>
              )}
            </div>

            {selectedDepartment === 'Lain-lain' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#333333] mb-1">
                  Nama Departemen / Instansi Lain <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  {...register('otherDepartmentName')}
                  placeholder="Sebutkan nama divisi / departemen / vendor..."
                  className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
                />
                {errors.otherDepartmentName && (
                  <p className="text-[11px] text-[#DC2626] mt-1">{errors.otherDepartmentName.message}</p>
                )}
              </div>
            )}

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Section / Area Pelapor <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('reporterSection')}
                placeholder="Contoh: Inbound Storage Section, Line 3 Unit"
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
              {errors.reporterSection && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.reporterSection.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 2: Finding Information */}
        <div className="bg-white rounded-[6px] border border-[#E5E7EB] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#000000] uppercase tracking-wide border-b border-[#E5E7EB] pb-2">
            <AlertTriangle className="w-4 h-4 text-[#9E2638]" />
            <span>2. Informasi Temuan</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Judul Temuan <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('title')}
                placeholder="Ringkasan temuan bahaya..."
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
              {errors.title && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.title.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Deskripsi Temuan <span className="text-[#DC2626]">*</span>
              </label>
              <textarea
                rows={3}
                {...register('description')}
                placeholder="Jelaskan kondisi atau tindakan tidak aman secara spesifik..."
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
              {errors.description && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.description.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Dynamic Finding Category */}
              <div>
                <label className="block text-xs font-semibold text-[#333333] mb-1">
                  Kategori Temuan <span className="text-[#DC2626]">*</span>
                </label>
                <Controller
                  name="findingCategory"
                  control={control}
                  render={({ field }) => (
                    <DynamicSelect
                      value={field.value}
                      options={findingCategories}
                      onChange={field.onChange}
                      onAddNew={() => setActiveModal('findingCategory')}
                      disabled={isLoadingOptions || isSubmitting}
                      placeholder="Pilih Kategori Temuan"
                    />
                  )}
                />
                {errors.findingCategory && (
                  <p className="text-[11px] text-[#DC2626] mt-1">{errors.findingCategory.message}</p>
                )}
              </div>

              {/* Dynamic Hazard Category (Optional) */}
              <div>
                <label className="block text-xs font-semibold text-[#333333] mb-1">
                  Kategori Bahaya (Opsional)
                </label>
                <Controller
                  name="hazardCategory"
                  control={control}
                  render={({ field }) => (
                    <DynamicSelect
                      value={field.value || ''}
                      options={hazardCategories}
                      onChange={field.onChange}
                      onAddNew={() => setActiveModal('hazardCategory')}
                      allowEmpty={true}
                      emptyLabel="Pilih Kategori Bahaya"
                      disabled={isLoadingOptions || isSubmitting}
                    />
                  )}
                />
              </div>

              {/* Dynamic Risk Level */}
              <div>
                <label className="block text-xs font-semibold text-[#333333] mb-1">
                  Tingkat Risiko <span className="text-[#DC2626]">*</span>
                </label>
                <Controller
                  name="riskLevel"
                  control={control}
                  render={({ field }) => (
                    <DynamicSelect
                      value={field.value}
                      options={riskLevels}
                      onChange={field.onChange}
                      onAddNew={() => setActiveModal('riskLevel')}
                      disabled={isLoadingOptions || isSubmitting}
                      placeholder="Pilih Tingkat Risiko"
                    />
                  )}
                />
                {errors.riskLevel && (
                  <p className="text-[11px] text-[#DC2626] mt-1">{errors.riskLevel.message}</p>
                )}
              </div>

              {/* Finding Date */}
              <div>
                <label className="block text-xs font-semibold text-[#333333] mb-1">
                  Tanggal Temuan <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="date"
                  {...register('findingDate')}
                  className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
                />
                {errors.findingDate && (
                  <p className="text-[11px] text-[#DC2626] mt-1">{errors.findingDate.message}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Location */}
        <div className="bg-white rounded-[6px] border border-[#E5E7EB] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#000000] uppercase tracking-wide border-b border-[#E5E7EB] pb-2">
            <MapPin className="w-4 h-4 text-[#9E2638]" />
            <span>3. Lokasi Temuan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Area Operasional <span className="text-[#DC2626]">*</span>
              </label>
              <select
                {...register('operationalArea')}
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              >
                {OPERATIONAL_AREA_LIST.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>
              {errors.operationalArea && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.operationalArea.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Detail Lokasi <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                {...register('locationDetail')}
                placeholder="Contoh: Lorong B2 Rak 3, Stasiun Las 02"
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
              {errors.locationDetail && (
                <p className="text-[11px] text-[#DC2626] mt-1">{errors.locationDetail.message}</p>
              )}
            </div>
          </div>
        </div>

        {/* Section 4: Corrective Action (Optional) */}
        <div className="bg-white rounded-[6px] border border-[#E5E7EB] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#000000] uppercase tracking-wide border-b border-[#E5E7EB] pb-2">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            <span>4. Rencana Tindakan Perbaikan (Opsional)</span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Rencana Tindakan Perbaikan
              </label>
              <textarea
                rows={2}
                {...register('correctiveAction')}
                placeholder="Tindakan yang perlu dilakukan untuk menghilangkan bahaya..."
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#333333] mb-1">
                Target Selesai (Due Date)
              </label>
              <input
                type="date"
                {...register('dueDate')}
                className="w-full text-xs text-[#000000] rounded-[4px] border border-[#E5E7EB] py-2 px-3 bg-white focus:outline-none focus:border-[#9E2638] focus:ring-1 focus:ring-[#9E2638]"
              />
            </div>
          </div>
        </div>

        {/* Section 5: Evidence Upload (Max 3 Photos) */}
        <div className="bg-white rounded-[6px] border border-[#E5E7EB] shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#000000] uppercase tracking-wide border-b border-[#E5E7EB] pb-2">
            <Camera className="w-4 h-4 text-[#9E2638]" />
            <span>5. Dokumentasi Foto Bukti</span>
          </div>

          <EvidenceUploadField
            evidences={evidences}
            onChange={setEvidences}
            disabled={isSubmitting}
            maxFiles={3}
          />
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/findings')}
            className="px-4 py-2.5 rounded-[4px] border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] text-[#333333] text-xs font-semibold transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-[4px] bg-[#9E2638] hover:bg-[#7F1F2E] text-white text-xs font-semibold shadow-xs transition-colors flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isSubmitting ? (uploadStatus || 'Menyimpan...') : 'Kirim Laporan Temuan'}</span>
          </button>
        </div>
      </form>

      {/* Add Dynamic Option Dialog */}
      {activeModal && (
        <AddOptionModal
          isOpen={true}
          title={modalMeta[activeModal].title}
          fieldLabel={modalMeta[activeModal].fieldLabel}
          placeholder={modalMeta[activeModal].placeholder}
          showSeverityBand={modalMeta[activeModal].showSeverityBand}
          onClose={() => setActiveModal(null)}
          onSubmit={handleCreateOption}
        />
      )}
    </div>
  );
};

export default CreateFindingPage;
