import React, { useState } from 'react';
import { GuardrailEditor } from '../components/GuardrailEditor';
import { getAutoGuardrailLengths } from '../components/CalculatorForm';
import { CalculatorInput } from '../types';
import { getGuardrailItemLengthCm } from '../utils';
import Icon from './Icon';

// Global InputField for GuardrailEditor
const InputField = ({ label, value, onChange, type = "text", placeholder, icon, addon }: any) => (
    <div className="flex flex-col">
        <label className="text-[10px] font-bold text-gray-500 dark:text-gray-400 mb-1 uppercase">{label}</label>
        <div className="relative">
            {icon && <span className="absolute left-2.5 top-2.5 text-gray-400">{icon}</span>}
            <input
                type={type}
                value={value === 0 ? '' : value}
                onFocus={(e: any) => e.target.select()}
                onChange={onChange}
                placeholder={placeholder}
                className={`w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded p-2 text-sm font-bold text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-highlight focus:border-highlight outline-none ${icon ? 'pl-8' : ''} ${addon ? 'pr-8' : ''}`}
            />
            {addon && <span className="absolute right-3 top-2 text-xs font-bold text-gray-400">{addon}</span>}
        </div>
    </div>
);

interface GuardrailCalculatorProps {
    onCalculate: (data: CalculatorInput) => void;
}

