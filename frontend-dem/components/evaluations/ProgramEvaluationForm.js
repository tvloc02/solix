import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '../../contexts/AuthContext';
import { apiMethods } from '../../services/api';
import toast from 'react-hot-toast';
import { saveAs } from 'file-saver';
import PageHeader, { PageHeaderButton } from '../common/PageHeader';
import { confirmModal } from '../common/ConfirmModal';
import { 
  Save, Send, Loader2, ArrowLeft, Check, AlertCircle, 
  Info, HelpCircle, GraduationCap, BookOpen,
  ClipboardCheck, BarChart3, ChevronDown, ChevronUp,
  Award, FileText, CheckCircle2, XCircle, Briefcase, Download, Upload,
  ThumbsUp, ThumbsDown, Lightbulb, PenTool
} from 'lucide-react';

const InfoCard = ({ icon: Icon, label, value }) => (
  <div className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/40 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 flex items-start space-x-4 h-full">
      <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 flex-shrink-0 group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/40 transition-colors">
          <Icon className="w-6 h-6" />
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center">
          <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">{label}</p>
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200 line-clamp-2 leading-relaxed" title={value}>{value || 'Đang tải...'}</p>
      </div>
  </div>
);

const ProgramEvaluationForm = ({ assignmentId, reportId }) => {
  const router = useRouter();
  const { user } = useAuth();
  const importInputRef = useRef(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [program, setProgram] = useState(null);
  const [reportCode, setReportCode] = useState('');
  const [standards, setStandards] = useState([]);
  const [criteria, setCriteria] = useState({});
  
  const [expandedStandards, setExpandedStandards] = useState({});
  const [standardResultOverrides, setStandardResultOverrides] = useState({});
  
  const [evaluation, setEvaluation] = useState({
    program: '',
    assignmentId,
    reportId,
    criteriaResults: {},
    criteriaStrengths: {},
    criteriaWeaknesses: {},
    criteriaRecommendations: {},
    overallComment: '',
    status: 'draft',
    programResult: null,
    standardResults: {},
    evidenceAssessment: {
      adequacy: 'adequate',
      relevance: 'good',
      quality: 'good'
    }
  });

  const toggleStandard = (id) => {
    setExpandedStandards(prev => ({ ...prev, [id]: !prev[id] }));
  };
  
  const loadData = useCallback(async () => {
    if (!assignmentId || !reportId) return;
    
    try {
      setLoading(true);
      
      const assignmentRes = await apiMethods.assignments.getById(assignmentId);
      const assignment = assignmentRes.data?.data;
      const report = assignment?.reportId;

      setReportCode(report?.code || '');
      
      const programId = report?.programId?._id || report?.programId?.id || report?.programId;

      const isMongoId = (v) => typeof v === 'string' && /^[0-9a-fA-F]{24}$/.test(v);

      if (!programId) {
        throw new Error('Không xác định được programId từ phân quyền/báo cáo');
      }
      if (!isMongoId(programId)) {
        console.error('Invalid programId from report:', {
          programId,
          reportProgramId: report?.programId
        });
        throw new Error('programId không hợp lệ (không phải MongoId)');
      }
      
      const programRes = await apiMethods.programs.getById(programId);
      setProgram(programRes.data?.data || null);
      
      const standardsRes = await apiMethods.standards.getAll({
        programId,
        status: 'active',
        limit: 100
      });
      const standardsData = standardsRes.data?.data?.standards || [];
      setStandards(standardsData);
      
      if (standardsData.length > 0) {
        setExpandedStandards(prev => ({ ...prev, [standardsData[0]._id]: true }));
      }
      
      const criteriaMap = {};
      const criteriaPromises = standardsData.map(async (standard) => {
        const criteriaRes = await apiMethods.criteria.getAll({
          standardId: standard._id,
          programId,
          status: 'active',
          limit: 100
        });
        criteriaMap[standard._id] = criteriaRes.data?.data?.criteria || [];
      });
      
      await Promise.all(criteriaPromises);
      setCriteria(criteriaMap);
      
      const evalRes = await apiMethods.evaluations.getAll({ assignmentId, limit: 1 });
      if (evalRes.data?.data?.evaluations?.length > 0) {
        const existingEval = evalRes.data.data.evaluations[0];
        setEvaluation(prev => ({
          ...prev,
          ...existingEval,
          criteriaStrengths: existingEval?.criteriaStrengths || prev.criteriaStrengths,
          criteriaWeaknesses: existingEval?.criteriaWeaknesses || prev.criteriaWeaknesses,
          criteriaRecommendations: existingEval?.criteriaRecommendations || prev.criteriaRecommendations,
          program: programId,
          assignmentId,
          reportId
        }));
      } else {
        const initialCriteriaResults = {};
        const initialCriteriaStrengths = {};
        const initialCriteriaWeaknesses = {};
        const initialCriteriaRecommendations = {};
        
        standardsData.forEach((standard) => {
          (criteriaMap[standard._id] || []).forEach((criterion) => {
            initialCriteriaResults[criterion._id] = '';
            initialCriteriaStrengths[criterion._id] = '';
            initialCriteriaWeaknesses[criterion._id] = '';
            initialCriteriaRecommendations[criterion._id] = '';
          });
        });
        
        setEvaluation(prev => ({
          ...prev,
          program: programId,
          assignmentId,
          reportId,
          criteriaResults: { ...initialCriteriaResults, ...prev.criteriaResults },
          criteriaStrengths: { ...initialCriteriaStrengths, ...prev.criteriaStrengths },
          criteriaWeaknesses: { ...initialCriteriaWeaknesses, ...prev.criteriaWeaknesses },
          criteriaRecommendations: { ...initialCriteriaRecommendations, ...prev.criteriaRecommendations },
          status: 'draft'
        }));
      }
      
    } catch (error) {
      console.error('Error loading evaluation data:', error);
      console.error('Backend response:', error?.response?.data);
      const serverMessage = error?.response?.data?.message;
      const firstValidationError = error?.response?.data?.errors?.[0]?.message;
      toast.error(firstValidationError || serverMessage || 'Không thể tải dữ liệu đánh giá');
    } finally {
      setLoading(false);
    }
  }, [assignmentId, reportId]);
  
  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCriteriaResultChange = (criteriaId, value) => {
    setEvaluation((prev) => ({
      ...prev,
      criteriaResults: {
        ...(prev.criteriaResults || {}),
        [criteriaId]: value
      }
    }));
  };

  const handleTextAreaChange = (field, criteriaId, value) => {
      setEvaluation((prev) => ({
          ...prev,
          [field]: {
              ...(prev[field] || {}),
              [criteriaId]: value
          }
      }));
  };

  const handleStandardResultChange = (standardId, value) => {
    if (value === 'auto') {
      setStandardResultOverrides((prev) => {
        const next = { ...(prev || {}) };
        delete next[standardId];
        return next;
      });
      setEvaluation((prev) => {
        const nextStandardResults = { ...(prev.standardResults || {}) };
        delete nextStandardResults[standardId];
        return {
          ...prev,
          standardResults: nextStandardResults
        };
      });
      return;
    }

    setStandardResultOverrides((prev) => ({
      ...(prev || {}),
      [standardId]: value
    }));
    setEvaluation((prev) => ({
      ...prev,
      standardResults: {
        ...(prev.standardResults || {}),
        [standardId]: value
      }
    }));
  };
  
  const computeResults = useCallback(() => {
    const standardResults = {};
    let criteriaFailCount = 0;
    let standardFailCount = 0;

    (standards || []).forEach((std) => {
      const list = criteria?.[std._id] || [];
      const isConditionalCriteria = (c) => {
        return Boolean(
          c?.isConditional ||
          c?.isCondition ||
          c?.isRequired === true ||
          c?.mandatory === true
        );
      };

      const failCount = list.reduce((acc, c) => {
        const r = evaluation.criteriaResults?.[c._id];
        return acc + (r === 'fail' ? 1 : 0);
      }, 0);

      const nonConditionalFailCount = list.reduce((acc, c) => {
        if (isConditionalCriteria(c)) return acc;
        const r = evaluation.criteriaResults?.[c._id];
        return acc + (r === 'fail' ? 1 : 0);
      }, 0);

      const hasConditionalFail = list.some((c) => {
        if (!isConditionalCriteria(c)) return false;
        const r = evaluation.criteriaResults?.[c._id];
        return r === 'fail';
      });

      criteriaFailCount += failCount;

      const autoStdResult = !hasConditionalFail && nonConditionalFailCount <= 2 ? 'pass' : 'fail';
      const overrideStdResult = standardResultOverrides?.[std._id];
      const stdResult = overrideStdResult || autoStdResult;
      standardResults[std._id] = stdResult;
      if (stdResult === 'fail') standardFailCount += 1;
    });

    let programResult = 'fail';
    if ((standards || []).length > 0 && standardFailCount === 0) {
      programResult = 'pass';
    } else if (standardFailCount <= 2 && criteriaFailCount <= 16) {
      programResult = 'conditional';
    }
    
    // Đảm bảo programResult luôn có giá trị hợp lệ
    programResult = programResult || 'fail';

    return {
      programResult,
      standardResults,
      criteriaFailCount,
      standardFailCount
    };
  }, [criteria, evaluation.criteriaResults, standards, standardResultOverrides]);

  useEffect(() => {
    const computed = computeResults();
    setEvaluation((prev) => ({
      ...prev,
      programResult: computed.programResult,
      standardResults: computed.standardResults
    }));
  }, [computeResults]);

  const validateForm = () => {
    if (!evaluation.overallComment) {
      return false;
    }
    if (!evaluation.programResult) return false;
    return true;
  };

  const exportExcelTemplate = async () => {
    try {
      const res = await apiMethods.evaluations.downloadTemplate(assignmentId);

      const contentType = res?.headers?.['content-type'] || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      const disposition = res?.headers?.['content-disposition'] || '';

      const getFilename = (cd) => {
        const m = /filename=\"?([^\";]+)\"?/i.exec(cd || '');
        return m?.[1];
      };

      const filename = getFilename(disposition) || `DanhGia_${reportCode || 'BaoCao'}.xlsx`;
      const blob = new Blob([res.data], { type: contentType });
      saveAs(blob, filename);
    } catch (e) {
      console.error('Export Excel (API) error:', e);
      toast.error('Không thể xuất file Excel');
    }
  };

  const handleImportFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const res = await apiMethods.evaluations.importExcel(assignmentId, file);
      const importedEval = res?.data?.data;
      if (importedEval) {
        setEvaluation((prev) => ({
          ...prev,
          ...importedEval
        }));
      }
      toast.success('Đã import dữ liệu từ Excel');
    } catch (err) {
      console.error('Import Excel (API) error:', err);
      const serverMessage = err?.response?.data?.message;
      toast.error(serverMessage || err?.message || 'Không thể import file Excel');
    }
  };

  const saveDraft = async () => {
    try {
      setSaving(true);

      let evalId = evaluation._id;
      if (!evalId) {
        const created = await apiMethods.evaluations.create({ assignmentId });
        evalId = created.data?.data?._id;
        setEvaluation((prev) => ({ ...prev, ...(created.data?.data || {}) }));
      }

      // Tạo payload chỉ với các trường có dữ liệu
      const payload = {
        overallComment: evaluation.overallComment || '',
        programResult: evaluation.programResult || 'fail', // Đảm bảo luôn có giá trị
        standardResults: evaluation.standardResults || {},
        evidenceAssessment: evaluation.evidenceAssessment || {
          adequacy: 'adequate',
          relevance: 'good',
          quality: 'good'
        },
        criteriaResults: evaluation.criteriaResults || {}
      };

      // Chỉ thêm các trường nếu có dữ liệu
      if (Object.keys(evaluation.criteriaStrengths || {}).length > 0) {
        payload.criteriaStrengths = evaluation.criteriaStrengths;
      }
      if (Object.keys(evaluation.criteriaWeaknesses || {}).length > 0) {
        payload.criteriaWeaknesses = evaluation.criteriaWeaknesses;
      }
      if (Object.keys(evaluation.criteriaRecommendations || {}).length > 0) {
        payload.criteriaRecommendations = evaluation.criteriaRecommendations;
      }

      console.log('💾 Saving draft with payload:', JSON.stringify(payload, null, 2));

      const response = await apiMethods.evaluations.update(evalId, payload);
      console.log('✅ Save response:', response.data);
      
      toast.success('Đã lưu nháp đánh giá');
    } catch (error) {
      console.error('❌ Error saving draft:', error);
      console.error('Error response data:', error?.response?.data);
      console.error('Error response status:', error?.response?.status);
      
      const serverMessage = error?.response?.data?.message;
      const errorDetails = error?.response?.data?.errors?.map(e => e.message).join('; ') || '';
      
      toast.error(errorDetails || serverMessage || 'Lỗi khi lưu nháp đánh giá');
    } finally {
      setSaving(false);
    }
  };

  const submitEvaluation = async () => {
    if (!validateForm()) {
      toast.error('Vui lòng điền đầy đủ thông tin bắt buộc (Kết quả đánh giá, Nhận xét tổng thể)');
      return;
    }

    const confirmed = await confirmModal({
        title: 'Xác nhận nộp đánh giá',
        message: 'Bạn có chắc chắn muốn nộp đánh giá? Hành động này không thể hoàn tác.',
        confirmText: 'Nộp đánh giá',
        type: 'warning'
    });
    if (!confirmed) return;

    try {
      setSubmitting(true);

      let evalId = evaluation._id;
      if (!evalId) {
        const created = await apiMethods.evaluations.create({ assignmentId });
        evalId = created.data?.data?._id;
        setEvaluation((prev) => ({ ...prev, ...(created.data?.data || {}) }));
      }

      // Tạo payload chỉ với các trường có dữ liệu
      const payload = {
        overallComment: evaluation.overallComment || '',
        programResult: evaluation.programResult || 'fail', // Đảm bảo luôn có giá trị
        standardResults: evaluation.standardResults || {},
        evidenceAssessment: evaluation.evidenceAssessment || {
          adequacy: 'adequate',
          relevance: 'good',
          quality: 'good'
        },
        criteriaResults: evaluation.criteriaResults || {}
      };

      // Chỉ thêm các trường nếu có dữ liệu
      if (Object.keys(evaluation.criteriaStrengths || {}).length > 0) {
        payload.criteriaStrengths = evaluation.criteriaStrengths;
      }
      if (Object.keys(evaluation.criteriaWeaknesses || {}).length > 0) {
        payload.criteriaWeaknesses = evaluation.criteriaWeaknesses;
      }
      if (Object.keys(evaluation.criteriaRecommendations || {}).length > 0) {
        payload.criteriaRecommendations = evaluation.criteriaRecommendations;
      }

      console.log('📤 Submitting evaluation with payload:', JSON.stringify(payload, null, 2));
      
      const updateRes = await apiMethods.evaluations.update(evalId, payload);
      console.log('✅ Update response:', updateRes.data);

      const submitRes = await apiMethods.evaluations.submit(evalId);
      console.log('✅ Submit response:', submitRes.data);
      
      toast.success('Đã nộp đánh giá thành công');
      router.push('/reports/reports');
    } catch (error) {
      console.error('❌ Error submitting evaluation:', error);
      console.error('Error response data:', error?.response?.data);
      console.error('Error response status:', error?.response?.status);
      
      const serverMessage = error?.response?.data?.message;
      const errorDetails = error?.response?.data?.errors?.map(e => e.message).join('; ') || '';
      
      toast.error(
        serverMessage || errorDetails || 'Lỗi khi nộp đánh giá. Vui lòng kiểm tra console để biết chi tiết.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getProgramResultLabel = (result) => {
    const labels = {
      pass: 'Đạt',
      conditional: 'Đạt có điều kiện',
      fail: 'Không đạt'
    };
    return labels[result] || 'Chưa đánh giá';
  };

  const getProgramResultStyles = (result) => {
    if (result === 'pass') return 'bg-emerald-50 border-emerald-200 text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400 dark:ring-emerald-500/30';
    if (result === 'conditional') return 'bg-amber-50 border-amber-200 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-400 dark:ring-amber-500/30';
    if (result === 'fail') return 'bg-rose-50 border-rose-200 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-400 dark:ring-rose-500/30';
    return 'bg-slate-50 border-slate-200 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:border-white/40 dark:text-slate-400 dark:ring-white/10';
  };

  const evaluationStatusText = evaluation.status === 'draft' ? 'Bản nháp' : 'Đã nộp';

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px]">
        <div className="relative">
            <div className="w-12 h-12 border-4 border-indigo-100 dark:border-indigo-900/20 border-t-indigo-600 dark:border-t-indigo-500 rounded-full animate-spin"></div>
        </div>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-4 animate-pulse">Đang tải dữ liệu...</p>
      </div>
    );
  }

  return (
    <div className="font-sans text-slate-800 dark:text-slate-200 space-y-8">

      {/* Header tinh gọn theo Ảnh 1 với màu xanh da trời */}
      <PageHeader
        title="Đánh giá chất lượng giáo dục"
        icon={ClipboardCheck}
        subtitle={`${reportCode || 'N/A'} • ${evaluationStatusText || ''}`}
        actions={
          <>
            <PageHeaderButton
              variant="secondary"
              icon={ArrowLeft}
              label="Quay lại"
              onClick={() => router.push('/reports/reports')}
            />
            <PageHeaderButton
              variant="secondary"
              icon={Download}
              label="Xuất Excel"
              onClick={exportExcelTemplate}
            />
            <PageHeaderButton
              variant="primary"
              icon={Upload}
              label="Nhập Excel"
              onClick={() => importInputRef.current?.click()}
            />
          </>
        }
      />

      <input
        ref={importInputRef}
        type="file"
        accept=".xlsx,.xls"
        className="hidden"
        onChange={handleImportFileChange}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <InfoCard
          icon={GraduationCap}
          label="Chương trình đào tạo"
          value={program?.name}
        />

        <div className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/40 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300 flex items-start space-x-4 h-full">
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 flex-shrink-0">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Kết quả sơ bộ</p>
            <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold w-fit ${getProgramResultStyles(evaluation.programResult)}`}>
              <span>{getProgramResultLabel(evaluation.programResult)}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                {(() => {
                  const computed = computeResults();
                  return `${computed.standardFailCount} TC chuẩn không đạt • ${computed.criteriaFailCount} TC không đạt`;
                })()}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-indigo-50/50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-500/20 rounded-2xl p-5 flex items-start gap-4 shadow-sm">
        <div className="p-2 bg-indigo-100 dark:bg-indigo-500/20 rounded-full shrink-0">
            <Info className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
        </div>
        <div className="text-sm text-slate-700 dark:text-slate-300">
          <p className="font-bold mb-2 text-base text-indigo-900 dark:text-indigo-300">Hướng dẫn nhanh:</p>
          <ul className="space-y-2 ml-1">
            <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-indigo-500 mt-2 shrink-0"></span>
                <span><span className="font-semibold text-slate-900 dark:text-slate-100">Tiêu chí:</span> Chọn Đạt hoặc Không đạt. Nhập minh chứng, điểm mạnh/yếu vào các ô tương ứng.</span>
            </li>
            <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-indigo-500 mt-2 shrink-0"></span>
                <span><span className="font-semibold text-slate-900 dark:text-slate-100">Tiêu chuẩn:</span> Tự động tính (Đạt nếu ≤ 02 tiêu chí không đạt). Có thể ghi đè thủ công.</span>
            </li>
            <li className="flex items-start gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 dark:bg-indigo-500 mt-2 shrink-0"></span>
                <span><span className="font-semibold text-slate-900 dark:text-slate-100">Chương trình:</span> Tự động tổng hợp dựa trên kết quả các Tiêu chuẩn.</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="space-y-6">
        {standards.map((standard, index) => (
          <div key={standard._id} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-white/40 overflow-hidden transition-all duration-300 hover:shadow-md hover:border-indigo-100 dark:hover:border-white/20">
            <div 
              className={`px-6 py-5 border-b border-slate-100 dark:border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer transition-colors ${
                  expandedStandards[standard._id] ? 'bg-slate-50/80 dark:bg-white/5' : 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
              onClick={() => toggleStandard(standard._id)}
            >
              <div className="flex items-center gap-4">
                <div className={`p-3 rounded-xl transition-colors shrink-0 ${
                    evaluation.standardResults?.[standard._id] === 'pass' ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' : 
                    evaluation.standardResults?.[standard._id] === 'fail' ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' : 
                    'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                }`}>
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    {standard.code ? `Tiêu chuẩn ${standard.code}: ` : ''}{standard.name}
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 font-medium">{criteria[standard._id]?.length || 0} tiêu chí thành phần</p>
                </div>
              </div>
              
              <div className="flex items-center gap-4 self-end md:self-auto">
                <div className="flex bg-white dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-white/40 shadow-sm" onClick={(e) => e.stopPropagation()}>
                  {['pass', 'fail'].map((status) => {
                    const isActive = standardResultOverrides?.[standard._id] === status;
                    const autoActive = !standardResultOverrides?.[standard._id] && evaluation.standardResults?.[standard._id] === status;
                    
                    let activeClass = '';
                    if (status === 'pass') activeClass = 'bg-emerald-500 text-white shadow-sm';
                    if (status === 'fail') activeClass = 'bg-rose-500 text-white shadow-sm';

                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => handleStandardResultChange(standard._id, status)}
                        className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all duration-200 ${
                          isActive 
                            ? activeClass 
                            : autoActive && !standardResultOverrides?.[standard._id]
                                ? (status === 'pass' ? 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/10' : 'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-500/10')
                                : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                        }`}
                      >
                        {status === 'pass' ? 'ĐẠT' : 'KHÔNG ĐẠT'}
                      </button>
                    );
                  })}
                  <div className="w-px bg-slate-200 dark:bg-white/10 mx-1 my-1"></div>
                  <button
                    type="button"
                    onClick={() => handleStandardResultChange(standard._id, 'auto')}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold transition-all duration-200 ${
                      !standardResultOverrides?.[standard._id]
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-400'
                        : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'
                    }`}
                    title="Tự động tính theo tiêu chí"
                  >
                    TỰ ĐỘNG
                  </button>
                </div>
                {expandedStandards[standard._id] ? 
                    <ChevronUp className="w-5 h-5 text-indigo-500 dark:text-indigo-400" /> : 
                    <ChevronDown className="w-5 h-5 text-slate-400 dark:text-slate-500" />
                }
              </div>
            </div>

            {expandedStandards[standard._id] && (
              <div className="p-6 bg-slate-50/30 dark:bg-black/20 animate-in slide-in-from-top-2 duration-300 space-y-8">
                  {criteria[standard._id]?.map((criterion, cIndex) => (
                    <div key={criterion._id} className="relative bg-white dark:bg-slate-900 rounded-xl p-6 border border-slate-200 dark:border-white/40 shadow-sm hover:border-indigo-200 dark:hover:border-white/20 hover:shadow-md transition-all">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
                        <div className="flex gap-3">
                           <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-white/5 text-sm font-bold shrink-0">
                              {criterion.code || `${index + 1}.${cIndex + 1}`}
                           </span>
                           <div>
                              <h4 className="text-base font-bold text-slate-800 dark:text-slate-200 leading-snug">
                                {criterion.name}
                              </h4>
                           </div>
                        </div>
                        
                        <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 p-1.5 rounded-xl border border-slate-100 dark:border-white/40 shrink-0 self-start">
                           {['pass', 'fail'].map((status) => {
                                const isActive = evaluation.criteriaResults?.[criterion._id] === status;
                                return (
                                  <button
                                    key={status}
                                    type="button"
                                    onClick={() => handleCriteriaResultChange(criterion._id, status)}
                                    className={`flex items-center px-4 py-2 rounded-lg text-sm font-bold transition-all duration-200 ${
                                      isActive
                                        ? status === 'pass' 
                                          ? 'bg-emerald-500 text-white shadow-md shadow-emerald-200 dark:shadow-none' 
                                          : 'bg-rose-500 text-white shadow-md shadow-rose-200 dark:shadow-none'
                                        : 'text-slate-500 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:shadow-sm'
                                    }`}
                                  >
                                    {status === 'pass' ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <XCircle className="w-4 h-4 mr-2" />}
                                    {status === 'pass' ? 'ĐẠT' : 'KHÔNG ĐẠT'}
                                  </button>
                                )
                           })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {[
                          { key: 'criteriaStrengths', label: 'Điểm mạnh', placeholder: 'Mô tả các điểm mạnh...', icon: ThumbsUp, color: 'text-emerald-500' },
                          { key: 'criteriaWeaknesses', label: 'Điểm yếu', placeholder: 'Mô tả các hạn chế...', icon: ThumbsDown, color: 'text-rose-500' },
                          { key: 'criteriaRecommendations', label: 'Kiến nghị', placeholder: 'Đề xuất cải tiến...', icon: Lightbulb, color: 'text-amber-500' }
                        ].map((field) => {
                          const FieldIcon = field.icon;
                          return (
                            <div key={field.key} className="flex flex-col group/input">
                              <label className="flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                                <FieldIcon className={`w-4 h-4 ${field.color}`} />
                                {field.label}
                              </label>
                              <div className="relative">
                                  {/* Changed background to white (bg-white) */}
                                  <textarea
                                    className="w-full p-4 rounded-xl border border-slate-200 dark:border-white/40 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none h-32 bg-white dark:bg-slate-950"
                                    value={evaluation[field.key]?.[criterion._id] || ''}
                                    onChange={(e) => handleTextAreaChange(field.key, criterion._id, e.target.value)}
                                    placeholder={field.placeholder}
                                  />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-lg border border-slate-200 dark:border-white/40 overflow-hidden">
        <div className="px-8 py-6 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/5">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-200 flex items-center">
            <BarChart3 className="w-6 h-6 mr-3 text-indigo-600 dark:text-indigo-400" />
            Tổng kết đánh giá
          </h2>
        </div>
        
        <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-12">
           <div className="lg:col-span-1">
               <div className="h-full flex flex-col items-center justify-center p-8 bg-slate-900 dark:bg-slate-950 rounded-3xl text-white text-center relative overflow-hidden border border-transparent dark:border-white/40">
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-blue-500 opacity-90 dark:opacity-50"></div>
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500 rounded-full blur-3xl opacity-30"></div>
                  <div className="relative z-10 space-y-4">
                    <div className="text-xs font-bold text-indigo-200 dark:text-indigo-300 uppercase tracking-widest">Kết quả chung cuộc</div>
                    <div className="text-4xl font-black tracking-tight">
                      {getProgramResultLabel(evaluation.programResult)}
                    </div>
                    <div className="inline-block px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm text-xs font-medium text-indigo-100 border border-white/10">
                      {(() => {
                        const computed = computeResults();
                        return `${computed.standardFailCount} TC chuẩn không đạt • ${computed.criteriaFailCount} TC không đạt`;
                      })()}
                    </div>
                  </div>
               </div>
           </div>

           <div className="lg:col-span-2 space-y-4">
                <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                   <FileText className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                   Nhận xét tổng thể <span className="text-rose-500 text-xs font-normal italic">(Bắt buộc)</span>
                </label>
                <textarea
                  className="w-full p-6 rounded-2xl border border-slate-200 dark:border-white/40 text-base text-slate-800 dark:text-slate-200 shadow-sm focus:ring-4 focus:ring-indigo-100 dark:focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none h-48 placeholder-slate-400 dark:placeholder-slate-500 leading-relaxed bg-white dark:bg-slate-950"
                  value={evaluation.overallComment}
                  onChange={(e) => setEvaluation({...evaluation, overallComment: e.target.value})}
                  placeholder="Tóm tắt các điểm mạnh chính, hạn chế còn tồn tại và đề xuất hướng cải tiến chung cho chương trình..."
                />
           </div>
        </div>
      </div>

      {/* Sticky Bottom Footer - Full Width */}
      <div className="sticky bottom-0 z-50 w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-white/40 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] dark:shadow-black/50 p-4 rounded-2xl">
         <div className="max-w-7xl mx-auto flex justify-between items-center px-4">
            <button
              type="button"
              onClick={() => router.push('/reports/reports')}
              className="flex items-center px-6 py-3 rounded-xl text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-sm"
            >
              <ArrowLeft className="w-5 h-5 mr-2" />
              Hủy bỏ
            </button>
            
            <div className="flex gap-3">
              <button
                type="button"
                onClick={saveDraft}
                disabled={saving || submitting}
                className="flex items-center px-6 py-3 rounded-xl text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 border border-indigo-200 dark:border-indigo-500/30 font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? <Loader2 className="animate-spin w-5 h-5 mr-2" /> : <Save className="w-5 h-5 mr-2" />}
                {saving ? 'Đang lưu...' : 'Lưu nháp'}
              </button>
              
              <button
                type="button"
                onClick={submitEvaluation}
                disabled={submitting || saving}
                className="flex items-center px-8 py-3 rounded-xl text-white bg-blue-600 hover:bg-blue-500 dark:hover:bg-blue-700 font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl hover:-translate-y-0.5"
              >
                {submitting ? <Loader2 className="animate-spin w-5 h-5 mr-2" /> : <Send className="w-5 h-5 mr-2" />}
                {submitting ? 'Đang gửi...' : 'Hoàn thành'}
              </button>
            </div>
         </div>
      </div>
    </div>
  );
};

export default ProgramEvaluationForm;