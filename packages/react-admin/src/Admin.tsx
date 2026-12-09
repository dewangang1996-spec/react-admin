import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Trash2,
  CheckCircle2,
  Lock,
  Upload,
  ClipboardList,
  PlusCircle,
  Layers,
  Image as ImageIcon,
  Palette,
  Ticket,
  IndianRupee,
  FolderPlus,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ContentResource, Profile, SiteSettings, TestItem } from '../types/database';

interface Props {
  userProfile: Profile | null;
  settings: SiteSettings;
  onSettingsUpdated: (s: SiteSettings) => void;
}

type AdminTab =
  | 'tests'
  | 'questions'
  | 'sections'
  | 'banner-design'
  | 'coupons-earning';

interface CustomSection {
  id: string;
  name: string;
  slug: string;
  description: string;
}

interface CouponCode {
  id: string;
  code: string;
  discountPercent: number;
  targetName: string;
  active: boolean;
}

interface SaleRecord {
  id: string;
  buyer: string;
  itemTitle: string;
  amount: number;
  couponUsed?: string;
  date: string;
}

const STORAGE_KEY_SECTIONS = 'cg_pro_custom_sections_v1';
const STORAGE_KEY_COUPONS = 'cg_pro_coupons_v1';
const STORAGE_KEY_SALES = 'cg_pro_sales_v1';
const STORAGE_KEY_DESIGN = 'cg_pro_design_v1';

