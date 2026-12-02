import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, setDoc, getDoc, getDocs, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { ProductionOrder, SavedQuote, SavedContract, BoardStage, CustomCost } from '../types';
import { formatCurrencyBRL } from '../utils';
import { useAuth } from '../components/AuthProvider';
import { Link } from 'react-router-dom';
import ExtraCostsModal from '../components/ExtraCostsModal';
import { normalizeStr } from '../utils/fixDatabase';
import PageTitle from '../components/PageTitle';
import { estimateLaserCutCost, STEEL_PRICE_PER_KG } from '../utils/freightDimensions';
import { addBusinessDays, businessDaysUntil, formatBR, parseISODate } from '../utils/businessDays';

// Prazo do contrato em dias úteis (campo "Prazo de entrega" do Gerar Contrato; padrão 30)
const getDeliveryDays = (item: { originalData?: any }): number => {
    const od = item.originalData || {};
    const raw = od.parsedContractData?.deliveryDays ?? od.deliveryDays;
    const n = Number(raw);
    return n > 0 ? n : 30;
};

// Data limite = "Pago em" + prazo em dias úteis
const getDeadline = (item: { originalData?: any }): string | null => {
    const paid = item.originalData?.paymentDate;
    return paid ? addBusinessDays(paid, getDeliveryDays(item)) : null;
};

enum OperationType {
  LIST = 'list',
  UPDATE = 'update',
  DELETE = 'delete'
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  console.error(`Firestore Error [${operationType}] on ${path}: `, error);
  // Removido o alert para não travar a tela com erros de permissão de coleções vazias/antigas
}

export interface DashboardItem {
  id: string;
  title: string;
  subtitle: string;
  stage: BoardStage;
  value: number;
  source: 'quote' | 'contract' | 'queue';
  profit?: number;
  cost?: number;
  baseStairCost?: number;
  freightCost?: number;
  tollCost?: number;
  customCosts?: CustomCost[];
  originalData: any;
  createdAt: string;
}

export const estimateFreightFromLocation = (location: string): number => {
    if (!location || typeof location !== 'string') return 0;
    const loc = location.toLowerCase();

    // Fábrica em Campinas (CEP 13104-096)
    if (loc.includes('campinas') || loc.includes('valinhos') || loc.includes('vinhedo') || loc.includes('hortolândia') || loc.includes('hortolandia') || loc.includes('sumaré') || loc.includes('sumare') || loc.includes('paulínia') || loc.includes('paulinia') || loc.includes('indaiatuba')) {
        return 90;
    }
    if (loc.includes('sorocaba') || loc.includes('votorantim')) {
        return 228.80;
    }
    if (loc.includes('são paulo') || loc.includes('sao paulo') || loc.includes('capital') || loc.includes('jardim marília') || loc.includes('marilia') || loc.includes('perus') || loc.includes('itaim') || loc.includes('tatuapé') || loc.includes('tatuape') || loc.includes('zona leste') || loc.includes('zona sul') || loc.includes('zona oeste') || loc.includes('zona norte') || loc.includes('osasco') || loc.includes('guarulhos')) {
        return 185.00;
    }
    if (loc.includes('santo andré') || loc.includes('santo andre') || loc.includes('são bernardo') || loc.includes('sao bernardo') || loc.includes('são caetano') || loc.includes('sao caetano') || loc.includes('diadema') || loc.includes('mauá') || loc.includes('maua') || loc.includes('abc')) {
        return 220.00;
    }
    if (loc.includes('santos') || loc.includes('praia grande') || loc.includes('guarujá') || loc.includes('guaruja') || loc.includes('litoral') || loc.includes('são sebastião') || loc.includes('ubatuba')) {
        return 290.00;
    }
    if (loc.includes('poços de caldas') || loc.includes('pocos de caldas') || loc.includes('pouso alegre') || loc.includes('minas') || loc.includes('mg')) {
        return 340.00;
    }
    if (loc.includes('cravinhos') || loc.includes('ribeirão preto') || loc.includes('ribeirao preto') || loc.includes('franca') || loc.includes('sertãozinho') || loc.includes('sertaozinho') || loc.includes('araraquara') || loc.includes('são carlos') || loc.includes('sao carlos')) {
        return 420.00;
    }
    if (loc.includes('rio de janeiro') || loc.includes('rj') || loc.includes('botânico') || loc.includes('botanico') || loc.includes('niterói') || loc.includes('niteroi')) {
        return 850.00;
    }
    if (loc.includes('curitiba') || loc.includes('pr') || loc.includes('paraná') || loc.includes('parana')) {
        return 680.00;
    }

    if (loc.includes('- sp') || loc.includes(', sp') || loc.includes('/sp')) {
        return 190.00;
    }
    if (loc.trim().length > 3 && loc.trim() !== 'retroativo') {
        return 160.00;
    }
    return 0;
};

const STAGES: { id: BoardStage, label: string, color: string, headerColor: string }[] = [
    { id: 'orcamento', label: 'Orçamentos', color: 'bg-yellow-400 text-white', headerColor: 'border-yellow-400 text-yellow-600' },
    { id: 'contrato', label: 'Contrato assinado e pagamento inicial feito', color: 'bg-blue-500 text-white', headerColor: 'border-blue-500 text-blue-600' },
    { id: 'corte', label: 'Enviadas para corte a laser', color: 'bg-purple-600 text-white', headerColor: 'border-purple-600 text-purple-600' },
    { id: 'soldagem', label: 'Etapa Soldagem', color: 'bg-pink-500 text-white', headerColor: 'border-pink-500 text-pink-600' },
    { id: 'pronta', label: 'Soldagem concluída — finalização da escada', color: 'bg-orange-500 text-white', headerColor: 'border-orange-500 text-orange-600' },
    { id: 'pronta_transp', label: 'Soldagem concluída — finalização da escada (Transportadora)', color: 'bg-amber-600 text-white', headerColor: 'border-amber-600 text-amber-700' },
    { id: 'instalacao', label: 'Instalação confirmada — orientações finais', color: 'bg-teal-600 text-white', headerColor: 'border-teal-600 text-teal-600' },
    { id: 'coleta', label: 'Coleta transportadora confirmada', color: 'bg-indigo-600 text-white', headerColor: 'border-indigo-600 text-indigo-600' },
    { id: 'concluido', label: 'Concluído', color: 'bg-green-500 text-white', headerColor: 'border-green-500 text-green-600' }
];

const QUICK_COSTS = [
    "Custo material (Jeferson)",
    "Custo material extra (parafusos..)",
    "Custo pedágio",
    "Custo gasolina",
    "Custo diária",
    "Custo comissão",
    "Custo imposto",
    "Custo alimentação"
];

// Campo "Pago em": guarda o que está sendo digitado e só salva data completa (ano >= 2000); limpar é pelo ×.
// Antes o campo era preso ao valor salvo: ao digitar o 1º número do ano (0002) a data era ignorada
// e o campo apagava sozinho, então digitar pelo teclado nunca salvava (só o calendário funcionava).
export function PaymentDateInput({ value, onSave }: { value: string; onSave: (date: string) => void }) {
    const [text, setText] = useState(value);
    const [focused, setFocused] = useState(false);
    useEffect(() => { if (!focused) setText(value); }, [value, focused]);
    const isComplete = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number(d.slice(0, 4)) >= 2000;
    return (
        <input
            type="date"
            value={text}
            onChange={(e) => {
                const d = e.target.value;
                setText(d);
                if (isComplete(d) && d !== value) onSave(d);
            }}
            onFocus={() => setFocused(true)}
            onBlur={() => {
                setFocused(false);
                // Data pela metade: volta pra salva (pra limpar tem o ×)
                if (!isComplete(text)) setText(value);
            }}
            title="Dia que o cliente pagou o sinal"
            className="w-full text-xs bg-transparent border-none p-0 focus:ring-0 text-gray-700 dark:text-gray-300 cursor-pointer"
        />
    );
}

// Campo "E-mail (Para alertas)": mostra o e-mail salvo mesmo que ele chegue depois (antes usava defaultValue,
// que só lia na 1ª vez e ficava vazio), salva ao sair do campo ou no Enter e mostra "✓ salvo".
export function ClientEmailInput({ value, onSave }: { value: string; onSave: (email: string) => Promise<boolean | void> | boolean | void }) {
    const [text, setText] = useState(value);
    const [focused, setFocused] = useState(false);
    const [status, setStatus] = useState<'' | 'saving' | 'saved' | 'error'>('');
    useEffect(() => { if (!focused) setText(value); }, [value, focused]);
    const save = async () => {
        const email = text.trim();
        if (email === value.trim()) return;
        setStatus('saving');
        const ok = await onSave(email);
        if (ok === false) { setStatus('error'); return; }
        setStatus('saved');
        setTimeout(() => setStatus(''), 2500);
    };
    return (
        <div className="flex items-center gap-1">
            <input
                type="email"
                placeholder="E-mail (Para alertas)"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => { setFocused(false); save(); }}
                onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                className="w-full max-w-[200px] bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 outline-none focus:border-highlight focus:ring-1 focus:ring-highlight text-gray-700 dark:text-gray-200"
            />
            {status && <span className={`text-[10px] font-bold ${status === 'saved' ? 'text-green-600' : status === 'error' ? 'text-red-600' : 'text-gray-400'}`}>{status === 'saved' ? '✓ salvo' : status === 'error' ? 'erro ao salvar' : '...'}</span>}
        </div>
    );
}