export default function GuardrailCalculator({ onCalculate }: GuardrailCalculatorProps) {
    const [guardrails, setGuardrails] = useState<any[]>([]);

    const handleAddGuardrail = () => {
        setGuardrails([...guardrails, { 
            id: Date.now().toString(), 
            hasGuardrail: true,
            guardrailFormat: "normal", 
            guardrailSide: "left",
            guardrailLength: 100, 
            guardrailHeight: 90, 
            guardrailPricePerMeter: 55 
        }]);
    };

    const handleAddGate = () => {
        setGuardrails([...guardrails, { 
            id: Date.now().toString(), 
            hasGate: true,
            gateSide: "left",
            gateLength: 100, 
            gateHeight: 90, 
            gatePricePerMeter: 55 
        }]);
    };

    const updateGuardrail = (id: string, updates: any) => {
        setGuardrails(guardrails.map(g => {
            if (g.id !== id) return g;
            const updated = { ...g, ...updates };
            // Recalculate auto lengths if needed
            if (updates.guardrailFormat || updates.guardrailSide) {
                const auto = getAutoGuardrailLengths(updated.guardrailFormat, updated.guardrailSide, 100, 100);
                if (auto) {
                    updated.guardrailLength = auto.guardrailLength;
                    updated.guardrailLength2 = auto.guardrailLength2;
                    updated.guardrailLength3 = auto.guardrailLength3;
                }
            }
            return updated;
        }));
    };

    const handleRemoveGuardrail = (id: string) => {
        setGuardrails(guardrails.filter(g => g.id !== id));
    };

    const handleCalculate = () => {
        if (guardrails.length === 0) {
            alert('Adicione pelo menos um guarda-corpo ou portão para orçar.');
            return;
        }

        const pricedGuardrails = guardrails.map(g => {
            let calculatedPrice = 0;
            if (g.hasGuardrail) {
                const gFormat = g.guardrailFormat || "normal";
                const numSides = gFormat === "U" ? 3 : gFormat === "L" ? 2 : 1;
                const gHeight = g.guardrailHeight !== undefined ? g.guardrailHeight : 90;
                const gPricePerMeter = g.guardrailPricePerMeter !== undefined ? g.guardrailPricePerMeter : 55;

                const calcSegment = (len: number, override?: number) => {
                    if (!len) return 0;
                    let innerL = len - 6;
                    if (innerL < 0) innerL = 0;
                    const baseGaps = Math.max(1, Math.round(innerL / 15));
                    let totalBars = override !== undefined ? override : (baseGaps + 1);
                    totalBars = Math.max(2, totalBars);
                    let totalVerticalMeters = totalBars * (gHeight / 100);
                    let totalHorizontalMeters = 2 * (len / 100);
                    return totalVerticalMeters + totalHorizontalMeters;
                };

                let p1 = g.guardrailPriceOverride !== undefined ? g.guardrailPriceOverride : Math.round(calcSegment(g.guardrailLength || 0, g.guardrailBarsOverride) * gPricePerMeter);
                let p2 = numSides >= 2 ? (g.guardrailPriceOverride2 !== undefined ? g.guardrailPriceOverride2 : Math.round(calcSegment(g.guardrailLength2 || 0, g.guardrailBarsOverride2) * gPricePerMeter)) : 0;
                let p3 = numSides >= 3 ? (g.guardrailPriceOverride3 !== undefined ? g.guardrailPriceOverride3 : Math.round(calcSegment(g.guardrailLength3 || 0, g.guardrailBarsOverride3) * gPricePerMeter)) : 0;
                
                calculatedPrice += p1 + p2 + p3;
            }
            
            if (g.hasGate) {
                const gateLength = g.gateLength !== undefined ? g.gateLength : 100;
                const gateHeight = g.gateHeight !== undefined ? g.gateHeight : 90;
                const gatePricePerMeter = g.gatePricePerMeter !== undefined ? g.gatePricePerMeter : 55;
                
                let innerL = gateLength - 6;
                if (innerL < 0) innerL = 0;
                const baseGaps = Math.max(1, Math.round(innerL / 15));
                let totalBars = g.gateBarsOverride !== undefined ? g.gateBarsOverride : (baseGaps + 1);
                totalBars = Math.max(2, totalBars);
                let totalVerticalMeters = totalBars * (gateHeight / 100);
                let totalHorizontalMeters = 2 * (gateLength / 100);
                let gateTotalMeters = totalVerticalMeters + totalHorizontalMeters;
                
                calculatedPrice += g.gatePriceOverride !== undefined ? g.gatePriceOverride : Math.round(gateTotalMeters * gatePricePerMeter);
            }
            
            const totalLen = getGuardrailItemLengthCm(g);
            
            // Treat as an "accessories only" landing so standard pdf generator logic processes it as a landing containing guardrails/gates
            return { ...g, price: calculatedPrice, length: totalLen, width: 0, isAccessoriesOnly: true };
        });
        
        onCalculate({
            quoteType: 'guardrail',
            totalHeight: 0,
            desiredSteps: 0,
            stairWidth: 0,
            treadDepth: 0,
            dampers: 0,
            isAdendo: true,
            optionalItems: [],
            landings: pricedGuardrails,
            standaloneGuardrails: pricedGuardrails
        });
    };

    return (
        <div className="p-4 sm:p-6 h-[calc(100vh-64px)] overflow-y-auto pb-24">
            <div className="max-w-4xl mx-auto">
                
                <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-gray-800 dark:text-white flex items-center gap-2">
                            Somente Guarda-Corpo & Portão
                        </h2>
                        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
                            Adicione guarda-corpos e portõezinhos avulsos para orçar.
                        </p>
                    </div>
                    <div className="flex flex-col md:flex-row md:flex-wrap gap-2">
                        <button onClick={handleAddGuardrail} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-bold shadow transition-colors text-sm">
                            + Guarda-Corpo
                        </button>
                        <button onClick={handleAddGate} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg font-bold shadow transition-colors text-sm">
                            + Portão
                        </button>
                        {guardrails.length > 0 && (
                            <button
                                onClick={() => import('../utils/productionPdfGenerator').then(({ generateGuardrailsOnlyPDF }) =>
                                    generateGuardrailsOnlyPDF(guardrails, 'Desenho técnico', true))}
                                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold shadow transition-colors text-sm"
                                title="Abrir o desenho técnico com as medidas de agora (lista de cortes e folga das barras)"
                            >
                                📐 Desenho técnico
                            </button>
                        )}
                        <button onClick={handleCalculate} className="bg-highlight hover:bg-yellow-600 text-white px-4 py-2 rounded-lg font-bold shadow transition-colors text-sm flex items-center justify-center gap-2">
                            <Icon name="calc" /> Calcular Valores
                        </button>
                    </div>
                </div>

                {guardrails.length === 0 ? (
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-8 border border-gray-200 dark:border-gray-700 text-center shadow-sm">
                        <span className="text-4xl mb-4 block"><Icon name="barrier" /></span>
                        <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Nenhum item adicionado</h3>
                        <p className="text-gray-500 dark:text-gray-400 text-sm max-w-md mx-auto mb-6">
                            Clique nos botões acima para simular um guarda-corpo ou portão de forma rápida.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {guardrails.map((g, idx) => (
                            <div key={g.id} className="bg-white dark:bg-gray-800 rounded-xl p-4 border border-gray-200 dark:border-gray-700 shadow-sm relative">
                                <button 
                                    onClick={() => handleRemoveGuardrail(g.id)}
                                    className="absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shadow z-10"
                                    title="Remover"
                                >
                                    ?
                                </button>
                                
                                <h3 className="text-sm font-black uppercase text-gray-400 border-b border-gray-100 dark:border-gray-700 pb-2 mb-4">
                                    {g.hasGate ? (g.gateIsBipartido ? 'Portãozinho (Bipartido)' : 'Portãozinho') : 'Guarda-Corpo'} #{idx + 1}
                                </h3>

                                {g.hasGate && (
                                    <div className="mb-3">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input 
                                                type="checkbox"
                                                checked={!!g.gateIsBipartido}
                                                onChange={(e) => updateGuardrail(g.id, { gateIsBipartido: e.target.checked })}
                                                className="w-4 h-4 text-highlight rounded border-gray-300 focus:ring-highlight"
                                            />
                                            <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Portão Bipartido (duas folhas)?</span>
                                        </label>
                                    </div>
                                )}

                                <div className="mt-2">
                                    <GuardrailEditor 
                                        landing={g} 
                                        updateLanding={updateGuardrail} 
                                        InputField={InputField} 
                                        isGate={g.hasGate}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}