export function AdminPanelPage({ userProfile, settings, onSettingsUpdated }: Props) {
  const [tab, setTab] = useState<AdminTab>('tests');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Tests & Exams
  const [tests, setTests] = useState<TestItem[]>([]);
  const [qCounts, setQCounts] = useState<Record<string, number>>({});
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState('CG Vyapam');
  const [customExamName, setCustomExamName] = useState('');
  const [dur, setDur] = useState(60);
  const [marks, setMarks] = useState(100);
  const [neg, setNeg] = useState(0.33);
  const [paid, setPaid] = useState(false);

  // Questions
  const [tid, setTid] = useState('');
  const [qText, setQText] = useState('');
  const [oA, setOA] = useState('');
  const [oB, setOB] = useState('');
  const [oC, setOC] = useState('');
  const [oD, setOD] = useState('');
  const [ans, setAns] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [exp, setExp] = useState('');
  const [bulkJson, setBulkJson] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Custom Sections & Content Items
  const [items, setItems] = useState<ContentResource[]>([]);
  const [customSections, setCustomSections] = useState<CustomSection[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SECTIONS);
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 'sec-1', name: 'वैकेंसी / भर्ती', slug: 'vacancy', description: 'नई सरकारी भर्ती अपडेट' },
      { id: 'sec-2', name: 'करेंट अफेयर्स', slug: 'current-affair', description: 'दैनिक व मासिक करेंट अफेयर्स' },
      { id: 'sec-3', name: 'स्टडी मटेरियल', slug: 'material', description: 'नोट्स और PDF' },
    ];
  });
  const [selectedSectionId, setSelectedSectionId] = useState<string>('sec-1');
  const [newSecName, setNewSecName] = useState('');
  const [newSecDesc, setNewSecDesc] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cSum, setCSum] = useState('');
  const [cUrl, setCUrl] = useState('');
  const [cTag, setCTag] = useState('CG Vyapam');

  // Banner & Design
  const [bName, setBName] = useState(settings.brand_name || 'CG Exam Pro');
  const [tag, setTag] = useState(settings.tagline || '');
  const [tick, setTick] = useState(settings.ticker_text || '');
  const [wa, setWa] = useState(settings.whatsapp_url || '');
  const [ads, setAds] = useState(settings.show_ads !== false);
  const [adCode, setAdCode] = useState<string>((settings as any)?.ad_code || '');
  const [bannerImgUrl, setBannerImgUrl] = useState<string>(() => {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_KEY_DESIGN) || '{}');
      return d.bannerImgUrl || '';
    } catch {
      return '';
    }
  });
  const [accentColor, setAccentColor] = useState<string>(() => {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_KEY_DESIGN) || '{}');
      return d.accentColor || '#4f46e5';
    } catch {
      return '#4f46e5';
    }
  });
  const [smoothMode, setSmoothMode] = useState<boolean>(() => {
    try {
      const d = JSON.parse(localStorage.getItem(STORAGE_KEY_DESIGN) || '{}');
      return d.smoothMode !== false;
    } catch {
      return true;
    }
  });

  // Coupons & Earnings
  const [coupons, setCoupons] = useState<CouponCode[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_COUPONS) || '[]');
    } catch {
      return [];
    }
  });
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [discountPct, setDiscountPct] = useState(20);
  const [couponTarget, setCouponTarget] = useState('सभी Paid टेस्ट व कोर्स');

  const [sales, setSales] = useState<SaleRecord[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY_SALES) || '[]');
    } catch {
      return [];
    }
  });
  const [buyerName, setBuyerName] = useState('');
  const [soldItemTitle, setSoldItemTitle] = useState('');
  const [soldAmount, setSoldAmount] = useState(99);
  const [soldCoupon, setSoldCoupon] = useState('');

  const notify = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 4500);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SECTIONS, JSON.stringify(customSections));
    } catch {}
  }, [customSections]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_COUPONS, JSON.stringify(coupons));
    } catch {}
  }, [coupons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SALES, JSON.stringify(sales));
    } catch {}
  }, [sales]);

  const fetchAll = async () => {
    const { data: t, error: tErr } = await supabase
      .from('tests')
      .select('*')
      .order('created_at', { ascending: false });

    if (tErr) {
      notify('टेस्ट लोड करने में त्रुटि: ' + tErr.message);
    } else if (t) {
      setTests(t as TestItem[]);
      if (t.length > 0) {
        setTid((prev) => prev || t[0].id);
      }
    }

    const { data: qRows } = await supabase.from('questions').select('test_id');
    if (Array.isArray(qRows)) {
      const counts: Record<string, number> = {};
      for (const row of qRows as any[]) {
        if (row?.test_id) {
          counts[row.test_id] = (counts[row.test_id] || 0) + 1;
        }
      }
      setQCounts(counts);
    }

    const { data: c } = await supabase
      .from('content_resources')
      .select('*')
      .order('created_at', { ascending: false });
    if (c) setItems(c as ContentResource[]);
  };

  useEffect(() => {
    if (userProfile?.role === 'admin') {
      fetchAll();
    }
  }, [userProfile]);

  useEffect(() => {
    if (tests.length > 0 && !tid) {
      setTid(tests[0].id);
    }
  }, [tests, tid]);

  if (!userProfile || userProfile.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto my-12 bg-white dark:bg-slate-900 p-8 rounded-2xl text-center border dark:border-slate-800">
        <Lock className="w-10 h-10 text-amber-500 mx-auto mb-2" />
        <h2 className="text-lg font-bold">केवल Admin के लिए सुरक्षित</h2>
      </div>
    );
  }

  const finalCategory =
    cat === 'CUSTOM' ? (customExamName.trim() || 'General Exam') : cat;

  const addTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);

    const workingPayload: Record<string, any> = {
      title: title.trim(),
      category: finalCategory,
      duration_minutes: Number(dur),
      total_marks: Number(marks),
      negative_marking: Number(neg),
      is_paid: paid,
      is_published: true,
    };

    let created: any = null;
    let error: any = null;

    for (let attempt = 0; attempt < 10; attempt++) {
      const res = await supabase.from('tests').insert([workingPayload]).select().single();
      created = res.data;
      error = res.error;
      if (!error) break;

      const missingColMatch = error.message.match(/Could not find the '([^']+)' column/i);
      if (missingColMatch && missingColMatch[1] && missingColMatch[1] in workingPayload) {
        delete workingPayload[missingColMatch[1]];
      } else {
        break;
      }
    }

    setBusy(false);
    if (error) {
      notify('टेस्ट बनाने में त्रुटि: ' + error.message);
      return;
    }

    setTitle('');
    setCustomExamName('');
    setPaid(false);
    await fetchAll();
    if (created?.id) setTid(created.id);
    notify(`"${finalCategory}" का टेस्ट जुड़ गया!`);
  };

  const addQ = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tid) {
      notify('पहले टेस्ट चुनें!');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('questions').insert([
      {
        test_id: tid,
        question_text: qText.trim(),
        option_a: oA.trim(),
        option_b: oB.trim(),
        option_c: oC.trim(),
        option_d: oD.trim(),
        correct_option: ans,
        explanation: exp.trim(),
        marks: 1,
      },
    ]);
    setBusy(false);
    if (error) notify(error.message);
    else {
      setQText('');
      setOA('');
      setOB('');
      setOC('');
      setOD('');
      setExp('');
      await fetchAll();
      notify('प्रश्न जुड़ गया!');
    }
  };

  const handleBulkUpload = async () => {
    const activeTestId = tid || (tests.length > 0 ? tests[0].id : '');
    if (!activeTestId) {
      notify('कृपया पहले एक टेस्ट बनाएं!');
      return;
    }
    if (!bulkJson.trim()) {
      notify('कृपया JSON प्रश्न डेटा पेस्ट करें!');
      return;
    }

    setBulkBusy(true);
    try {
      const cleaned = bulkJson
        .trim()
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();

      const parsed = JSON.parse(cleaned);
      const list = Array.isArray(parsed) ? parsed : parsed?.questions;

      if (!Array.isArray(list) || list.length === 0) {
        notify('अमान्य JSON: कृपया प्रश्नों की Array [...] पेस्ट करें।');
        setBulkBusy(false);
        return;
      }

      const mappedRows = list.map((item: any, index: number) => {
        const optsObj = item.options || {};
        const optA = String(optsObj.A ?? item.option_a ?? '').trim();
        const optB = String(optsObj.B ?? item.option_b ?? '').trim();
        const optC = String(optsObj.C ?? item.option_c ?? '').trim();
        const optD = String(optsObj.D ?? item.option_d ?? '').trim();
        const correctVal = String(item.correct ?? item.correct_option ?? 'A')
          .trim()
          .toUpperCase();

        return {
          test_id: activeTestId,
          question_number: index + 1,
          section_name: String(item.section ?? item.subject ?? 'सामान्य').trim(),
          subject: String(item.section ?? item.subject ?? 'सामान्य').trim(),
          question_text: String(item.question ?? item.question_text ?? '').trim(),
          option_a: optA,
          option_b: optB,
          option_c: optC,
          option_d: optD,
          options: [optA, optB, optC, optD],
          correct_option: correctVal,
          explanation: String(item.explanation ?? '').trim(),
          marks: Number(item.marks ?? 1),
        };
      });

      const validRows = mappedRows.filter(
        (r) => r.question_text && r.option_a && r.option_b && r.option_c && r.option_d
      );

      if (validRows.length === 0) {
        notify('कोई वैध प्रश्न नहीं मिला।');
        setBulkBusy(false);
        return;
      }

      let rowsToInsert: Record<string, any>[] = validRows.map((r) => ({ ...r }));
      let uploadError: any = null;

      for (let attempt = 0; attempt < 12; attempt++) {
        const res = await supabase.from('questions').insert(rowsToInsert);
        uploadError = res.error;
        if (!uploadError) break;

        const missingColMatch = uploadError.message.match(/Could not find the '([^']+)' column/i);
        if (missingColMatch && missingColMatch[1]) {
          const badCol = missingColMatch[1];
          rowsToInsert = rowsToInsert.map((row) => {
            const copy = { ...row };
            delete copy[badCol];
            return copy;
          });
        } else {
          break;
        }
      }

      if (uploadError) {
        notify('अपलोड त्रुटि: ' + uploadError.message);
        setBulkBusy(false);
        return;
      }

      setBulkJson('');
      await fetchAll();
      notify(`${validRows.length} प्रश्न अपलोड हो गए!`);
    } catch (err: any) {
      notify('JSON त्रुटि: ' + (err?.message || 'सिंटैक्स जाँचें'));
    } finally {
      setBulkBusy(false);
    }
  };

  const createCustomSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSecName.trim()) return;
    const slug = newSecName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u0900-\u097f]+/g, '-')
      .replace(/^-|-$/g, '');
    const created: CustomSection = {
      id: `sec-${Date.now()}`,
      name: newSecName.trim(),
      slug: slug || `section-${Date.now()}`,
      description: newSecDesc.trim() || 'कस्टम सेक्शन',
    };
    setCustomSections((prev) => [...prev, created]);
    setSelectedSectionId(created.id);
    setNewSecName('');
    setNewSecDesc('');
    notify(`नया सेक्शन "${created.name}" जुड़ गया!`);
  };

  const deleteCustomSection = (id: string) => {
    setCustomSections((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (selectedSectionId === id && next[0]) {
        setSelectedSectionId(next[0].id);
      }
      return next;
    });
    notify('सेक्शन हटा दिया गया!');
  };

  const activeSectionObj = customSections.find((s) => s.id === selectedSectionId);
  const mappedDbType: 'vacancy' | 'current-affair' | 'material' =
    activeSectionObj?.slug === 'current-affair'
      ? 'current-affair'
      : activeSectionObj?.slug === 'material'
      ? 'material'
      : 'vacancy';

  const addSectionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const sectionTag = activeSectionObj ? `${activeSectionObj.name} (${cTag})` : cTag;
    const { error } = await supabase.from('content_resources').insert([
      {
        type: mappedDbType,
        title: cTitle.trim(),
        summary: cSum.trim(),
        external_url: cUrl.trim() || '#',
        tag: sectionTag.trim(),
      },
    ]);
    setBusy(false);
    if (error) notify(error.message);
    else {
      setCTitle('');
      setCSum('');
      setCUrl('');
      notify('आइटम प्रकाशित हो गया!');
      fetchAll();
    }
  };

  const saveBannerAndDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      localStorage.setItem(
        STORAGE_KEY_DESIGN,
        JSON.stringify({ bannerImgUrl, accentColor, smoothMode })
      );
      document.documentElement.style.setProperty('--brand-accent', accentColor);
    } catch {}

    const workingPayload: Record<string, any> = {
      ...settings,
      brand_name: bName,
      tagline: tag,
      ticker_text: tick,
      whatsapp_url: wa,
      show_ads: ads,
      ad_code: adCode,
    };

    let error: any = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const res = await supabase
        .from('site_settings')
        .upsert(workingPayload, { onConflict: 'id' });
      error = res.error;
      if (!error) break;

      const missingColMatch = error.message.match(/Could not find the '([^']+)' column/i);
      if (missingColMatch && missingColMatch[1] && missingColMatch[1] in workingPayload) {
        delete workingPayload[missingColMatch[1]];
      } else {
        break;
      }
    }

    setBusy(false);
    if (error) notify('सेव करने में त्रुटि: ' + error.message);
    else {
      onSettingsUpdated(workingPayload as SiteSettings);
      notify('बैनर, डिज़ाइन और सेटिंग्स सेव हो गई!');
    }
  };

  const generateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponCodeInput
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    if (!cleanCode) return;
    const item: CouponCode = {
      id: `cpn-${Date.now()}`,
      code: cleanCode,
      discountPercent: Math.min(90, Math.max(1, Number(discountPct) || 10)),
      targetName: couponTarget.trim() || 'सभी कोर्स व टेस्ट',
      active: true,
    };
    setCoupons((prev) => [item, ...prev]);
    setCouponCodeInput('');
    notify(`डिस्काउंट कोड "${cleanCode}" (${item.discountPercent}% OFF) तैयार!`);
  };

  const addSaleEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!soldItemTitle.trim()) return;
    const record: SaleRecord = {
      id: `sale-${Date.now()}`,
      buyer: buyerName.trim() || 'Student',
      itemTitle: soldItemTitle.trim(),
      amount: Math.max(0, Number(soldAmount) || 0),
      couponUsed: soldCoupon.trim().toUpperCase() || undefined,
      date: new Date().toLocaleDateString('hi-IN'),
    };
    setSales((prev) => [record, ...prev]);
    setBuyerName('');
    setSoldItemTitle('');
    setSoldCoupon('');
    notify('बिक्री और कमाई रिकॉर्ड में जुड़ गई!');
  };

  const totalEarnings = sales.reduce((sum, s) => sum + Number(s.amount || 0), 0);
  const inp =
    'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm';

  const tabs: {
    id: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'tests', label: '1. टेस्ट व एग्जाम', icon: ClipboardList },
    { id: 'questions', label: '2. प्रश्न जोड़ें', icon: PlusCircle },
    { id: 'sections', label: '3. सेक्शन व कंटेंट', icon: Layers },
    { id: 'banner-design', label: '4. बैनर व डिज़ाइन', icon: Palette },
    { id: 'coupons-earning', label: '5. कूपन व कमाई', icon: IndianRupee },
  ];

  return (
    <div className="pb-16 space-y-5">
      {/* Top Admin Summary Bar */}
      <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 text-white rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-8 h-8 shrink-0"/>
          <div>
            <h1 className="text-xl font-bold">Admin मास्टर कंट्रोल</h1>
            <p className="text-xs text-blue-100">
              टेस्ट, सेक्शन, बैनर, डिज़ाइन, कूपन और कमाई — सब यहीं से मैनेज करें
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold flex-wrap">
          <span className="bg-white/15 px-3 py-1.5 rounded-xl">टेस्ट: {tests.length}</span>
          <span className="bg-white/15 px-3 py-1.5 rounded-xl">सेक्शन: {customSections.length}</span>
          <span className="bg-emerald-500/90 px-3 py-1.5 rounded-xl">कमाई: ₹{totalEarnings}</span>
        </div>
      </div>

      {msg && (
        <div className="bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0"/>
          <span>{msg}</span>
        </div>
      )}

      {/* Clean Section Switcher */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold border transition ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0"/>
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: UNLIMITED EXAMS & TESTS */}
      {tab === 'tests' && (
        <div className="grid md:grid-cols-2 gap-5">
          <form
            onSubmit={addTest}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
          >
            <h2 className="font-bold text-base">नया एग्जाम / मॉक टेस्ट बनाएं</h2>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="टेस्ट का नाम लिखें"
              className={inp}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select value={cat} onChange={(e) => setCat(e.target.value)} className={inp}>
                <option value="CG Vyapam">CG Vyapam</option>
                <option value="CGPSC">CGPSC</option>
                <option value="Shikshak Bharti">शिक्षक भर्ती</option>
                <option value="Railway & SSC">Railway & SSC</option>
                <option value="CUSTOM">+ नया एग्जाम नाम लिखें</option>
              </select>
              {cat === 'CUSTOM' ? (
                <input
                  required
                  value={customExamName}
                  onChange={(e) => setCustomExamName(e.target.value)}
                  placeholder="नए एग्जाम का नाम"
                  className={inp}
                />
              ) : (
                <input
                  type="number"
                  value={dur}
                  onChange={(e) => setDur(Number(e.target.value))}
                  placeholder="समय (मिनट)"
                  className={inp}
                />
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                value={dur}
                onChange={(e) => setDur(Number(e.target.value))}
                placeholder="मिनट"
                className={inp}
              />
              <input
                type="number"
                value={marks}
                onChange={(e) => setMarks(Number(e.target.value))}
                placeholder="कुल अंक"
                className={inp}
              />
              <input
                type="number"
                step="0.01"
                value={neg}
                onChange={(e) => setNeg(Number(e.target.value))}
                placeholder="नेगेटिव"
                className={inp}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />
              <span>केवल Paid छात्रों के लिए</span>
            </label>
            <button
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
            >
              {busy ? 'सेव हो रहा है...' : 'टेस्ट जोड़ें'}
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-2.5">
            <h2 className="font-bold text-base">सभी टेस्ट ({tests.length})</h2>
            {tests.map((t) => (
              <div
                key={t.id}
                className="flex justify-between items-center p-2.5 rounded-xl border dark:border-slate-800 text-sm"
              >
                <div>
                  <div className="font-semibold flex items-center gap-2 flex-wrap">
                    <span>{t.title}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        t.is_paid
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                      }`}
                    >
                      {t.is_paid ? 'PAID' : 'FREE'}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-semibold">
                      {qCounts[t.id] || 0} प्रश्न
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {t.category} • {t.duration_minutes}m
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await supabase.from('tests').delete().eq('id', t.id);
                    fetchAll();
                  }}
                  className="text-rose-600 p-1.5"
                >
                  <Trash2 className="w-4 h-4"/>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: QUESTIONS */}
      {tab === 'questions' && (
        <div className="space-y-6 max-w-3xl">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border-2 border-indigo-500/40 dark:border-indigo-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600"/>
                <h2 className="font-bold">Bulk JSON प्रश्न अपलोड</h2>
              </div>
              <span className="text-xs text-slate-500">
                चयनित टेस्ट में {qCounts[tid] || 0} प्रश्न
              </span>
            </div>

            <select value={tid} onChange={(e) => setTid(e.target.value)} className={inp}>
              <option value="">-- पहले टेस्ट चुनें --</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category}) — {qCounts[t.id] || 0} प्रश्न
                </option>
              ))}
            </select>

            <textarea
              rows={6}
              value={bulkJson}
              onChange={(e) => setBulkJson(e.target.value)}
              placeholder='[{"section":"सामान्य ज्ञान","question":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correct":"A","explanation":"..."}]'
              className={`${inp} font-mono text-xs`}
            />

            <button
              type="button"
              disabled={bulkBusy}
              onClick={handleBulkUpload}
              className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
            >
              {bulkBusy ? 'अपलोड हो रहा है...' : 'Bulk प्रश्न अपलोड करें'}
            </button>
          </div>

          <form
            onSubmit={addQ}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
          >
            <h2 className="font-bold">एक-एक प्रश्न जोड़ें</h2>
            <select value={tid} onChange={(e) => setTid(e.target.value)} className={inp}>
              <option value="">-- टेस्ट चुनें --</option>
              {tests.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
            </select>
            <textarea
              required
              rows={2}
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="प्रश्न लिखें"
              className={inp}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input required value={oA} onChange={(e) => setOA(e.target.value)} placeholder="विकल्प A" className={inp} />
              <input required value={oB} onChange={(e) => setOB(e.target.value)} placeholder="विकल्प B" className={inp} />
              <input required value={oC} onChange={(e) => setOC(e.target.value)} placeholder="विकल्प C" className={inp} />
              <input required value={oD} onChange={(e) => setOD(e.target.value)} placeholder="विकल्प D" className={inp} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={ans}
                onChange={(e) => setAns(e.target.value as 'A' | 'B' | 'C' | 'D')}
                className={inp}
              >
                <option value="A">सही उत्तर: A</option>
                <option value="B">सही उत्तर: B</option>
                <option value="C">सही उत्तर: C</option>
                <option value="D">सही उत्तर: D</option>
              </select>
              <input value={exp} onChange={(e) => setExp(e.target.value)} placeholder="व्याख्या (वैकल्पिक)" className={inp} />
            </div>
            <button
              disabled={busy}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm"
            >
              {busy ? 'सेव हो रहा है...' : 'प्रश्न जोड़ें'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: ADD/DELETE CUSTOM SECTIONS & MANAGE CONTENT */}
      {tab === 'sections' && (
        <div className="space-y-5">
          {/* Create & Delete Custom Sections */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-indigo-600"/>
              <h2 className="font-bold text-base">कस्टम सेक्शन जोड़ें या हटाएं</h2>
            </div>

            <form onSubmit={createCustomSection} className="grid sm:grid-cols-3 gap-2">
              <input
                required
                value={newSecName}
                onChange={(e) => setNewSecName(e.target.value)}
                placeholder="नया सेक्शन नाम (जैसे: मॉडल पेपर)"
                className={inp}
              />
              <input
                value={newSecDesc}
                onChange={(e) => setNewSecDesc(e.target.value)}
                placeholder="संक्षिप्त विवरण"
                className={inp}
              />
              <button
                type="submit"
                className="py-2 px-4 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
              >
                + सेक्शन जोड़ें
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {customSections.map((sec) => {
                const isSel = sec.id === selectedSectionId;
                return (
                  <div
                    key={sec.id}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold ${
                      isSel
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <button type="button" onClick={() => setSelectedSectionId(sec.id)}>
                      {sec.name}
                    </button>
                    {customSections.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteCustomSection(sec.id)}
                        title="सेक्शन हटाएं"
                        className={isSel ? 'text-white/80 hover:text-white' : 'text-rose-600'}
                      >
                        <Trash2 className="w-3.5 h-3.5"/>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Content Inside Selected Section */}
          <div className="grid md:grid-cols-2 gap-5">
            <form
              onSubmit={addSectionItem}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-3"
            >
              <h2 className="font-bold text-base">
                "{activeSectionObj?.name || 'सेक्शन'}" में पोस्ट डालें
              </h2>
              <input
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="शीर्षक लिखें"
                className={inp}
              />
              <input
                value={cTag}
                onChange={(e) => setCTag(e.target.value)}
                placeholder="टैग (जैसे: CG Vyapam, CGPSC)"
                className={inp}
              />
              <input
                value={cUrl}
                onChange={(e) => setCUrl(e.target.value)}
                placeholder="लिंक / PDF URL (वैकल्पिक)"
                className={inp}
              />
              <textarea
                required
                rows={3}
                value={cSum}
                onChange={(e) => setCSum(e.target.value)}
                placeholder="विवरण लिखें"
                className={inp}
              />
              <button
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
              >
                {busy ? 'प्रकाशित हो रहा है...' : 'प्रकाशित करें'}
              </button>
            </form>

            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-2.5">
              <h2 className="font-bold text-base">प्रकाशित पोस्ट ({items.length})</h2>
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center p-2.5 rounded-xl border dark:border-slate-800 text-sm"
                >
                  <div>
                    <div className="font-semibold">{item.title}</div>
                    <div className="text-xs text-slate-500">{item.tag}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await supabase.from('content_resources').delete().eq('id', item.id);
                      fetchAll();
                    }}
                    className="text-rose-600 p-1.5"
                  >
                    <Trash2 className="w-4 h-4"/>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BANNER, ADS & DESIGN CUSTOMIZATION */}
      {tab === 'banner-design' && (
        <form
          onSubmit={saveBannerAndDesign}
          className="max-w-3xl bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-4"
        >
          <div className="flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-indigo-600"/>
            <h2 className="font-bold text-base">बैनर, विज्ञापन और डिज़ाइन सेटिंग्स</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">ब्रांड / साइट नाम</label>
              <input value={bName} onChange={(e) => setBName(e.target.value)} className={inp} />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">थीम रंग (Design Accent)</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="h-10 w-14 rounded border cursor-pointer"
                />
                <input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className={inp} />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">बैनर इमेज URL (अपना बैनर लिंक)</label>
            <input
              value={bannerImgUrl}
              onChange={(e) => setBannerImgUrl(e.target.value)}
              placeholder="https://... (बैनर इमेज का लिंक)"
              className={inp}
            />
          </div>

          <input
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            placeholder="टैगलाइन"
            className={inp}
          />
          <input
            value={tick}
            onChange={(e) => setTick(e.target.value)}
            placeholder="टिकर / सूचना संदेश"
            className={inp}
          />
          <input
            value={wa}
            onChange={(e) => setWa(e.target.value)}
            placeholder="WhatsApp संपर्क लिंक"
            className={inp}
          />

          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={ads} onChange={(e) => setAds(e.target.checked)} />
              <span>विज्ञापन / Ad स्लॉट दिखाएं</span>
            </label>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={smoothMode}
                onChange={(e) => setSmoothMode(e.target.checked)}
              />
              <span>स्मूथ हल्का डिज़ाइन मोड</span>
            </label>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">AdSense / HTML विज्ञापन कोड</label>
            <textarea
              rows={4}
              value={adCode}
              onChange={(e) => setAdCode(e.target.value)}
              placeholder="यहाँ विज्ञापन कोड पेस्ट करें..."
              className={`${inp} font-mono text-xs`}
            />
          </div>

          <button
            disabled={busy}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
          >
            {busy ? 'सेव हो रहा है...' : 'बैनर व डिज़ाइन सेव करें'}
          </button>
        </form>
      )}

      {/* TAB 5: DISCOUNT COUPONS & EARNINGS */}
      {tab === 'coupons-earning' && (
        <div className="grid md:grid-cols-2 gap-5">
          {/* Discount Coupon Generator */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <Ticket className="w-5 h-5 text-indigo-600"/>
              <h2 className="font-bold text-base">ऑफ़र / डिस्काउंट कूपन बनाएं</h2>
            </div>

            <form onSubmit={generateCoupon} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={couponCodeInput}
                  onChange={(e) => setCouponCodeInput(e.target.value)}
                  placeholder="कोड (जैसे: CG50)"
                  className={inp}
                />
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={discountPct}
                  onChange={(e) => setDiscountPct(Number(e.target.value))}
                  placeholder="छूट %"
                  className={inp}
                />
              </div>
              <input
                value={couponTarget}
                onChange={(e) => setCouponTarget(e.target.value)}
                placeholder="किस टेस्ट या कोर्स के लिए"
                className={inp}
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm"
              >
                कूपन कोड जनरेट करें
              </button>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between p-2.5 rounded-xl border dark:border-slate-800 text-xs"
                >
                  <div>
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400">
                      {c.code}
                    </span>{' '}
                    — <b>{c.discountPercent}% OFF</b> ({c.targetName})
                  </div>
                  <button
                    type="button"
                    onClick={() => setCoupons((prev) => prev.filter((x) => x.id !== c.id))}
                    className="text-rose-600 p-1"
                  >
                    <Trash2 className="w-4 h-4"/>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Sales & Earnings Tracker */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-emerald-600"/>
                <h2 className="font-bold text-base">बिक्री व कुल कमाई</h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                कुल: ₹{totalEarnings}
              </span>
            </div>

            <form onSubmit={addSaleEntry} className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="छात्र का नाम / ईमेल"
                  className={inp}
                />
                <input
                  type="number"
                  min={0}
                  value={soldAmount}
                  onChange={(e) => setSoldAmount(Number(e.target.value))}
                  placeholder="राशि (₹)"
                  className={inp}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={soldItemTitle}
                  onChange={(e) => setSoldItemTitle(e.target.value)}
                  placeholder="खरीदा गया टेस्ट / कोर्स"
                  className={inp}
                />
                <input
                  value={soldCoupon}
                  onChange={(e) => setSoldCoupon(e.target.value)}
                  placeholder="कूपन कोड (वैकल्पिक)"
                  className={inp}
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm"
              >
                बिक्री / कमाई जोड़ें
              </button>
            </form>

            <div className="space-y-2">
              {sales.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between p-2.5 rounded-xl border dark:border-slate-800 text-xs"
                >
                  <div>
                    <div className="font-bold">
                      {s.itemTitle} — <span className="text-emerald-600">₹{s.amount}</span>
                    </div>
                    <div className="text-slate-500">
                      {s.buyer} • {s.date} {s.couponUsed ? `• कूपन: ${s.couponUsed}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSales((prev) => prev.filter((x) => x.id !== s.id))}
                    className="text-rose-600 p-1"
                  >
                    <Trash2 className="w-4 h-4"/>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPanelPage;