export default function ProductionQueue() {
    const [items, setItems] = useState<DashboardItem[]>([]);
    const [timeFilter, setTimeFilter] = useState<'all' | 'month' | 'week' | 'custom'>('all');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');
    const [stageFilter, setStageFilter] = useState<'all' | BoardStage>('all');
    const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
    const { user } = useAuth();
    
    // States for custom costs input
    const [newCostName, setNewCostName] = useState('');
    const [newCostValue, setNewCostValue] = useState('');

    const [paidModalOpen, setPaidModalOpen] = useState(false);
    const [paidModalItem, setPaidModalItem] = useState<DashboardItem | null>(null);
    const [paidModalPercent, setPaidModalPercent] = useState('');
    const [paidModalValue, setPaidModalValue] = useState('');

    const [extraCostsModalOpen, setExtraCostsModalOpen] = useState(false);
    const [extraCostsModalItem, setExtraCostsModalItem] = useState<DashboardItem | null>(null);

    // Global settings for tax/commission
    const [globalSettings, setGlobalSettings] = useState({ taxPercentage: 0, commissionPercentage: 0 });
    const [rawContractsMap, setRawContractsMap] = useState<Record<string, any>>({});

    useEffect(() => {
        if (!user) return;
        getDoc(doc(db, 'settings', 'production_costs')).then(snap => {
            if (snap.exists()) {
                setGlobalSettings({
                    taxPercentage: snap.data().taxPercentage || 0,
                    commissionPercentage: snap.data().commissionPercentage || 0
                });
            }
        }).catch(e => console.error("Error fetching settings", e));
    }, [user]);

    useEffect(() => {
        if (!user) return;
        
        let loadedQuotes: DashboardItem[] = [];
        let loadedContracts: DashboardItem[] = [];
        let loadedQueue: DashboardItem[] = [];
        let rawContractsData: Record<string, any> = {};

        const updateItems = () => {
            const queueWithSyncedDates = loadedQueue.map(q => {
                let contractData = q.originalData?.contractId ? rawContractsData[q.originalData.contractId] : null;
                if (!contractData) {
                    const normTitle = normalizeStr(q.title);
                    const matchId = Object.keys(rawContractsData).find(id => normalizeStr(rawContractsData[id].clientName) === normTitle);
                    if (matchId) {
                        contractData = rawContractsData[matchId];
                        q.originalData.contractId = matchId;
                    }
                }

                if (contractData) {
                    if (contractData.deliveryDate) {
                        q.originalData.deliveryDate = contractData.deliveryDate;
                    }
                    if (contractData.paymentDate) {
                        q.originalData.paymentDate = contractData.paymentDate;
                    }
                    if (contractData.customAddress) {
                        q.originalData.location = contractData.customAddress;
                    } 
                    
                    let parsed: any = contractData.contractData;
                    if (typeof parsed === 'string') {
                        let maxIters = 5;
                        while (typeof parsed === 'string' && maxIters > 0) {
                            try { parsed = JSON.parse(parsed); } catch(e) { break; }
                            maxIters--;
                        }
                    }
                    if (parsed?.contractData) {
                        let inner = parsed.contractData;
                        let maxIters = 5;
                        while (typeof inner === 'string' && maxIters > 0) {
                            try { inner = JSON.parse(inner); } catch(e) { break; }
                            maxIters--;
                        }
                        parsed = inner;
                    }
                    if (!parsed || typeof parsed !== 'object') parsed = {};

                    // E-mail do cliente: o digitado aqui (fila) > o salvo no contrato por aqui > o do Gerar Contrato
                    if (!q.originalData.clientEmail) {
                        const contractEmail = contractData.clientEmail || parsed?.userData?.email || parsed?.email;
                        if (contractEmail) q.originalData.clientEmail = String(contractEmail).trim();
                    }

                    if (contractData.treadDepth && !parsed.treadDepth && !parsed.pisante) parsed.treadDepth = contractData.treadDepth;
                    if (contractData.stepHeight && !parsed.stepHeight && !parsed.altura) parsed.stepHeight = contractData.stepHeight;
                    if (contractData.stairWidth && !parsed.stairWidth && !parsed.largura) parsed.stairWidth = contractData.stairWidth;
                    if (contractData.totalSteps && !parsed.steps && !parsed.degraus) parsed.steps = contractData.totalSteps;
                    if (contractData.wallFixation && !parsed.wallFixation) parsed.wallFixation = contractData.wallFixation;
                    if (contractData.freightCost && !parsed.freightCost) parsed.freightCost = contractData.freightCost;
                    if (contractData.tollCost && !parsed.tollCost) parsed.tollCost = contractData.tollCost;
                    if (contractData.measurementsNotes && !parsed.measurementsNotes) parsed.measurementsNotes = contractData.measurementsNotes;

                    q.originalData.parsedContractData = parsed;
                    q.originalData.contractData = contractData;

                    if (!q.originalData.location) {
                        const addr = parsed?.userData?.address;
                        if (addr && (addr.street || addr.city)) {
                            q.originalData.location = `${addr.street || ''}, ${addr.number || ''} - ${addr.city || ''}`.replace(/^, /, '');
                        }
                    }
                    if (contractData.clientName && contractData.clientName !== 'NOVO CLIENTE (Editar)') {
                        q.title = contractData.clientName;
                    }
                    q.subtitle = q.originalData.location || `Data de Entrega: ${contractData.deliveryDate || 'N/A'}`;
                }
                return q;
            });

            const queueContractIds = new Set(loadedQueue.map(q => q.originalData?.contractId).filter(Boolean));
            const missingContracts = Object.keys(rawContractsData).filter(id => {
                const c = rawContractsData[id];
                return c.status === 'producao' && c.status !== 'cancelado' && !queueContractIds.has(id);
            }).map(id => {
                const data = rawContractsData[id];
                return {
                    id: id,
                    title: data.clientName,
                    subtitle: data.customAddress || 'Retroativo',
                    stage: 'contrato' as any,
                    value: data.totalValue || 0,
                    source: 'contract' as any,
                    originalData: data,
                    createdAt: data.createdAt
                };
            });

            // Cartão da fila antes do contrato: o filtro de duplicados abaixo fica com o primeiro de cada contrato,
            // e antes o contrato "solto" escondia o cartão (aparecia "Corrigir Vínculo" mesmo com cartão)
            let all = [...loadedQuotes, ...queueWithSyncedDates, ...loadedContracts, ...missingContracts];
            
            // Deduplicate by contractId to avoid ghosts where a contract is in queue and also matched incorrectly
            const seenContracts = new Set();
            const validNames = new Set();
            
            // First pass: collect all names from contracts and queue
            all.forEach(item => {
                if (item.source === 'contract' || item.source === 'queue') {
                    const name = normalizeStr(item.title);
                    if (name && name !== 'sem nome') {
                        validNames.add(name);
                    }
                }
            });

            all = all.filter(item => {
                const name = normalizeStr(item.title);
                
                // If it's a quote, hide it if a contract/queue item already exists with the same name
                if (item.source === 'quote') {
                    if (name && name !== 'sem nome' && validNames.has(name)) {
                        return false;
                    }
                    return true;
                }
                
                const cId = item.originalData?.contractId || item.id;
                if (cId && seenContracts.has(cId)) return false;
                if (cId) seenContracts.add(cId);
                return true;
            });
            
            all.sort((a, b) => {
                const dateA = a.originalData?.deliveryDate;
                const dateB = b.originalData?.deliveryDate;
                
                if (dateA && dateB) {
                    return new Date(dateA).getTime() - new Date(dateB).getTime();
                } else if (dateA) {
                    return -1;
                } else if (dateB) {
                    return 1;
                } else {
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                }
            });

            // COMPUTAR CUSTOS REAIS
            all = all.map(item => {
                let autoCost = 0;
                
                // Garantir pcd com extração profunda (mesma lógica do ContractsList)
                let pcd: any = item.originalData?.parsedContractData;
                if (!pcd && item.originalData?.contractData) {
                    pcd = item.originalData.contractData;
                }
                if (!pcd && item.source === 'quote') {
                    pcd = item.originalData;
                }
                
                let maxIters = 5;
                while (typeof pcd === 'string' && maxIters > 0) {
                    try { pcd = JSON.parse(pcd); } catch(e) { break; }
                    maxIters--;
                }
                if (pcd?.contractData) {
                    let inner = pcd.contractData;
                    let maxIters2 = 5;
                    while (typeof inner === 'string' && maxIters2 > 0) {
                        try { inner = JSON.parse(inner); } catch(e) { break; }
                        maxIters2--;
                    }
                    pcd = inner;
                }
                if (!pcd || typeof pcd !== 'object') pcd = {};

                const contractObj = (item.originalData?.contractId ? rawContractsData[item.originalData.contractId] : null) || 
                    rawContractsData[item.id] || 
                    Object.values(rawContractsData).find((c: any) => normalizeStr(c.clientName) === normalizeStr(item.title));

                if (contractObj) {
                    if (contractObj.treadDepth && !pcd.treadDepth && !pcd.pisante) pcd.treadDepth = contractObj.treadDepth;
                    if (contractObj.stepHeight && !pcd.stepHeight && !pcd.altura) pcd.stepHeight = contractObj.stepHeight;
                    if (contractObj.stairWidth && !pcd.stairWidth && !pcd.largura) pcd.stairWidth = contractObj.stairWidth;
                    if (contractObj.totalSteps && !pcd.steps && !pcd.degraus) pcd.steps = contractObj.totalSteps;
                    if (contractObj.wallFixation && !pcd.wallFixation) pcd.wallFixation = contractObj.wallFixation;
                    if (contractObj.freightCost && !pcd.freightCost) pcd.freightCost = contractObj.freightCost;
                    if (contractObj.tollCost && !pcd.tollCost) pcd.tollCost = contractObj.tollCost;
                    if (contractObj.measurementsNotes && !pcd.measurementsNotes) pcd.measurementsNotes = contractObj.measurementsNotes;
                }

                if (item.originalData) item.originalData.parsedContractData = pcd;
                
                let val = item.value || 0;
                if (val === 0) {
                    if (pcd?.totalValue) val = pcd.totalValue;
                    else if (pcd?.selectedOption?.totalPrice) val = pcd.selectedOption.totalPrice;
                    else if (pcd?.finalStairPrice) val = (pcd.finalStairPrice || 0) + (pcd.finalLandingsPrice || 0);
                    else if (item.originalData?.totalValue) val = item.originalData.totalValue;
                    else if (contractObj?.totalValue) val = contractObj.totalValue;
                }

                // Obter o valor real da venda SEM os juros de cartão (para não inflar o faturamento nem o lucro)
                const explicitBase = Number(pcd?.baseTotalValue) || 
                                     Number(pcd?.paymentDetails?.baseSaleValue) || 
                                     Number(contractObj?.baseTotalValue) || 
                                     Number(item.originalData?.baseTotalValue);

                const interestVal = Number(pcd?.interestValue) || 
                                    Number(pcd?.paymentDetails?.interestValue) || 
                                    Number(pcd?.paymentDetails?.totalInterestAmount) || 
                                    Number(contractObj?.interestValue) || 
                                    Number(item.originalData?.interestValue) || 0;

                const stairP = Number(pcd?.finalStairPrice) || 0;
                const landingsP = Number(pcd?.finalLandingsPrice) || 0;
                const guardrailP = Number(pcd?.finalGuardrailPrice) || 0;
                const gateP = Number(pcd?.finalGatePrice) || 0;
                const sideBarP = pcd?.hasStairSideBar ? (Number(pcd?.stairSideBarPrice) || 0) : 0;
                const optPrice = Number(pcd?.selectedOption?.totalPrice) || 0;
                const structTotal = (stairP + landingsP + guardrailP + gateP + sideBarP) || optPrice;
                const freightP = Number(pcd?.freightCost) || Number(contractObj?.freightCost) || 0;
                const installP = Number(pcd?.installationCost) || Number(contractObj?.installationCost) || 0;
                const extrasP = Number(pcd?.extrasCost) || Number(contractObj?.extrasCost) || 0;
                const discountP = Number(pcd?.paymentDetails?.discountValue) || 0;
                const calculatedBase = Math.max(0, (structTotal + freightP + installP + extrasP) - discountP);

                if (explicitBase > 0) {
                    val = explicitBase;
                } else if (interestVal > 0 && val > interestVal) {
                    val = val - interestVal;
                } else if (structTotal > 0 && calculatedBase > 0 && calculatedBase < val - 1) {
                    // Se o total registrado incluir juros da maquininha, deduz para obter o valor real recebido
                    val = calculatedBase;
                }

                item.value = val;
                
                const getProp = (parsed: any, key: string) => {
                    if (parsed?.selectedOption && parsed.selectedOption[key] !== undefined && parsed.selectedOption[key] !== '') return parsed.selectedOption[key];
                    if (parsed?.inputData && parsed.inputData[key] !== undefined && parsed.inputData[key] !== '') return parsed.inputData[key];
                    if (parsed && parsed[key] !== undefined && parsed[key] !== '') return parsed[key];
                    if (contractObj && (contractObj as any)[key] !== undefined && (contractObj as any)[key] !== '') return (contractObj as any)[key];
                    return undefined;
                };

                let treadNum = Number(getProp(pcd, 'treadDepth')) || Number(getProp(pcd, 'treadDepthCm')) || Number(getProp(pcd, 'pisante')) || Number(getProp(pcd, 'tread')) || 0;
                let heightNum = Number(getProp(pcd, 'stepHeight')) || Number(getProp(pcd, 'stepHeightCm')) || Number(getProp(pcd, 'altura')) || Number(getProp(pcd, 'height')) || 0;
                let widthNum = Number(getProp(pcd, 'stairWidth')) || Number(getProp(pcd, 'widthCm')) || Number(getProp(pcd, 'largura')) || Number(getProp(pcd, 'width')) || 0;
                let stepsNum = Number(getProp(pcd, 'structureSteps')) || Number(getProp(pcd, 'steps')) || Number(getProp(pcd, 'desiredSteps')) || Number(getProp(pcd, 'totalSteps')) || Number(getProp(pcd, 'degraus')) || 0;

                const notes = contractObj?.measurementsNotes || pcd?.measurementsNotes || item.subtitle || '';
                if (notes && typeof notes === 'string') {
                    if (!stepsNum) {
                        const m = notes.match(/(?:DEGRAUS:?\s*(\d+)|(\d+)\s*degraus)/i);
                        if (m) stepsNum = Number(m[1] || m[2]);
                    }
                    if (!treadNum) {
                        const m = notes.match(/(?:PISADA:?\s*([\d,.]+)|PISANTE:?\s*([\d,.]+)|([\d,.]+)\s*cm\s*pisada)/i);
                        if (m) treadNum = parseFloat((m[1] || m[2] || m[3]).replace(',', '.'));
                    }
                    if (!heightNum) {
                        const m = notes.match(/(?:ALTURA:?\s*([\d,.]+)|([\d,.]+)\s*cm\s*altura)/i);
                        if (m) heightNum = parseFloat((m[1] || m[2]).replace(',', '.'));
                    }
                    if (!widthNum) {
                        const m = notes.match(/(?:LARGURA:?\s*([\d,.]+)|([\d,.]+)\s*cm\s*largura)/i);
                        if (m) widthNum = parseFloat((m[1] || m[2]).replace(',', '.'));
                    }
                }

                if (!heightNum && stepsNum > 0) {
                    let totH = Number(getProp(pcd, 'totalHeight')) || Number(getProp(pcd, 'alturaTotal')) || 0;
                    if (totH > 500) totH = totH / 10;
                    if (totH > 0) heightNum = totH / stepsNum;
                    else heightNum = 19;
                }
                if (!treadNum && stepsNum > 0) treadNum = 25;
                if (!widthNum && (stepsNum > 0 || treadNum > 0)) widthNum = 70;

                // Normalização de Unidades (se vier em milímetros em vez de centímetros)
                if (widthNum > 150) widthNum = widthNum / 10;
                if (treadNum > 60) treadNum = treadNum / 10;
                if (heightNum > 60) heightNum = heightNum / 10;

                const TUBE_PRICE_PER_METER = 10;
                const STEEL_DENSITY = 7850;

                let pesoAcoKg = 0;
                // Com orçamento do Jefferson salvo (Conferência do Laser), vale o valor dele; senão, a estimativa do site
                const jeffersonTotal = Number((item.originalData as any)?.jeffersonQuote?.total) || 0;
                const laserCost = jeffersonTotal > 0 ? jeffersonTotal : estimateLaserCutCost({ steps: stepsNum, treadDepthCm: treadNum, stepHeightCm: heightNum > 0 ? heightNum : 19, widthCm: widthNum, treadMaterial: getProp(pcd, 'treadMaterial') });

                const landingsList = getProp(pcd, 'landings') || getProp(pcd, 'patamares');
                if (landingsList && Array.isArray(landingsList)) {
                    let landingsAreaM2 = 0;
                    landingsList.forEach((l: any) => {
                        if (!l.isAccessoriesOnly) {
                            let lLen = Number(l.length) || 0;
                            let lWid = Number(l.width) || 0;
                            if (lLen > 250) lLen = lLen / 10;
                            if (lWid > 250) lWid = lWid / 10;
                            lLen += 20;
                            lWid += 20;
                            landingsAreaM2 += (lLen * lWid) / 10000;
                        }
                    });
                    const landingsWeight = landingsAreaM2 * (3.34 / 1000) * STEEL_DENSITY;
                    pesoAcoKg += landingsWeight;
                }

                let totalTubosLinear = 0;
                if (landingsList && Array.isArray(landingsList)) {
                    landingsList.forEach((l: any) => {
                        if (l.hasGuardrail) {
                            const numSides = l.guardrailFormat === 'U' ? 3 : l.guardrailFormat === 'L' ? 2 : 1;
                            let gL1 = Number(l.guardrailLength) || 0;
                            let gL2 = Number(l.guardrailLength2) || 0;
                            let gL3 = Number(l.guardrailLength3) || 0;
                            if (gL1 > 350) gL1 = gL1 / 10;
                            if (gL2 > 350) gL2 = gL2 / 10;
                            if (gL3 > 350) gL3 = gL3 / 10;
                            const totalLinear = gL1 + (numSides >= 2 ? gL2 : 0) + (numSides >= 3 ? gL3 : 0);
                            let h = Number(l.guardrailHeight) || 90;
                            if (h > 250) h = h / 10;
                            
                            const innerL1 = Math.max(0, gL1 - 6);
                            const t1 = Math.max(2, Math.max(1, Math.round(innerL1 / 15)) + 1);
                            const hL1 = ((h - 6) / 100) * t1;
                            
                            let hL2 = 0;
                            if (numSides >= 2) {
                                const innerL2 = Math.max(0, gL2 - 6);
                                const t2 = Math.max(2, Math.max(1, Math.round(innerL2 / 15)) + 1);
                                hL2 = ((h - 6) / 100) * t2;
                            }
                            let hL3 = 0;
                            if (numSides >= 3) {
                                const innerL3 = Math.max(0, gL3 - 6);
                                const t3 = Math.max(2, Math.max(1, Math.round(innerL3 / 15)) + 1);
                                hL3 = ((h - 6) / 100) * t3;
                            }
                            const totalVertical = hL1 + hL2 + hL3;
                            const baseLinear = (totalLinear / 100) * 2;
                            totalTubosLinear += totalVertical + baseLinear;
                        }
                        if (l.hasGate && l.gateLength > 0 && l.gateHeight > 0) {
                            const gateLen = l.gateLength;
                            const gateH = l.gateHeight;
                            const innerL = Math.max(0, gateLen - 6);
                            const t = Math.max(2, Math.max(1, Math.round(innerL / 15)) + 1);
                            const horiz = (gateLen / 100) * 2;
                            const vert = ((gateH - 6) / 100) * t;
                            totalTubosLinear += horiz + vert;
                        }
                    });
                }

                const standaloneGuardrails = getProp(pcd, 'standaloneGuardrails');
                if (standaloneGuardrails && Array.isArray(standaloneGuardrails)) {
                    standaloneGuardrails.forEach((g: any) => {
                        let len = Number(g.length) || 0;
                        let h = Number(g.height) || 90;
                        if (len > 350) len = len / 10;
                        if (h > 250) h = h / 10;
                        const innerL = Math.max(0, len - 6);
                        const t = Math.max(2, Math.max(1, Math.round(innerL / 15)) + 1);
                        const horiz = (len / 100) * 2;
                        const vert = ((h - 6) / 100) * t;
                        totalTubosLinear += horiz + vert;
                    });
                }

                autoCost = (totalTubosLinear * TUBE_PRICE_PER_METER) + laserCost + (pesoAcoKg * STEEL_PRICE_PER_KG);

                // Estimativa de fabricação da escada (caso medidas não tenham sido salvas)
                if (autoCost === 0 && val > 0) {
                    autoCost = Math.round(val * 0.216 * 100) / 100;
                }

                // Trava de sanidade para o custo automático de materiais básicos (aço/tubos)
                // Numa escada metálica comum, o custo de aço nunca deve ultrapassar 50% da venda total
                if (val > 0 && autoCost > val * 0.5) {
                    autoCost = Math.round(val * 0.25 * 100) / 100;
                }

                // Extras + Legacy
                let extraCostsTotal = 0;
                if (item.originalData?.extraCosts) {
                    extraCostsTotal = item.originalData.extraCosts.reduce((acc: number, c: any) => acc + (c.total || 0), 0);
                }
                
                let legacyCustomTotal = 0;
                if ((item as any).customCosts) {
                    legacyCustomTotal = (item as any).customCosts.reduce((acc: number, c: any) => acc + (c.value || 0), 0);
                }

                // Custo de Deslocamento e Pedágios
                let freightVal = Number(getProp(pcd, 'freightCost')) || 
                                 Number(getProp(pcd, 'freightPrice')) || 
                                 Number(getProp(pcd, 'freight')) || 
                                 Number(getProp(pcd, 'logistics')?.totalFreightCost) || 
                                 Number(contractObj?.freightCost) || 
                                 Number((item.originalData as any)?.freightCost) || 0;

                if (freightVal === 0) {
                    const loc = item.subtitle || (item.originalData as any)?.location || contractObj?.customAddress || '';
                    freightVal = estimateFreightFromLocation(loc);
                }

                let tollVal = Number(getProp(pcd, 'tollCost')) || 
                              Number(contractObj?.tollCost) || 
                              Number((item.originalData as any)?.tollCost) || 0;

                const taxCost = val * (globalSettings.taxPercentage / 100);
                const commCost = val * (globalSettings.commissionPercentage / 100);

                const baseStairCost = autoCost + taxCost + commCost;
                const builtinCosts = freightVal + tollVal;
                const finalTotalCost = baseStairCost + extraCostsTotal + legacyCustomTotal + builtinCosts;
                const finalProfit = val - finalTotalCost;

                return {
                    ...item,
                    value: val,
                    cost: finalTotalCost,
                    profit: finalProfit,
                    baseStairCost: baseStairCost,
                    freightCost: freightVal,
                    tollCost: tollVal,
                    originalData: {
                        ...item.originalData,
                        parsedContractData: {
                            ...pcd,
                            freightCost: freightVal,
                            tollCost: tollVal
                        }
                    }
                };
            });
            setItems(all);
        };

        const unSubQuotes = onSnapshot(query(collection(db, 'saved_quotes')), (snapshot) => {
            loadedQuotes = [];
            snapshot.forEach(docSnap => {
                const data = docSnap.data() as SavedQuote;
                loadedQuotes.push({
                    id: docSnap.id,
                    title: data.clientName || 'Sem nome',
                    subtitle: `Orçamento Salvo`,
                    stage: 'orcamento',
                    value: (data.inputData?.totalHeight || 0) * 100, 
                    source: 'quote',
                    originalData: data,
                    createdAt: data.createdAt
                });
            });
            updateItems();
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'saved_quotes'));

        const unSubContracts = onSnapshot(query(collection(db, 'contracts')), (snapshot) => {
            loadedContracts = [];
            rawContractsData = {};
            snapshot.forEach(docSnap => {
                const data = docSnap.data() as SavedContract;
                rawContractsData[docSnap.id] = data;
                if (data.status === 'falta_assinar') {
                    loadedContracts.push({
                        id: docSnap.id,
                        title: data.clientName,
                        subtitle: `A Assinar`,
                        stage: 'contrato',
                        value: data.totalValue || 0,
                        source: 'contract',
                        originalData: data,
                        createdAt: data.createdAt
                    });
                }
            });
            setRawContractsMap(rawContractsData);
            updateItems();
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'contracts'));

        const unSubQueue = onSnapshot(query(collection(db, 'production_queue')), async (snapshot) => {
            loadedQueue = [];
            snapshot.forEach(docSnap => {
                const data = docSnap.data() as ProductionOrder;
                let stage = data.boardStage || 'corte';
                if (data.status === 'completed') stage = 'concluido';
                loadedQueue.push({
                    id: docSnap.id,
                    title: data.clientName,
                    subtitle: data.location || `Data de Entrega: ${data.deliveryDate || 'N/A'}`,
                    stage: stage,
                    value: (data.downPayment || 0) + (data.balanceDue || 0),
                    source: 'queue',
                    profit: data.profit || 0,
                    cost: data.totalCost || 0,
                    customCosts: data.customCosts || [],
                    originalData: data,
                    createdAt: data.createdAt
                });
            });
            updateItems();
        }, (err) => handleFirestoreError(err, OperationType.LIST, 'production_queue'));

        return () => {
            unSubQuotes();
            unSubContracts();
            unSubQueue();
        };
    }, [user, globalSettings]);

    // Filtering Logic
    // A data cai no período escolhido no filtro (Esta Semana / Este Mês / Personalizado)?
    const isInPeriod = (itemDate: Date): boolean => {
        if (timeFilter === 'all') return true;
        if (isNaN(itemDate.getTime())) return false;
        const today = new Date();
        if (timeFilter === 'month') {
            return itemDate.getMonth() === today.getMonth() && itemDate.getFullYear() === today.getFullYear();
        } else if (timeFilter === 'week') {
            const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay());
            const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
            return itemDate >= start && itemDate < end;
        } else if (timeFilter === 'custom') {
            let passStart = true;
            let passEnd = true;
            if (customStart) {
                const s = parseISODate(customStart) || new Date(customStart);
                s.setHours(0, 0, 0, 0);
                passStart = itemDate >= s;
            }
            if (customEnd) {
                const e = parseISODate(customEnd) || new Date(customEnd);
                e.setHours(23, 59, 59, 999);
                passEnd = itemDate <= e;
            }
            return passStart && passEnd;
        }
        return true;
    };

    const stageItems = items.filter(item => stageFilter === 'all' || item.stage === stageFilter);

    const filteredItems = stageItems.filter(item => {
        if (timeFilter === 'all') return true;

        // Fechado = dia que o cliente pagou o sinal ("Pago em"); sem essa data, usa a criação do contrato
        let itemDate = parseISODate(item.originalData?.paymentDate) || new Date(item.createdAt);
        if (isNaN(itemDate.getTime()) && typeof item.createdAt === 'string') {
            const parts = item.createdAt.split('/');
            if (parts.length === 3) {
                const day = parseInt(parts[0], 10);
                const month = parseInt(parts[1], 10) - 1;
                const year = parseInt(parts[2], 10);
                itemDate = new Date(year, month, day);
            }
        }
        return isInPeriod(itemDate);
    });

    const revenueItems = filteredItems.filter(i => i.source === 'queue' || i.source === 'contract');
    const totalRevenue = revenueItems.reduce((acc, i) => acc + (i.value || 0), 0);
    const totalProfit = revenueItems.reduce((acc, i) => acc + (i.profit || 0), 0);
    const totalCost = revenueItems.reduce((acc, i) => acc + (i.cost || 0), 0);

    // Escadas com prazo de entrega (Pago em + dias úteis) dentro do período
    const deadlineItems = stageItems.filter(i => {
        if (i.source !== 'queue') return false;
        const dl = parseISODate(getDeadline(i));
        return !!dl && isInPeriod(dl);
    });
    const deadlinePending = deadlineItems.filter(i => i.stage !== 'concluido').length;

    const handleAddCost = async (item: DashboardItem, name: string, strValue: string) => {
        if (!name || !strValue) return;
        const val = parseFloat(strValue);
        if (isNaN(val)) return;

        const newCost: CustomCost = {
            id: Date.now().toString(),
            name: name,
            value: val
        };

        const existingCosts = item.customCosts || [];
        const updatedCosts = [...existingCosts, newCost];
        
        const oldTotalCost = item.cost || 0;
        const newTotalCost = oldTotalCost + val;
        const oldProfit = item.profit || 0;
        const newProfit = oldProfit - val;

        try {
            await updateDoc(doc(db, 'production_queue', item.id), {
                customCosts: updatedCosts,
                totalCost: newTotalCost,
                profit: newProfit
            });
            if (name === newCostName) {
                setNewCostName('');
                setNewCostValue('');
            }
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, 'production_queue');
        }
    };

    const handleDeleteCost = async (item: DashboardItem, costId: string) => {
        const costToRemove = item.customCosts?.find(c => c.id === costId);
        if (!costToRemove) return;

        const updatedCosts = item.customCosts?.filter(c => c.id !== costId) || [];
        const val = costToRemove.value;
        const newTotalCost = (item.cost || 0) - val;
        const newProfit = (item.profit || 0) + val;

        try {
            await updateDoc(doc(db, 'production_queue', item.id), {
                customCosts: updatedCosts,
                totalCost: newTotalCost,
                profit: newProfit
            });
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, 'production_queue');
        }
    };

    const openPaidModal = (item: DashboardItem, currentPercent: number) => {
        if (item.source !== 'queue') return;
        setPaidModalItem(item);
        
        let initialValue = item.originalData.customPaidValue !== undefined && item.originalData.customPaidValue !== null
            ? item.originalData.customPaidValue
            : ((item.originalData.downPayment || 0) + (item.originalData.balanceStatus === 'paid' ? item.originalData.balanceDue : 0));
        
        if (item.value > 0 && (item.originalData.balanceStatus === 'paid' || initialValue > item.value)) {
            initialValue = item.value;
        }

        setPaidModalValue(initialValue > 0 ? initialValue.toString() : '');
        setPaidModalPercent(currentPercent > 0 ? Math.min(100, currentPercent).toFixed(2) : '');
        setPaidModalOpen(true);
    };

    const savePaidModal = async (valueToSave: number | null) => {
        if (!paidModalItem) return;
        try {
            await updateDoc(doc(db, 'production_queue', paidModalItem.id), {
                customPaidValue: valueToSave
            });
            setPaidModalOpen(false);
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, 'production_queue');
        }
    };

    const fixQueueLink = async (item: DashboardItem) => {
        try {
            // Evita cartão duplicado se o botão for clicado duas vezes (ou por duas pessoas)
            const existing = await getDocs(query(collection(db, 'production_queue'), where('contractId', '==', item.id)));
            if (!existing.empty) {
                alert("Esse contrato já tem cartão na fila. Atualize a página.");
                return;
            }

            let tVal = Number(item.originalData?.totalValue);
            if (isNaN(tVal)) tVal = 0;
            // Usa o sinal salvo no contrato; só divide ao meio se o contrato não tiver sinal
            const savedDown = Number(item.originalData?.downPayment);
            const downPayment = savedDown > 0 ? savedDown : tVal / 2;

            const newOrder: any = {
                contractId: item.id,
                createdAt: new Date().toISOString(),
                clientName: item.title || 'Sem Nome',
                deliveryDate: item.originalData?.deliveryDate || '',
                downPayment,
                balanceDue: Math.max(0, tVal - downPayment),
                status: 'in_queue',
                boardStage: 'contrato',
                location: item.originalData?.location || item.originalData?.customAddress || 'N/A',
                installments: [],
                paidInstallments: 0
            };
            
            Object.keys(newOrder).forEach(k => {
                if (newOrder[k] === undefined) delete newOrder[k];
            });
            
            await setDoc(doc(db, 'production_queue', Date.now().toString() + '_queue'), newOrder);
            alert("Vínculo criado com sucesso! Agora você pode editar as datas, o estágio e ver a ficha.");
        } catch (e) {
            console.error(e);
            alert("Erro ao criar vínculo com a fila.");
        }
    };

    const moveItem = async (item: DashboardItem, newStage: BoardStage) => {
        try {
            if (item.source === 'queue') {
                const updates: any = { boardStage: newStage };
                if (newStage === 'concluido') updates.status = 'completed';
                else updates.status = 'in_queue';
                await updateDoc(doc(db, 'production_queue', item.id), updates);

                // Concluído aqui = entregue no contrato (sai da Tabela de Entregas); voltando de Concluído, volta pra produção
                const contractId = item.originalData?.contractId;
                if (contractId) {
                    if (newStage === 'concluido') {
                        await updateDoc(doc(db, 'contracts', contractId), { status: 'entregue' }).catch(e => console.error('Erro ao marcar contrato como entregue:', e));
                    } else {
                        const snap = await getDoc(doc(db, 'contracts', contractId)).catch(() => null);
                        if (snap?.data()?.status === 'entregue') {
                            await updateDoc(doc(db, 'contracts', contractId), { status: 'producao' }).catch(e => console.error('Erro ao voltar contrato pra produção:', e));
                        }
                    }
                }

                const clientEmail = item.originalData?.clientEmail || item.originalData?.userData?.email;
                if (clientEmail) {
                    const firstName = item.title.split(' ')[0];
                    let message = '';
                    switch (newStage) {
                        case 'contrato':
                            message = `Olá, ${firstName}!\n\nAgradecemos pela confiança em escolher a Zilinski Escadas!\n\nConfirmamos o recebimento do contrato assinado e do pagamento inicial. Seu pedido foi oficialmente iniciado e seguirá agora para a próxima etapa do nosso processo de produção.\n\nO prazo de entrega previsto em contrato será contado a partir da confirmação do pagamento do sinal, conforme as condições acordadas.\n\nManteremos você informado(a) sobre o andamento do seu pedido.\n\nEm caso de dúvidas, estamos à disposição!\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'corte':
                            message = `Olá, ${firstName}! Tudo bem?\n\nTemos uma ótima notícia! Seu contrato foi confirmado e sua escada retrátil já entrou na etapa inicial de fabricação: o corte a laser.\n\nNessa fase, as peças de aço carbono são cortadas com precisão, seguindo as medidas e especificações definidas para o seu projeto.\n\nApós a conclusão dessa etapa, seu pedido seguirá para a soldagem, dando continuidade ao processo de fabricação.\n\nVocê receberá novas atualizações por e-mail conforme sua escada avançar pelas etapas de produção.\n\nAgradecemos pela confiança em nosso trabalho!\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'soldagem':
                            message = `Olá, ${firstName}! Tudo bem?\n\nTemos uma atualização sobre a fabricação da sua escada retrátil!\n\nO corpo da sua escada já teve a etapa de corte a laser concluída e agora seguirá para a próxima fase da produção: a soldagem.\n\nAssim que tivermos uma nova atualização, você receberá outro e-mail com o andamento da produção.\n\nAgradecemos pela confiança em nosso trabalho!\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'pronta':
                            message = `Olá, ${firstName}!\n\nTemos uma ótima notícia: sua escada está na etapa final de produção!\n\nApós a conclusão da soldagem, estamos realizando os últimos ajustes e detalhes para deixar tudo pronto para a instalação.\n\nEm breve, nossa equipe entrará em contato para combinar a melhor data para a instalação da sua escada.\n\nEnquanto isso, caso tenha ocorrido alguma alteração no local onde a escada será instalada, pedimos que nos informe com antecedência para que possamos avaliar se há necessidade de algum ajuste ou alinhamento antes da instalação.\n\nAgradecemos pela confiança em nosso trabalho! Estamos cada vez mais perto de concluir seu projeto.\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'instalacao':
                            message = `Olá, ${firstName}!\n\nSua escada está pronta e a instalação já está confirmada! Estamos ansiosos para concluir mais esse projeto com você.\n\nPara que tudo ocorra da melhor forma possível no dia agendado, pedimos sua atenção a algumas orientações importantes.\n\n📌 Orientações para o dia da instalação\n\nAlterações no local: caso tenha ocorrido alguma mudança na parede, no piso, no vão ou em qualquer estrutura relacionada à instalação desde o envio das medidas, pedimos que nos informe com antecedência.\n\nCondomínios e restrições de horário: se o local tiver regras para entrada de prestadores de serviço, horários específicos para carga e descarga ou necessidade de autorização prévia, avise nossa equipe antecipadamente.\n\nPreparação do ambiente: deixe o local da instalação livre de móveis, objetos e outros obstáculos, garantindo espaço adequado para que nossa equipe possa trabalhar com segurança e eficiência.\n\nAcesso ao local: certifique-se de que nossa equipe conseguirá acessar o imóvel e chegar até o local da instalação sem imprevistos.\n\nResponsável no local: organize-se para que haja alguém disponível para receber nossa equipe e acompanhar a instalação, quando necessário.\n\n💳 Lembrete sobre o pagamento\n\nCaso seu contrato preveja o pagamento do saldo final no dia da instalação, pedimos que se organize para realizar o pagamento conforme as condições acordadas em contrato.\n\nSe tiver dúvidas sobre valores ou formas de pagamento, nossa equipe estará à disposição para ajudar.\n\nEsses cuidados são importantes para evitar imprevistos e garantir que a instalação ocorra da melhor maneira possível.\n\nAgradecemos mais uma vez pela confiança na Zilinski Escadas! Em caso de dúvidas ou informações importantes sobre o local, entre em contato conosco antes da data agendada.\n\nNos vemos em breve!\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'pronta_transp':
                            message = `Olá, ${firstName}!\n\nTemos uma ótima notícia: sua escada está na etapa final de produção!\n\nApós a conclusão da soldagem, estamos realizando os últimos ajustes e detalhes para deixar tudo pronto para a coleta da transportadora.\n\nEm breve, nossa equipe entrará em contato para combinar os últimos detalhes e enviar os vídeos do teste.\n\nAgradecemos pela confiança em nosso trabalho! Estamos cada vez mais perto de concluir seu projeto.\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'coleta':
                            message = `Olá, ${firstName}!\n\nA coleta da sua escada pela transportadora foi concluída e ela já está a caminho de você! Agradecemos por escolher a Zilinski Escadas e confiar em nosso trabalho.\n\nPreparamos algumas orientações importantes para auxiliar na instalação e garantir maior durabilidade, segurança e conservação da sua escada.\n\n1. ORIENTAÇÕES PARA INSTALAÇÃO\n\nAntes de iniciar a instalação, não se esqueça de conferir os vídeos de teste da sua escada e os vídeos com o passo a passo de instalação que encaminhamos.\n\nRecomendamos que a instalação seja realizada por um profissional qualificado, seguindo as orientações fornecidas pela nossa equipe.\n\nCaso surja alguma dúvida durante o processo, vocês podem entrar em contato conosco.\n\n2. PINTURA FINAL — CUIDADO ESSENCIAL\n\nAtenção: a escada é entregue com pintura de fundo primer, que serve como base de preparação da superfície metálica. O primer não substitui a pintura de acabamento final.\n\nA aplicação da pintura final é fundamental para proteger a peça, especialmente em áreas externas.\n\nRecomendamos:\nÁreas externas: utilizar tinta Hammerite.\nÁreas internas: utilizar tinta sintética apropriada para superfícies metálicas.\n\n3. LUBRIFICAÇÃO DAS DOBRADIÇAS\n\nPara manter o funcionamento adequado da escada, recomendamos realizar periodicamente a lubrificação das dobradiças. Indicamos o uso de óleo lubrificante em spray.\n\n4. CUIDADOS COM OS PISANTES DE MADEIRA\n\nCaso sua escada possua pisantes de madeira, recomendamos a aplicação de verniz de proteção adequado ao tipo de madeira e às condições do ambiente.\n\nEsse cuidado ajuda a preservar o acabamento e contribui para aumentar a durabilidade da madeira. A manutenção deve ser realizada periodicamente.\n\n5. LIMPEZA E CONSERVAÇÃO\n\nMantenha a escada limpa e livre de materiais que possam prejudicar seu funcionamento ou acabamento.\n\nEvite o acúmulo de areia, poeira, resíduos de obra, tintas e outros materiais nas articulações, dobradiças e partes móveis da estrutura.\n\n🛡️ Guia Visual de Cuidados com sua Escada:\nPara consultar o infográfico ilustrado com essas orientações, acesse o guia oficial:\nhttps://raw.githubusercontent.com/gabrielhweb/calculadora-de-escadas/main/public/cuidados-com-sua-escada.png\n\nEm caso de dúvidas, nossa equipe estará à disposição para orientá-lo(a).\n\nAgradecemos novamente pela confiança na Zilinski Escadas!\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        case 'concluido':
                            message = `Olá, ${firstName}!\n\nA instalação da sua escada foi concluída! Agradecemos por escolher a Zilinski Escadas e confiar em nosso trabalho.\n\nPara garantir maior durabilidade, segurança e conservação do acabamento da sua escada, preparamos algumas orientações importantes de cuidados e manutenção.\n\n1. PINTURA FINAL — CUIDADO ESSENCIAL\n\nAtenção: a escada é entregue com pintura de fundo primer, que serve como base de preparação da superfície metálica. O primer não substitui a pintura de acabamento final.\n\nA aplicação da pintura final é fundamental para proteger a peça, especialmente em áreas externas.\n\nRecomendamos:\nÁreas externas: utilizar tinta Hammerite.\nÁreas internas: utilizar tinta sintética apropriada para superfícies metálicas.\n\n2. LUBRIFICAÇÃO DAS DOBRADIÇAS\n\nPara manter o funcionamento adequado da escada, recomendamos realizar periodicamente a lubrificação das dobradiças. Indicamos o uso de óleo lubrificante em spray.\n\n3. CUIDADOS COM OS PISANTES DE MADEIRA\n\nCaso sua escada possua pisantes de madeira, recomendamos a aplicação de verniz de proteção adequado ao tipo de madeira e às condições do ambiente.\n\nEsse cuidado ajuda a preservar o acabamento e contribui para aumentar a durabilidade da madeira. A manutenção deve ser realizada periodicamente.\n\n4. LIMPEZA E CONSERVAÇÃO\n\nMantenha a escada limpa e livre de materiais que possam prejudicar seu funcionamento ou acabamento.\n\nEvite o acúmulo de areia, poeira, resíduos de obra, tintas e outros materiais nas articulações, dobradiças e partes móveis da estrutura.\n\n🛡️ Guia Visual de Cuidados com sua Escada:\nPara consultar o infográfico ilustrado com essas orientações, acesse o guia oficial:\nhttps://raw.githubusercontent.com/gabrielhweb/calculadora-de-escadas/main/public/cuidados-com-sua-escada.png\n\nEm caso de dúvidas, nossa equipe estará à disposição para orientá-lo(a).\n\nAgradecemos novamente pela confiança na Zilinski Escadas!\n\nAtenciosamente,\nEquipe Zilinski Escadas\ncomercialzilinski@gmail.com`;
                            break;
                        default:
                            message = '';
                    }
                    
                    if (message) {
                        const stageLabel = STAGES.find(s => s.id === newStage)?.label || newStage;
                        const confirmSend = window.confirm(`Deseja enviar um e-mail de notificação para ${clientEmail} avisando sobre a nova etapa (${stageLabel})?`);
                        if (!confirmSend) {
                            return; // Se cancelar, não faz o disparo
                        }
                        
                        try {
                            const { auth } = await import('../firebase');
                            const token = await auth.currentUser?.getIdToken();
                            const res = await fetch('/api/email', {
                                method: 'POST',
                                headers: { 
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${token}`
                                },
                                body: JSON.stringify({ email: clientEmail, message })
                            });
                            if (res.ok) {
                                alert(`✅ E-mail da nova etapa foi enviado com sucesso para ${clientEmail}!`);
                            } else {
                                const errorData = await res.json().catch(() => ({}));
                                alert(`❌ Erro ao enviar o e-mail para ${clientEmail}. Verifique se a cota do EmailJS não acabou.\n\nDetalhe: ${errorData.error || res.statusText}`);
                            }
                        } catch (e) {
                            console.error('Erro ao enviar e-mail de notificação:', e);
                            alert(`❌ Falha de conexão ao tentar enviar o e-mail para ${clientEmail}.`);
                        }
                    }
                }
            } else {
                alert('Acesse Meus Contratos para gerar a ordem de produção deste contrato.');
            }
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `move_item`);
        }
    };

    const handleUpdateDeliveryDate = async (item: DashboardItem, newDate: string) => {
        try {
            if (item.source === 'queue') {
                // Atualiza na fila
                await updateDoc(doc(db, 'production_queue', item.id), { deliveryDate: newDate });
                // Tenta atualizar no contrato, se falhar (ex: contrato deletado), ignora
                if (item.originalData.contractId) {
                    try {
                        await updateDoc(doc(db, 'contracts', item.originalData.contractId), { deliveryDate: newDate });
                    } catch (e) {
                        console.warn('Contrato original no encontrado para sincronizar data.', e);
                    }
                }
            } else if (item.source === 'contract') {
                // Se for um contrato rfo (Retroativo)
                await updateDoc(doc(db, 'contracts', item.id), { deliveryDate: newDate });
            }
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, 'sync_delivery_date');
        }
    };

    // "Pago em": dia que o cliente pagou o sinal. Salva na fila e no contrato.
    // Se a Data entrega estiver vazia (ou ainda for o prazo calculado da data antiga), preenche com o novo prazo.
    const handleUpdatePaymentDate = async (item: DashboardItem, newDate: string) => {
        if (item.source !== 'queue') return;
        // Enquanto digita o ano o campo manda datas tipo 0001-12-09: só salva data completa ou vazio
        if (newDate && Number(newDate.slice(0, 4)) < 2000) return;
        const days = getDeliveryDays(item);
        const oldDeadline = getDeadline(item);
        const newDeadline = newDate ? addBusinessDays(newDate, days) : null;
        const currentDelivery = item.originalData?.deliveryDate || '';
        const updates: Record<string, any> = { paymentDate: newDate };
        if (newDeadline && (!currentDelivery || currentDelivery === oldDeadline)) {
            updates.deliveryDate = newDeadline;
        } else if (!newDate && oldDeadline && currentDelivery === oldDeadline) {
            // Limpou o Pago em: a Data entrega que veio do prazo sai junto
            updates.deliveryDate = '';
        }
        try {
            await updateDoc(doc(db, 'production_queue', item.id), updates);
            if (item.originalData.contractId) {
                try {
                    await updateDoc(doc(db, 'contracts', item.originalData.contractId), updates);
                } catch (e) {
                    console.warn('Contrato original não encontrado para sincronizar a data do pagamento.', e);
                }
            }
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, 'sync_payment_date');
        }
    };

    const handleUpdateField = async (item: DashboardItem, field: 'clientName' | 'location' | 'clientEmail', value: string) => {
        try {
            if (item.source === 'queue') {
                await updateDoc(doc(db, 'production_queue', item.id), { [field]: value });
                if (item.originalData.contractId) {
                    if (field === 'location') {
                        await updateDoc(doc(db, 'contracts', item.originalData.contractId), { customAddress: value });
                    } else if (field === 'clientName') {
                        await updateDoc(doc(db, 'contracts', item.originalData.contractId), { clientName: value });
                    } else if (field === 'clientEmail') {
                        // Guarda também no contrato, pra não sumir se o pedido da fila for recriado
                        await updateDoc(doc(db, 'contracts', item.originalData.contractId), { clientEmail: value })
                            .catch(e => console.warn('Contrato não encontrado para salvar o e-mail.', e));
                    }
                }
            } else if (item.source === 'contract') {
                if (field === 'location') {
                    await updateDoc(doc(db, 'contracts', item.id), { customAddress: value });
                } else if (field === 'clientName') {
                    await updateDoc(doc(db, 'contracts', item.id), { clientName: value });
                }
            }
            return true;
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `sync_${field}`);
            return false;
        }
    };

    const handleDeleteOrder = async (item: DashboardItem) => {
        if (!window.confirm(`Tem certeza que deseja EXCLUIR definitivamente o item "${item.title}" da fila de produção?`)) return;
        try {
            const { deleteDoc, doc, collection, query, where, getDocs, updateDoc } = await import('firebase/firestore');
            const { db } = await import('../firebase');

            const contractId = item.originalData?.contractId || (item.source === 'contract' ? item.id : null);

            // 1. Imediatamente remove do estado local para feedback instantâneo na tela
            setItems(prev => prev.filter(i => {
                if (i.id === item.id) return false;
                if (contractId && (i.id === contractId || i.originalData?.contractId === contractId)) return false;
                return true;
            }));

            // 2. Se for da fila (production_queue), deleta o documento
            if (item.source === 'queue') {
                await deleteDoc(doc(db, 'production_queue', item.id));
            }

            // 3. Se tiver contractId vinculado, atualiza status para cancelado e limpa duplicatas
            if (contractId) {
                try {
                    await updateDoc(doc(db, 'contracts', contractId), { status: 'cancelado' });
                } catch (e) {
                    try {
                        await deleteDoc(doc(db, 'contracts', contractId));
                    } catch (err2) {}
                }

                try {
                    const q = query(collection(db, 'production_queue'), where('contractId', '==', contractId));
                    const snap = await getDocs(q);
                    snap.forEach(async (dSnap) => {
                        await deleteDoc(doc(db, 'production_queue', dSnap.id));
                    });
                } catch (e) {}
            }

            // 4. Se for contrato direto (retroativo)
            if (item.source === 'contract') {
                try {
                    await updateDoc(doc(db, 'contracts', item.id), { status: 'cancelado' });
                } catch (e) {
                    await deleteDoc(doc(db, 'contracts', item.id));
                }
                try {
                    const q = query(collection(db, 'production_queue'), where('contractId', '==', item.id));
                    const snap = await getDocs(q);
                    snap.forEach(async (dSnap) => {
                        await deleteDoc(doc(db, 'production_queue', dSnap.id));
                    });
                } catch (e) {}
            }

            // 5. Se for orçamento (saved_quotes)
            if (item.source === 'quote') {
                await deleteDoc(doc(db, 'saved_quotes', item.id));
            }
        } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, 'delete_order');
        }
    };

    if (!user) {
        return (
            <div className="max-w-7xl mx-auto p-4 sm:p-6 flex flex-col items-center justify-center h-[50vh]">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4">Acesso Restrito</h2>
            </div>
        );
    }

    // Group items by stage
    const groupedItems: Record<string, DashboardItem[]> = {};
    STAGES.forEach(s => groupedItems[s.id] = []);
    filteredItems.forEach(item => {
        if (groupedItems[item.stage]) groupedItems[item.stage].push(item);
    });

    return (
        <div className="max-w-[1400px] mx-auto p-4 sm:p-6 pb-20">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                <PageTitle info="Acompanha em que etapa cada contrato está, da produção até a entrega. Use o filtro pra ver só uma etapa.">
                  Controle de Contratos
                </PageTitle>
                
                <div className="flex gap-2 flex-wrap">
                    <select 
                        value={stageFilter}
                        onChange={(e) => setStageFilter(e.target.value as any)}
                        className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 text-sm font-bold text-gray-700 dark:text-gray-200 outline-none focus:ring-2 focus:ring-highlight"
                    >
                        <option value="all">Todas as Etapas</option>
                        {STAGES.map(s => <option key={s.id} value={s.id} className={`${s.color.split(' ')[0]} ${s.color.split(' ')[1]}`}>{s.label}</option>)}
                    </select>
                    <select 
                        value={timeFilter}
                        onChange={(e) => setTimeFilter(e.target.value as any)}
                        className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 text-sm font-bold text-gray-700 dark:text-gray-200 outline-none focus:ring-2 focus:ring-highlight"
                    >
                        <option value="week">Esta Semana</option>
                        <option value="month">Este Mês</option>
                        <option value="all">Período Geral</option>
                        <option value="custom">Personalizado (Datas)</option>
                    </select>
                </div>
            </div>

            {timeFilter === 'custom' && (
                <div className="flex gap-4 mb-6 items-end bg-white dark:bg-gray-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700">
                    <div className="flex-1 max-w-[200px]">
                        <label className="block text-xs font-bold text-gray-500 mb-1">Data Início</label>
                        <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm font-bold text-gray-700 dark:text-gray-200 outline-none focus:ring-2 focus:ring-highlight" />
                    </div>
                    <div className="flex-1 max-w-[200px]">
                        <label className="block text-xs font-bold text-gray-500 mb-1">Data Fim</label>
                        <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="w-full bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-sm font-bold text-gray-700 dark:text-gray-200 outline-none focus:ring-2 focus:ring-highlight" />
                    </div>
                </div>
            )}

            {/* Top Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                <div className="of-plate bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col">
                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Pedidos Fechados</span>
                    <span className="text-3xl font-black text-gray-900 dark:text-white">{revenueItems.length}</span>
                </div>
                <div className="of-plate bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col">
                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Faturamento Bruto</span>
                    <span className="text-3xl font-black text-blue-600 dark:text-blue-400">{formatCurrencyBRL(totalRevenue)}</span>
                </div>
                <div className="of-plate bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col">
                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Custos Produção</span>
                    <span className="text-3xl font-black text-red-500 dark:text-red-400">{formatCurrencyBRL(totalCost)}</span>
                </div>
                <div className="of-plate bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col">
                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Lucro Líquido</span>
                    <span className="text-3xl font-black text-green-500 dark:text-green-400">{formatCurrencyBRL(totalProfit)}</span>
                </div>
                <div className="of-plate bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 flex flex-col" title="Escadas cujo prazo (Pago em + dias úteis) cai no período escolhido">
                    <span className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">Prazos de Entrega</span>
                    <span className="text-3xl font-black text-amber-600 dark:text-amber-400">{deadlineItems.length}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">{deadlinePending} ainda não concluída{deadlinePending === 1 ? '' : 's'}</span>
                </div>
            </div>

            {/* Board Layout */}
            <div className="flex flex-col gap-8">
                {STAGES.map(stageGroup => {
                    const groupItems = groupedItems[stageGroup.id];
                    if (groupItems.length === 0 && stageFilter !== 'all') return null;

                    return (
                        <div key={stageGroup.id} className="flex flex-col">
                            {/* Group Header */}
                            <div className="flex items-center gap-2 mb-2 px-2">
                                <div className={`w-3 h-3 rounded-full border-2 border-white dark:border-gray-900 ${stageGroup.color.split(' ')[0]}`}></div>
                                <h3 className={`text-lg font-bold ${stageGroup.headerColor.split(' ')[1]}`}>
                                    {stageGroup.label} <span className="text-gray-400 dark:text-gray-500 text-sm font-normal ml-2">{groupItems.length} Tarefa{groupItems.length !== 1 && 's'}</span>
                                </h3>
                            </div>

                            {/* Table */}
                            <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border-l-4 ${stageGroup.headerColor.split(' ')[0]} border-y border-r border-y-gray-200 border-r-gray-200 dark:border-y-gray-700 dark:border-r-gray-700 overflow-x-auto`}>
                                <table className="w-full text-sm text-left">
                                    <thead className="text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                                        <tr>
                                            <th className="px-4 py-3 font-normal w-10"></th>
                                            <th className="px-4 py-3 font-normal min-w-[200px]">Tarefa</th>
                                            <th className="px-4 py-3 font-normal w-40 text-center">Status</th>
                                            <th className="px-4 py-3 font-normal">Local</th>
                                            <th className="px-4 py-3 font-normal w-32" title="Dia que o cliente pagou o sinal. O prazo é contado a partir daqui.">Pago em</th>
                                            <th className="px-4 py-3 font-normal w-36" title="Pago em + prazo do contrato em dias úteis (sem sábado, domingo e feriados nacionais)">Prazo (dias úteis)</th>
                                            <th className="px-4 py-3 font-normal w-32">Data entrega</th>
                                            <th className="px-4 py-3 font-normal text-right">Valor venda</th>
                                            <th className="px-4 py-3 font-normal w-32 text-center">PAGO</th>
                                            <th className="px-4 py-3 font-normal text-center">Lucro</th>
                                            <th className="px-2 py-3 font-normal w-10 text-center">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-700/50">
                                        {groupItems.length === 0 ? (
                                            <tr>
                                                <td colSpan={11} className="px-4 py-8 text-center text-gray-400">
                                                    Nenhuma tarefa nesta etapa.
                                                </td>
                                            </tr>
                                        ) : (
                                            groupItems.map(item => {
                                                const isExpanded = expandedItemId === item.id;
                                                
                                                // Compute PAGO percentage
                                                let percentPaid = 0;
                                                if (item.source === 'quote') percentPaid = 0;
                                                else if (item.source === 'queue' && item.originalData) {
                                                    const paid = item.originalData.customPaidValue !== undefined && item.originalData.customPaidValue !== null
                                                        ? item.originalData.customPaidValue
                                                        : ((item.originalData.downPayment || 0) + 
                                                          (item.originalData.balanceStatus === 'paid' ? item.originalData.balanceDue : 0));
                                                    if (item.originalData.balanceStatus === 'paid' || (item.value > 0 && paid >= item.value)) {
                                                        percentPaid = 100;
                                                    } else {
                                                        percentPaid = item.value > 0 ? Math.min(100, Math.max(0, (paid / item.value) * 100)) : 0;
                                                    }
                                                }
                                                let pMethod = "N/A";
                                                if (item.originalData?.paymentMethod) pMethod = item.originalData.paymentMethod;
                                                const paymentMethodText = pMethod === "pix" ? " (PIX)" : pMethod === "card" ? " (Cartão)" : pMethod === "hybrid" ? " (Híbrido)" : "";

                                                return (
                                                    <React.Fragment key={item.id}>
                                                        {/* Row */}
                                                        <tr className="hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors group">
                                                            <td className="px-4 py-3">
                                                                <div className="w-4 h-4 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800"></div>
                                                            </td>
                                                            <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                                                                <div 
                                                                    contentEditable={item.source === 'queue' || item.source === 'contract'}
                                                                    suppressContentEditableWarning
                                                                    onBlur={(e) => {
                                                                        if (e.target.innerText !== item.title) {
                                                                            handleUpdateField(item, 'clientName', e.target.innerText);
                                                                        }
                                                                    }}
                                                                    className={`px-2 py-1 ${item.source === 'quote' ? '' : 'editable-cell'}`}
                                                                >
                                                                    {item.title}
                                                                </div>
                                                                {item.source === 'queue' && (
                                                                    <div className="text-[11px] font-bold mt-0.5 px-2 text-blue-500 dark:text-blue-400">
                                                                        {percentPaid >= 100 ? "100% PAGO" + paymentMethodText : percentPaid > 0 ? `${percentPaid.toFixed(0)}% PAGO` + paymentMethodText : (paymentMethodText ? `0% PAGO` + paymentMethodText : 'AGUARDANDO PGTO')}
                                                                    </div>
                                                                )}
                                                                {item.source === 'queue' && (
                                                                    <div className="mt-2 text-[10px]">
                                                                        <ClientEmailInput
                                                                            value={item.originalData?.clientEmail || item.originalData?.userData?.email || ''}
                                                                            onSave={(v) => handleUpdateField(item, 'clientEmail', v)}
                                                                        />
                                                                    </div>
                                                                )}
                                                                {item.source === 'contract' && (
                                                                    <button 
                                                                        onClick={() => fixQueueLink(item)}
                                                                        className="ml-2 mt-1 text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded border border-red-200 hover:bg-red-200"
                                                                        title="Falta vínculo com a fila. Clique para corrigir."
                                                                    >
                                                                        Corrigir Vínculo
                                                                    </button>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                {item.source === 'queue' ? (
                                                                    <select 
                                                                        value={item.stage}
                                                                        onChange={(e) => moveItem(item, e.target.value as BoardStage)}
                                                                        className={`w-full py-1.5 px-2 rounded text-center text-xs font-bold shadow-sm outline-none cursor-pointer appearance-none ${stageGroup.color}`}
                                                                    >
                                                                        {STAGES.map(s => <option key={s.id} value={s.id} className="bg-white text-gray-900">{s.label}</option>)}
                                                                    </select>
                                                                ) : (
                                                                    <div className={`w-full py-1.5 px-2 rounded text-center text-xs font-bold shadow-sm ${stageGroup.color}`}>
                                                                        {stageGroup.label}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-gray-500 dark:text-gray-400 text-xs">
                                                                <div 
                                                                    contentEditable={item.source === 'queue' || item.source === 'contract'}
                                                                    suppressContentEditableWarning
                                                                    onBlur={(e) => {
                                                                        const currentLoc = item.originalData.location || 'N/A';
                                                                        if (e.target.innerText !== currentLoc && e.target.innerText !== 'N/A') {
                                                                            handleUpdateField(item, 'location', e.target.innerText);
                                                                        }
                                                                    }}
                                                                    className={`px-2 py-1 ${item.source === 'quote' ? '' : 'editable-cell'}`}
                                                                >
                                                                    {item.originalData.location || 'N/A'}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                {item.source === 'queue' ? (
                                                                    <div className="flex items-center gap-1">
                                                                        <PaymentDateInput
                                                                            value={item.originalData.paymentDate || ''}
                                                                            onSave={(d) => handleUpdatePaymentDate(item, d)}
                                                                        />
                                                                        {item.originalData.paymentDate && (
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => handleUpdatePaymentDate(item, '')}
                                                                                title="Limpar Pago em"
                                                                                className="text-gray-400 hover:text-red-500 text-sm leading-none px-1"
                                                                            >
                                                                                ×
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                ) : (
                                                                    <span className="text-gray-400">-</span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-xs">
                                                                {(() => {
                                                                    if (item.source !== 'queue') return <span className="text-gray-400">-</span>;
                                                                    const deadline = getDeadline(item);
                                                                    const days = getDeliveryDays(item);
                                                                    if (!deadline) return <span className="text-gray-400" title="Preencha o Pago em">{days} dias úteis</span>;
                                                                    const left = item.stage === 'concluido' ? null : businessDaysUntil(deadline);
                                                                    const color = left === null ? 'text-green-600 dark:text-green-400'
                                                                        : left < 0 ? 'text-red-600 dark:text-red-400'
                                                                        : left <= 5 ? 'text-amber-600 dark:text-amber-400'
                                                                        : 'text-gray-600 dark:text-gray-300';
                                                                    const label = left === null ? 'Concluído'
                                                                        : left < 0 ? `Atrasado ${-left} dia${left === -1 ? '' : 's'} út.`
                                                                        : left === 0 ? 'Vence hoje'
                                                                        : `Faltam ${left} dia${left === 1 ? '' : 's'} út.`;
                                                                    return (
                                                                        <div title={`${days} dias úteis a partir de ${formatBR(item.originalData.paymentDate)}`}>
                                                                            <div className="font-bold text-gray-800 dark:text-gray-100">{formatBR(deadline)}</div>
                                                                            <div className={`text-[11px] font-bold ${color}`}>{label}</div>
                                                                        </div>
                                                                    );
                                                                })()}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                {item.source === 'queue' ? (
                                                                    <input
                                                                        type="date"
                                                                        value={item.originalData.deliveryDate || ''}
                                                                        onChange={(e) => handleUpdateDeliveryDate(item, e.target.value)}
                                                                        className="w-full text-xs bg-transparent border-none p-0 focus:ring-0 text-gray-700 dark:text-gray-300 cursor-pointer"
                                                                    />
                                                                ) : (
                                                                    <span className="text-gray-400">-</span>
                                                                )}
                                                            </td>
                                                            <td className="px-4 py-3 text-right font-medium text-gray-700 dark:text-gray-300">
                                                                {formatCurrencyBRL(item.value)}
                                                            </td>
                                                            <td className="px-4 py-3">
                                                                <div 
                                                                    onClick={(e) => { e.stopPropagation(); openPaidModal(item, percentPaid); }}
                                                                    className={`w-full h-6 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden relative flex items-center justify-center ${item.source === 'queue' ? 'cursor-pointer hover:ring-2 hover:ring-amber-400' : ''}`}
                                                                    title={item.source === 'queue' ? 'Clique para editar o valor pago manualmente' : ''}
                                                                >
                                                                    <div className={`absolute top-0 left-0 h-full transition-all ${percentPaid >= 100 ? 'bg-green-500' : 'bg-amber-500'}`} style={{ width: `${Math.min(100, Math.max(0, percentPaid))}%`}}></div>
                                                                    <span className="relative z-10 text-[10px] font-bold text-white drop-shadow-md">
                                                                        {percentPaid >= 100 ? "100% PAGO" + paymentMethodText : percentPaid > 0 ? `${percentPaid.toFixed(0)}% PAGO` + paymentMethodText : (paymentMethodText ? `0% PAGO` + paymentMethodText : '')}
                                                                    </span>
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-3 text-center">
                                                                <button 
                                                                    onClick={() => {
                                                                        if (item.source === 'queue' || item.source === 'contract') {
                                                                            setExpandedItemId(isExpanded ? null : item.id);
                                                                        }
                                                                    }}
                                                                    className={`flex items-center justify-center w-full gap-1 p-1 rounded transition-colors ${(item.source === 'queue' || item.source === 'contract') ? (isExpanded ? 'bg-gray-200 dark:bg-gray-700' : 'hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer') : 'cursor-default'}`}
                                                                >
                                                                      <span className="font-bold text-green-600 dark:text-green-400 text-xs flex gap-1 items-center justify-center whitespace-nowrap">
                                                                          {formatCurrencyBRL(item.profit || 0)}
                                                                          {item.value ? <span className="text-sm font-black text-green-700/90 dark:text-green-300/90 ml-1">({(((item.profit || 0) / item.value) * 100).toFixed(1)}%)</span> : null}
                                                                      </span>
                                                                    {(item.source === 'queue' || item.source === 'contract') && (
                                                                        <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 text-gray-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                                                                            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                                                        </svg>
                                                                    )}
                                                                </button>
                                                            </td>
                                                            <td className="px-2 py-3 text-center">
                                                                <button 
                                                                    onClick={() => handleDeleteOrder(item)}
                                                                    className="text-gray-400 hover:text-red-500 transition-colors p-1 rounded hover:bg-red-50 dark:hover:bg-red-900/30"
                                                                    title="Excluir Definitivamente"
                                                                >
                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                    </svg>
                                                                </button>
                                                            </td>
                                                        </tr>

                                                        {/* Expanded Area for Costs */}
                                                        {isExpanded && (item.source === 'queue' || item.source === 'contract') && (
                                                            <tr>
                                                                <td colSpan={11} className="p-0 border-b border-gray-200 dark:border-gray-700">
                                                                    <div className="bg-blue-50/50 dark:bg-blue-900/10 p-6 shadow-inner border-y border-blue-100 dark:border-blue-800/50 flex flex-col gap-6">
                                                                        
                                                                        {/* Top: Resumo do Projeto */}
                                                                        {item.originalData?.parsedContractData?.landings && (
                                                                            <div className="of-plate bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-blue-100 dark:border-blue-800/50">
                                                                                <h4 className="font-bold text-gray-900 dark:text-white mb-3 text-sm flex items-center gap-2">
                                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                                                                                        <path fillRule="evenodd" d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm11 1H6v8l4-2 4 2V6z" clipRule="evenodd" />
                                                                                    </svg>
                                                                                    Resumo de Produção (Tubos)
                                                                                </h4>
                                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                                                                    {item.originalData.parsedContractData.landings.map((l: any, i: number) => {
                                                                                        if (!l.hasGuardrail && !l.hasGate) return null;
                                                                                        
                                                                                        const calcSeg = (len: number, override?: number) => {
                                                                                            if (!len) return null;
                                                                                            let innerL = len - 4;
                                                                                            if (innerL < 0) innerL = 0;
                                                                                            const baseGaps = Math.max(1, Math.round(innerL / 15));
                                                                                            let totalBars = override !== undefined ? override : (baseGaps + 1);
                                                                                            totalBars = Math.max(2, totalBars);
                                                                                            let exactGap = (innerL - ((totalBars - 2) * 3)) / (totalBars - 1);
                                                                                            return { totalBars, exactGap };
                                                                                        };

                                                                                                                                                                                let gMed: React.ReactNode = null;
                                                                                        if (l.hasGuardrail) {
                                                                                            const numSides = l.guardrailFormat === 'U' ? 3 : l.guardrailFormat === 'L' ? 2 : 1;
                                                                                            let totalOverallBars = 0;
                                                                                            
                                                                                            const sideNames = l.guardrailSide ? l.guardrailSide.split(/ e |, /) : [];
                                                                                            const sName1 = sideNames[0] ? ` (${sideNames[0]})` : '';
                                                                                            const sName2 = sideNames[1] ? ` (${sideNames[1]})` : '';
                                                                                            const sName3 = sideNames[2] ? ` (${sideNames[2]})` : '';
                                                                                            const totalLinear = (l.guardrailLength || 0) + (numSides >= 2 ? (l.guardrailLength2 || 0) : 0) + (numSides >= 3 ? (l.guardrailLength3 || 0) : 0);
                                                                                            
                                                                                            const h = l.guardrailHeight || 90;
                                                                                            let totalPrice = 0;
                                                                                            let trueLinear1 = 0, trueLinear2 = 0, trueLinear3 = 0;

                                                                                            const segmentsData: any[] = [];

                                                                                            const seg1 = calcSeg(l.guardrailLength || 0, l.guardrailBarsOverride);
                                                                                            if (seg1) { 
                                                                                                totalOverallBars += seg1.totalBars; 
                                                                                                const gap1 = l.guardrailGapOverride !== undefined ? l.guardrailGapOverride : parseFloat(seg1.exactGap.toFixed(1));
                                                                                                trueLinear1 = Math.round((seg1.totalBars * h) + (2 * (l.guardrailLength || 0)));
                                                                                                const price1 = Math.round((trueLinear1 / 100) * 10);
                                                                                                totalPrice += price1;
                                                                                                segmentsData.push({ name: `Lado 1${sName1}`, length: l.guardrailLength || 0, linear: trueLinear1, height: h, bars: seg1.totalBars, gap: gap1, price: price1 });
                                                                                            }
                                                                                            if (numSides >= 2) { 
                                                                                                const seg2 = calcSeg(l.guardrailLength2 || 0, l.guardrailBarsOverride2); 
                                                                                                if (seg2) { 
                                                                                                    totalOverallBars += seg2.totalBars - 1; 
                                                                                                    const gap2 = l.guardrailGapOverride2 !== undefined ? l.guardrailGapOverride2 : parseFloat(seg2.exactGap.toFixed(1));
                                                                                                    trueLinear2 = Math.round((seg2.totalBars * h) + (2 * (l.guardrailLength2 || 0)));
                                                                                                    const price2 = Math.round((trueLinear2 / 100) * 10);
                                                                                                    totalPrice += price2;
                                                                                                    segmentsData.push({ name: `Lado 2${sName2}`, length: l.guardrailLength2 || 0, linear: trueLinear2, height: h, bars: seg2.totalBars, gap: gap2, price: price2 });
                                                                                                } 
                                                                                            }
                                                                                            if (numSides >= 3) { 
                                                                                                const seg3 = calcSeg(l.guardrailLength3 || 0, l.guardrailBarsOverride3); 
                                                                                                if (seg3) { 
                                                                                                    totalOverallBars += seg3.totalBars - 1; 
                                                                                                    const gap3 = l.guardrailGapOverride3 !== undefined ? l.guardrailGapOverride3 : parseFloat(seg3.exactGap.toFixed(1));
                                                                                                    trueLinear3 = Math.round((seg3.totalBars * h) + (2 * (l.guardrailLength3 || 0)));
                                                                                                    const price3 = Math.round((trueLinear3 / 100) * 10);
                                                                                                    totalPrice += price3;
                                                                                                    segmentsData.push({ name: `Lado 3${sName3}`, length: l.guardrailLength3 || 0, linear: trueLinear3, height: h, bars: seg3.totalBars, gap: gap3, price: price3 });
                                                                                                } 
                                                                                            }
                                                                                            const totalGuardrailLinear = trueLinear1 + trueLinear2 + trueLinear3;
                                                                                            let gateTrueLinear = 0;
                                                                                            let gateBars = 0;
                                                                                            let gatePriceTotal = 0;

                                                                                            if (l.hasGate && l.gateLength > 0 && l.gateHeight > 0) {
                                                                                                const gateLen = l.gateLength || 0;
                                                                                                const gateH = l.gateHeight || 90;
                                                                                                let innerL = gateLen - 6;
                                                                                                if (innerL < 0) innerL = 0;
                                                                                                const baseGaps = Math.max(1, Math.round(innerL / 15));
                                                                                                gateBars = l.gateBarsOverride !== undefined ? l.gateBarsOverride : (baseGaps + 1);
                                                                                                gateBars = Math.max(2, gateBars);
                                                                                                gateTrueLinear = Math.round((gateBars * gateH) + (2 * gateLen));
                                                                                                gatePriceTotal = Math.round((gateTrueLinear / 100) * 10);
                                                                                            }

                                                                                            const totalWithGate = totalGuardrailLinear + gateTrueLinear;
                                                                                            const finalTubes = totalOverallBars + gateBars;
                                                                                            const finalPrice = totalPrice + gatePriceTotal;

                                                                                            gMed = (
                                                                                                <div className="mt-3 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                                                                                    <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-100 dark:border-gray-700">
                                                                                                        <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                                                                                                        <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wide">
                                                                                                            Guarda-Corpo (Formato {l.guardrailFormat || 'Normal'})
                                                                                                        </h4>
                                                                                                    </div>
                                                                                                    
                                                                                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
                                                                                                        <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded text-[11px]">
                                                                                                            <span className="block text-gray-500 dark:text-gray-400 font-semibold mb-0.5">Base Total</span>
                                                                                                            <span className="font-bold text-blue-700 dark:text-blue-300">{totalLinear} cm</span>
                                                                                                        </div>
                                                                                                        <div className="bg-amber-50 dark:bg-amber-900/20 p-2 rounded text-[11px]">
                                                                                                            <span className="block text-gray-500 dark:text-gray-400 font-semibold mb-0.5">Linear Total</span>
                                                                                                            <span className="font-bold text-amber-700 dark:text-amber-300">{totalGuardrailLinear} cm</span>
                                                                                                        </div>
                                                                                                        <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded text-[11px]">
                                                                                                            <span className="block text-gray-500 dark:text-gray-400 font-semibold mb-0.5">Tubos (Estrutura)</span>
                                                                                                            <span className="font-bold text-blue-700 dark:text-blue-300">{finalTubes} un</span>
                                                                                                        </div>
                                                                                                        <div className="bg-emerald-50 dark:bg-emerald-900/20 p-2 rounded text-[11px]">
                                                                                                            <span className="block text-gray-500 dark:text-gray-400 font-semibold mb-0.5">Custo Estimado</span>
                                                                                                            <span className="font-bold text-emerald-700 dark:text-emerald-300">R$ {finalPrice}</span>
                                                                                                        </div>
                                                                                                    </div>

                                                                                                    {segmentsData.length > 0 && (
                                                                                                        <div className="space-y-1.5">
                                                                                                            {segmentsData.map((s, idx) => (
                                                                                                                <div key={idx} className="flex flex-wrap items-center justify-between gap-3 bg-gray-50 dark:bg-gray-700/40 p-2 rounded-md border border-gray-100 dark:border-gray-600 text-xs">
                                                                                                                    <div className="flex items-center gap-2">
                                                                                                                        <span className="font-bold text-gray-700 dark:text-gray-300 min-w-[70px] uppercase text-[10px] bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded">{s.name}</span>
                                                                                                                        <span className="text-gray-500 dark:text-gray-400">Medida: <strong className="text-gray-800 dark:text-gray-200">{s.length} cm</strong></span>
                                                                                                                    </div>
                                                                                                                    <div className="flex items-center gap-4">
                                                                                                                        <span className="text-gray-500 dark:text-gray-400">Linear: <strong className="text-gray-800 dark:text-gray-200">{s.linear} cm</strong></span>
                                                                                                                        <span className="text-gray-500 dark:text-gray-400">Tubos: <strong className="text-gray-800 dark:text-gray-200">{s.bars} un</strong> (vãos: {s.gap}cm)</span>
                                                                                                                        <span className="font-bold text-emerald-600 dark:text-emerald-400">R$ {s.price}</span>
                                                                                                                    </div>
                                                                                                                </div>
                                                                                                            ))}
                                                                                                        </div>
                                                                                                    )}
                                                                                                </div>
                                                                                            );
                                                                                        }
                                                                                        let gateTubes = 0;
                                                                                        let gateGaps = 0;
                                                                                        let gateInnerL = (l.gateLength || 100) - 6;
                                                                                        let gateTrueLinearFinal = 0;
                                                                                        if (gateInnerL < 0) gateInnerL = 0;
                                                                                        if (l.hasGate && l.gateLength > 0 && l.gateHeight > 0) {
                                                                                            const baseGapsGate = Math.max(1, Math.round(gateInnerL / 15));
                                                                                            let gb = l.gateBarsOverride !== undefined ? l.gateBarsOverride : (baseGapsGate + 1);
                                                                                            gb = Math.max(2, gb);
                                                                                            gateTubes = gb;
                                                                                            gateGaps = gateTubes - 1;
                                                                                            gateTrueLinearFinal = Math.round((gateTubes * l.gateHeight) + (2 * l.gateLength));
                                                                                        }

                                                                                        return (
                                                                                            <div key={i} className="bg-gray-50 dark:bg-gray-700/50 p-3 rounded border border-gray-200 dark:border-gray-600">
                                                                                                {l.isAccessoriesOnly ? (
                                                                                                    <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-1">Acessório Avulso</p>
                                                                                                ) : (
                                                                                                    <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm mb-1">Patamar {i+1} ({l.shape})</p>
                                                                                                )}
                                                                                                {l.hasGuardrail && (
                                                                                                    <p className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                                                                                                        {gMed}
                                                                                                        {l.guardrailSide && (!l.guardrailFormat || l.guardrailFormat === 'normal' || l.guardrailFormat === 'frente' || l.guardrailFormat === 'atras') && <><br/>Lado: <span className="font-medium">{l.guardrailSide}</span></>}
                                                                                                    </p>
                                                                                                )}
                                                                                                {gateTubes > 0 && (() => {
                                                                                                    const gateLen = l.gateLength || 100;
                                                                                                    const gateH = l.gateHeight || 90;
                                                                                                    const gPrice = Math.round((gateTrueLinearFinal / 100) * 10);
                                                                                                    return (
                                                                                                        <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                                                                                                            <span className="font-medium">Portãozinho:</span> Comp. {gateLen}cm | Comp. Linear {gateTrueLinearFinal}cm | Altura {gateH}cm - {gateTubes} tubos (vãos {((gateInnerL - ((gateTubes - 2) * 3)) / gateGaps).toFixed(1)}cm) - R$ {gPrice}
                                                                                                            {l.gateSide && <><br/>Lado: <span className="font-medium">{l.gateSide}</span></>}
                                                                                                        </p>
                                                                                                    );
                                                                                                })()}
                                                                                            </div>
                                                                                        );
                                                                                    })}
                                                                                </div>
                                                                            </div>
                                                                        )}

                                                                        <div className="flex flex-col lg:flex-row gap-8">
                                                                            
                                                                            {/* Left: Costs List */}
                                                                            <div className="flex-1">
                                                                                <h4 className="font-bold text-gray-900 dark:text-white mb-4 text-sm flex items-center gap-2">
                                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                                                                                      <path d="M4 4a2 2 0 00-2 2v1h16V6a2 2 0 00-2-2H4z" />
                                                                                      <path fillRule="evenodd" d="M18 9H2v5a2 2 0 002 2h12a2 2 0 002-2V9zM4 13a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zm5-1a1 1 0 100 2h1a1 1 0 100-2H9z" clipRule="evenodd" />
                                                                                    </svg>
                                                                                    Despesas e Custos Registrados
                                                                                </h4>
                                                                                <div className="of-plate bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                                                                                    <table className="w-full text-sm text-left">
                                                                                        <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                                                                                            <tr className="bg-gray-50 dark:bg-gray-800/50">
                                                                                                <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
                                                                                                    Custos Base Calculadora (Aço, Tubos, Impostos)
                                                                                                    {item.originalData?.jeffersonQuote?.total > 0 && (
                                                                                                        <div className="text-xs text-green-700 dark:text-green-400 font-bold">
                                                                                                            Corte a laser pelo orçamento do Jefferson: {formatCurrencyBRL(item.originalData.jeffersonQuote.total)}
                                                                                                            {item.originalData.jeffersonQuote.imageUrl && <a href={item.originalData.jeffersonQuote.imageUrl} target="_blank" rel="noreferrer" className="ml-2 underline text-blue-600 font-normal">ver orçamento</a>}
                                                                                                        </div>
                                                                                                    )}
                                                                                                </td>
                                                                                                <td className="px-4 py-2 text-right font-medium text-gray-800 dark:text-gray-200 whitespace-nowrap">
                                                                                                    {(() => {
                                                                                                        const val = item.baseStairCost !== undefined ? item.baseStairCost : (() => {
                                                                                                            const pcd = item.originalData?.parsedContractData || item.originalData?.contractData;
                                                                                                            let builtin = (item.freightCost || 0) + (item.tollCost || 0);
                                                                                                            if (!builtin && pcd) {
                                                                                                                builtin += Number(pcd.freightCost) || 0;
                                                                                                                builtin += Number(pcd.tollCost) || 0;
                                                                                                            }
                                                                                                            const customT = item.customCosts?.reduce((a,c)=>a+c.value,0) || 0;
                                                                                                            return Math.max(0, (item.cost || 0) - customT - builtin);
                                                                                                        })();
                                                                                                        return (
                                                                                                            <>
                                                                                                              {formatCurrencyBRL(val)}
                                                                                                              {item.value ? <span className="text-sm text-gray-500 ml-2 font-bold">({((val / item.value) * 100).toFixed(1)}%)</span> : null}
                                                                                                            </>
                                                                                                        );
                                                                                                    })()}
                                                                                                </td>
                                                                                                <td className="w-10"></td>
                                                                                            </tr>
                                                                                            
                                                                                            {(() => {
                                                                                                const fCost = (item.freightCost !== undefined && item.freightCost > 0) 
                                                                                                    ? item.freightCost 
                                                                                                    : (Number(item.originalData?.parsedContractData?.freightCost) || Number(item.originalData?.contractData?.freightCost) || 0);
                                                                                                const tCost = (item.tollCost !== undefined && item.tollCost > 0)
                                                                                                    ? item.tollCost
                                                                                                    : (Number(item.originalData?.parsedContractData?.tollCost) || Number(item.originalData?.contractData?.tollCost) || 0);

                                                                                                return (
                                                                                                    <>
                                                                                                        {fCost > 0 && (
                                                                                                            <tr className="hover:bg-gray-50 dark:hover:bg-gray-750">
                                                                                                                <td className="px-4 py-2 text-gray-600 dark:text-gray-400 border-l-4 border-blue-500 pl-3">Custo de Deslocamento (Distância IA)</td>
                                                                                                                <td className="px-4 py-2 text-right text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">
                                                                                                                    {formatCurrencyBRL(fCost)}
                                                                                                                    {item.value ? <span className="text-sm text-blue-400 ml-2 font-bold">({((fCost / item.value) * 100).toFixed(1)}%)</span> : null}
                                                                                                                </td>
                                                                                                                <td></td>
                                                                                                            </tr>
                                                                                                        )}
                                                                                                        {tCost > 0 && (
                                                                                                            <tr className="hover:bg-gray-50 dark:hover:bg-gray-750">
                                                                                                                <td className="px-4 py-2 text-gray-600 dark:text-gray-400 border-l-4 border-blue-500 pl-3">Custo de Pedágios (IA)</td>
                                                                                                                <td className="px-4 py-2 text-right text-blue-600 dark:text-blue-400 font-medium whitespace-nowrap">
                                                                                                                    {formatCurrencyBRL(tCost)}
                                                                                                                    {item.value ? <span className="text-sm text-blue-400 ml-2 font-bold">({((tCost / item.value) * 100).toFixed(1)}%)</span> : null}
                                                                                                                </td>
                                                                                                                <td></td>
                                                                                                            </tr>
                                                                                                        )}
                                                                                                    </>
                                                                                                );
                                                                                            })()}

                                                                                            {item.customCosts?.map(cost => (
                                                                                                <tr key={cost.id} className="hover:bg-gray-50 dark:hover:bg-gray-750">
                                                                                                    <td className="px-4 py-2 font-medium text-gray-800 dark:text-gray-200">
                                                                                                        <div className="flex items-center gap-2">
                                                                                                            {cost.name}
                                                                                                            {cost.receiptUrl ? (
                                                                                                                <a href={cost.receiptUrl} target="_blank" rel="noreferrer" className="text-blue-500 hover:text-blue-700" title="Ver Comprovante">
                                                                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                                                                                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clipRule="evenodd" />
                                                                                                                    </svg>
                                                                                                                </a>
                                                                                                            ) : (
                                                                                                                <label className="text-gray-400 hover:text-blue-500 cursor-pointer" title="Anexar Comprovante">
                                                                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                                                                                                    </svg>
                                                                                                                    <input type="file" className="hidden" accept="image/*,application/pdf" onChange={async (e) => {
                                                                                                                        const file = e.target.files?.[0];
                                                                                                                        if (file) {
                                                                                                                            try {
                                                                                                                                const { uploadImageToFirebase } = await import('../services/firebaseStorage');
                                                                                                                                const url = await uploadImageToFirebase(file, 'receipts', cost.id);
                                                                                                                                const newCosts = item.customCosts?.map(c => c.id === cost.id ? { ...c, receiptUrl: url } : c) || [];
                                                                                                                                
                                                                                                                                const { updateDoc, doc } = await import('firebase/firestore');
                                                                                                                                const { db } = await import('../firebase');
                                                                                                                                await updateDoc(doc(db, 'production_queue', item.id), {
                                                                                                                                    customCosts: newCosts
                                                                                                                                });
                                                                                                                            } catch (err) {
                                                                                                                                alert('Erro ao anexar comprovante.');
                                                                                                                            }
                                                                                                                        }
                                                                                                                    }} />
                                                                                                                </label>
                                                                                                            )}
                                                                                                        </div>
                                                                                                    </td>
                                                                                                    <td className="px-4 py-2 text-right text-red-500 whitespace-nowrap">
                                                                                                      {formatCurrencyBRL(cost.value)}
                                                                                                      {item.value ? <span className="text-sm text-red-400 ml-2 font-bold">({((cost.value / item.value) * 100).toFixed(1)}%)</span> : null}
                                                                                                    </td>
                                                                                                    <td className="px-4 py-2 text-right">
                                                                                                        <button onClick={() => handleDeleteCost(item, cost.id)} className="text-gray-400 hover:text-red-500 p-1">
                                                                                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                                                            </svg>
                                                                                                        </button>
                                                                                                    </td>
                                                                                                </tr>
                                                                                            ))}
                                                                                            <tr className="bg-gray-50 dark:bg-gray-800/80 border-t-2 border-gray-200 dark:border-gray-600">
                                                                                                <td className="px-4 py-3 font-bold text-gray-900 dark:text-white text-right">CUSTO TOTAL</td>
                                                                                                <td className="px-4 py-3 font-black text-red-500 text-right whitespace-nowrap">
                                                                                                  {formatCurrencyBRL(item.cost || 0)}
                                                                                                  {item.value ? <span className="text-sm text-red-400 ml-2 font-bold">({(((item.cost || 0) / item.value) * 100).toFixed(1)}%)</span> : null}
                                                                                                </td>
                                                                                                <td></td>
                                                                                            </tr>
                                                                                        </tbody>
                                                                                    </table>
                                                                                </div>
                                                                            </div>

                                                                            {/* Right: Quick Actions (Custos Extras) */}
                                                                            <div className="flex-1 flex flex-col border-l border-gray-200 dark:border-gray-700 pl-6">
                                                                                <h4 className="font-bold text-gray-900 dark:text-white mb-4 text-sm flex items-center gap-2">
                                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-500" viewBox="0 0 20 20" fill="currentColor">
                                                                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                                                                                    </svg>
                                                                                    Custos Extras e Material
                                                                                </h4>
                                                                                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6 leading-relaxed">
                                                                                    Adicione gastos adicionais específicos deste contrato (ex: parafusos, selante, frete extra).
                                                                                </p>
                                                                                <button 
                                                                                    onClick={() => {
                                                                                        setExtraCostsModalItem(item);
                                                                                        setExtraCostsModalOpen(true);
                                                                                    }}
                                                                                    className="bg-highlight hover:bg-yellow-600 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 mb-6"
                                                                                >
                                                                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                                                                    </svg>
                                                                                    Lançar Custos Extras
                                                                                </button>
                                                                                <div className="flex-1 flex flex-col mt-6">
                                                                                    <h4 className="font-bold text-gray-900 dark:text-white mb-4 text-sm">Fotos da Instalação</h4>
                                                                                    <div className="flex gap-2 flex-wrap mb-2">
                                                                                        {item.originalData.installationImages?.map((img: string, i: number) => (
                                                                                            <a key={i} href={img} target="_blank" rel="noreferrer" className="w-16 h-16 rounded border border-gray-300 overflow-hidden block">
                                                                                                <img src={img} alt="Instalação" className="w-full h-full object-cover" />
                                                                                            </a>
                                                                                        ))}
                                                                                    </div>
                                                                                    <label className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded font-bold transition-colors text-sm whitespace-nowrap cursor-pointer text-center">
                                                                                        Anexar Foto
                                                                                        <input type="file" className="hidden" accept="image/*,video/*" onChange={async (e) => {
                                                                                            const file = e.target.files?.[0];
                                                                                            if (file) {
                                                                                                try {
                                                                                                    const { uploadImageToFirebase } = await import('../services/firebaseStorage');
                                                                                                    const url = await uploadImageToFirebase(file, 'installations', item.id);
                                                                                                    const currentImages = item.originalData.installationImages || [];
                                                                                                    const newImages = [...currentImages, url];
                                                                                                    
                                                                                                    const { updateDoc, doc } = await import('firebase/firestore');
                                                                                                    const { db } = await import('../firebase');
                                                                                                    await updateDoc(doc(db, 'production_queue', item.id), { installationImages: newImages });
                                                                                                    if (item.originalData.contractId) {
                                                                                                        await updateDoc(doc(db, 'contracts', item.originalData.contractId), { installationImages: newImages });
                                                                                                    }
                                                                                                    alert('Foto anexada com sucesso!');
                                                                                                } catch (err) {
                                                                                                    alert('Erro ao anexar foto.');
                                                                                                }
                                                                                            }
                                                                                        }} />
                                                                                    </label>
                                                                                </div>
                                                                            </div>
                                                                            
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        )}
                                                    </React.Fragment>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    );
                })}
            </div>
            {/* Paid Modal */}
            {paidModalOpen && paidModalItem && (
                <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-xl w-full max-w-sm p-6 flex flex-col gap-4">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Atualizar Valor Pago</h3>
                        
                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Porcentagem (%)</label>
                            <input 
                                type="number"
                                placeholder="Ex: 50"
                                value={paidModalPercent}
                                autoComplete="off"
                                onChange={(e) => {
                                    setPaidModalPercent(e.target.value);
                                    const perc = parseFloat(e.target.value);
                                    if (!isNaN(perc)) {
                                        setPaidModalValue(((paidModalItem.value * perc) / 100).toFixed(2));
                                    } else {
                                        setPaidModalValue('');
                                    }
                                }}
                                className="bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-3 py-2 text-gray-900 dark:text-white outline-none focus:border-amber-500"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Valor Pago (R$)</label>
                            <input 
                                type="number"
                                placeholder={`Ex: ${paidModalItem.value / 2}`}
                                value={paidModalValue}
                                autoComplete="off"
                                onChange={(e) => {
                                    setPaidModalValue(e.target.value);
                                    const val = parseFloat(e.target.value);
                                    if (!isNaN(val) && paidModalItem.value > 0) {
                                        setPaidModalPercent(((val / paidModalItem.value) * 100).toFixed(2));
                                    } else {
                                        setPaidModalPercent('');
                                    }
                                }}
                                className="bg-gray-50 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded px-3 py-2 text-gray-900 dark:text-white outline-none focus:border-amber-500"
                            />
                        </div>

                        <div className="flex gap-2 mt-4">
                            <button onClick={() => setPaidModalOpen(false)} className="flex-1 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 py-2 rounded font-bold hover:bg-gray-300 dark:hover:bg-gray-600">Cancelar</button>
                            <button onClick={() => savePaidModal(parseFloat(paidModalValue) || 0)} className="flex-1 bg-amber-600 text-white py-2 rounded font-bold hover:bg-amber-700">Salvar</button>
                        </div>
                        <button onClick={() => savePaidModal(null)} className="mt-2 text-sm text-gray-400 hover:text-amber-500 underline text-center">Voltar para cálculo automático</button>
                    </div>
                </div>
            )}
            {/* Modal de Custos Extras */}
            {extraCostsModalItem && (
                <ExtraCostsModal
                    isOpen={extraCostsModalOpen}
                    item={extraCostsModalItem}
                    onClose={() => setExtraCostsModalOpen(false)}
                    onSave={() => {
                        setExtraCostsModalOpen(false);
                    }}
                />
            )}
        </div>
    );
}
