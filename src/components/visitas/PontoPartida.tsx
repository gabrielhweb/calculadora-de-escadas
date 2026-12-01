import React, { useEffect, useState } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { parseContractData } from '../../utils/freightDimensions';
import { distanceKm } from '../../utils/deliveryGeo';
import { Visita } from './types';

// Coordenada que o formulário punha quando ninguém digitava latitude/longitude (centro de SP)
const PADRAO_SP = { lat: -23.5505, lng: -46.6333 };

export interface Ponto { lat: number; lng: number; nome: string }

// Visita sem coordenada de verdade, ou cujo endereço mudou depois de localizada
export const precisaLocalizar = (v: Visita) =>
    (v.latitude === PADRAO_SP.lat && v.longitude === PADRAO_SP.lng) ||
    typeof v.latitude !== 'number' || typeof v.longitude !== 'number' ||
    (v.geoEndereco !== undefined && v.geoEndereco !== v.endereco);

// Endereço → coordenada pelo mesmo serviço do mapa da Tabela de Entregas (CEP/ViaCEP + OpenStreetMap)
export const localizarEndereco = async (endereco: string): Promise<{ lat: number; lng: number }> => {
    const token = await auth.currentUser?.getIdToken();
    const res = await fetch('/api/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ address: endereco }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || typeof data.lat !== 'number') throw new Error(data.error || 'endereço não encontrado');
    return { lat: data.lat, lng: data.lng };
};

interface Opcao { id: string; nome: string; endereco: string; geo?: { lat: number; lng: number } }

interface Props {
    visitas: Visita[];
    partida: Ponto | null;
    onPartida: (p: Ponto | null) => void;
}

const kmTexto = (km: number) => `${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km`;

export const PontoPartida: React.FC<Props> = ({ visitas, partida, onPartida }) => {
    const [obras, setObras] = useState<Opcao[]>([]);
    const [escolha, setEscolha] = useState('');
    const [enderecoLivre, setEnderecoLivre] = useState('');
    const [buscando, setBuscando] = useState(false);
    const [erro, setErro] = useState<string | null>(null);

    // Clientes em produção (instalações que vão acontecer) como possíveis pontos de partida
    useEffect(() => {
        getDocs(collection(db, 'contracts')).then((snap) => {
            const lista: Opcao[] = [];
            snap.forEach((d) => {
                const c: any = d.data();
                if (c.isProduct || c.isPurchaseOrder || c.isVisitPanel || c.status !== 'producao') return;
                const parsed = parseContractData(c.contractData, c);
                const endereco = c.customAddress || parsed?.userData?.address || '';
                if (!endereco && !c.deliveryGeo) return;
                lista.push({ id: `obra-${d.id}`, nome: c.clientName || 'Cliente', endereco, geo: c.deliveryGeo });
            });
            setObras(lista.sort((a, b) => a.nome.localeCompare(b.nome)));
        }).catch((e) => console.warn('Não carregou os contratos pro ponto de partida:', e));
    }, []);

    const escolher = async (id: string) => {
        setEscolha(id);
        setErro(null);
        if (!id) return onPartida(null);
        if (id === 'livre') return;
        const visita = visitas.find((v) => `visita-${v.id}` === id);
        const obra = obras.find((o) => o.id === id);
        const nome = visita?.cliente || obra?.nome || '';
        if (visita && !precisaLocalizar(visita)) return onPartida({ lat: visita.latitude, lng: visita.longitude, nome });
        if (obra?.geo) return onPartida({ ...obra.geo, nome });
        await localizar(visita?.endereco || obra?.endereco || '', nome);
    };

    const localizar = async (endereco: string, nome: string) => {
        if (!endereco.trim()) return setErro('Esse ponto não tem endereço.');
        setBuscando(true);
        try {
            const geo = await localizarEndereco(endereco);
            onPartida({ ...geo, nome });
        } catch (e: any) {
            onPartida(null);
            setErro(`Não achei no mapa: ${e?.message || e}`);
        } finally {
            setBuscando(false);
        }
    };

    // Distâncias em linha reta: da partida e da parada anterior (na ordem da tabela)
    const localizadas = visitas.filter((v) => !precisaLocalizar(v));
    const linhas = visitas.map((v, i) => {
        if (precisaLocalizar(v)) return { v, semLocal: true };
        const ponto = { lat: v.latitude, lng: v.longitude };
        const anterior = visitas.slice(0, i).reverse().find((x) => !precisaLocalizar(x));
        return {
            v,
            daPartida: partida ? distanceKm(partida, ponto) : undefined,
            daAnterior: anterior ? distanceKm({ lat: anterior.latitude, lng: anterior.longitude }, ponto) : undefined,
        };
    });
    const maisPerto = partida
        ? [...localizadas].sort((a, b) => distanceKm(partida, { lat: a.latitude, lng: a.longitude }) - distanceKm(partida, { lat: b.latitude, lng: b.longitude }))[0]
        : undefined;

    return (
        <div className="of-plate bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 mb-4">
            <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col text-xs font-black text-gray-700 dark:text-gray-200 uppercase">
                    Ponto de partida (opcional)
                    <select
                        value={escolha}
                        onChange={(e) => escolher(e.target.value)}
                        className="mt-1 p-2 text-sm font-normal normal-case border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 min-w-[260px]"
                    >
                        <option value="">Sem ponto de partida</option>
                        {obras.length > 0 && (
                            <optgroup label="Instalação / obra (em produção)">
                                {obras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
                            </optgroup>
                        )}
                        {visitas.length > 0 && (
                            <optgroup label="Uma das visitas">
                                {visitas.map((v) => <option key={v.id} value={`visita-${v.id}`}>{v.cliente}</option>)}
                            </optgroup>
                        )}
                        <option value="livre">Outro endereço...</option>
                    </select>
                </label>
                {escolha === 'livre' && (
                    <form
                        className="flex gap-2 items-end"
                        onSubmit={(e) => { e.preventDefault(); localizar(enderecoLivre, enderecoLivre); }}
                    >
                        <input
                            value={enderecoLivre}
                            onChange={(e) => setEnderecoLivre(e.target.value)}
                            placeholder="Rua, número, cidade - UF ou CEP"
                            className="p-2 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 min-w-[260px]"
                        />
                        <button type="submit" className="px-3 py-2 text-sm font-bold rounded bg-gray-800 text-white dark:bg-gray-200 dark:text-gray-900">Usar</button>
                    </form>
                )}
                {buscando && <span className="text-xs text-gray-500">Procurando no mapa...</span>}
                {partida && !buscando && <span className="text-xs text-green-700 dark:text-green-400 font-bold">Saindo de: {partida.nome}</span>}
                {erro && <span className="text-xs text-red-600 font-bold">{erro}</span>}
            </div>

            {visitas.length > 0 && (
                <div className="mt-3">
                    <div className="text-xs font-black text-gray-700 dark:text-gray-200 uppercase mb-1">Distâncias (linha reta)</div>
                    {maisPerto && (
                        <p className="text-sm mb-1">Mais perto da partida: <strong>{maisPerto.cliente}</strong></p>
                    )}
                    <ul className="text-sm divide-y divide-gray-100 dark:divide-gray-700">
                        {linhas.map((l, i) => (
                            <li key={l.v.id} className="py-1 flex flex-wrap justify-between gap-2">
                                <span className="text-gray-800 dark:text-gray-100">{i + 1}. {l.v.cliente}</span>
                                <span className="text-gray-600 dark:text-gray-300">
                                    {'semLocal' in l && l.semLocal
                                        ? 'ainda não localizada (clique em Calcular Melhor Rota)'
                                        : [
                                            l.daPartida !== undefined ? `${kmTexto(l.daPartida)} da partida` : null,
                                            l.daAnterior !== undefined ? `${kmTexto(l.daAnterior)} da anterior` : null,
                                        ].filter(Boolean).join(' · ') || '—'}
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};
