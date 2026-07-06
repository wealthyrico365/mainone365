'use client';

import React, { useState, useEffect } from 'react';
import { useToken } from 'wagmi';
import './TokenModal.css';

interface Token {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
    logoURI?: string;
    chainId?: number;
    price?: number;
    marketCap?: number;
    priceChange24h?: number;
}

interface TokenModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSelect: (token: Token) => void;
    chainId: number;
}

interface TokenListToken {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
    logo: string;
    chain: string;
    price?: number;
    marketCap?: number;
}

const CHAIN_MAP: Record<number, string> = {
    1: 'ethereum',
    137: 'polygon',
    42161: 'arbitrum',
    10: 'optimism',
    8453: 'base',
    43114: 'avalanche',
    250: 'fantom',
};

function mapToken(token: any, chainId: number): Token {
    return {
        address:       token.address,
        symbol:        token.symbol,
        name:          token.name,
        decimals:      token.decimals,
        logoURI:       token.logo,
        chainId,
        price:         token.price         || 0,
        marketCap:     token.marketCap      || 0,
        priceChange24h: token.priceChange24h || 0,
    };
}

const TokenModal: React.FC<TokenModalProps> = ({ isOpen, onClose, onSelect, chainId }) => {
    const [search, setSearch] = useState('');
    const [tokens, setTokens] = useState<Token[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [totalLoaded, setTotalLoaded] = useState(0);
    const [error, setError] = useState<string>('');

    // Custom address search con wagmi
    const isAddress = search.startsWith('0x') && search.length === 42;
    const { data: customToken, isError: tokenError, isLoading: tokenLoading } = useToken({
        address: isAddress ? search as `0x${string}` : undefined,
        chainId: chainId,
    });

    // Progressive token loading:
    // 1. Fetch 25 tokens immediately → fast first paint
    // 2. In background load pages of 250 (up to 1000 total)
    useEffect(() => {
        if (!isOpen) return;

        let cancelled = false;
        const chainName = CHAIN_MAP[chainId] || 'ethereum';

        const fetchPage = async (page: number, pageSize: number): Promise<Token[]> => {
            const res = await fetch(`/api/tokens?chain=${chainName}&page=${page}&pageSize=${pageSize}`);
            if (!res.ok) return [];
            const data = await res.json();
            return (data as any[]).map(t => mapToken(t, chainId));
        };

        const loadTokens = async () => {
            setIsLoading(true);
            setIsLoadingMore(false);
            setError('');
            setTokens([]);
            setTotalLoaded(0);

            try {
                // ── Phase 1: First 25 tokens (instant) ──────────────────
                const initial = await fetchPage(1, 25);
                if (cancelled) return;
                setTokens(initial);
                setTotalLoaded(initial.length);
                setIsLoading(false);

                // ── Phase 2: Background load 4 pages of 250 ─────────────
                setIsLoadingMore(true);
                const seen = new Set<string>(initial.map(t => t.address.toLowerCase()));
                let accumulated: Token[] = [];

                for (let page = 1; page <= 4; page++) {
                    if (cancelled) break;
                    const batch = await fetchPage(page, 250);
                    if (cancelled) break;

                    for (const t of batch) {
                        const key = t.address.toLowerCase();
                        if (!seen.has(key)) {
                            seen.add(key);
                            accumulated.push(t);
                        }
                    }

                    // On page 1: replace the initial 25 with the full 250
                    if (page === 1) {
                        accumulated = batch;
                        seen.clear();
                        batch.forEach(t => seen.add(t.address.toLowerCase()));
                    }

                    if (!cancelled) {
                        setTokens([...accumulated]);
                        setTotalLoaded(accumulated.length);
                    }
                }
            } catch (err) {
                if (!cancelled) {
                    console.error('Error fetching tokens:', err);
                    setError('Failed to load tokens. Please try again.');
                    setIsLoading(false);
                }
            } finally {
                if (!cancelled) setIsLoadingMore(false);
            }
        };

        loadTokens();
        return () => { cancelled = true; };
    }, [isOpen, chainId]);

    if (!isOpen) return null;

    // Filtrar tokens según búsqueda y mantener ordenamiento por marketCap
    const filteredTokens = tokens
        .filter(t =>
            t.name.toLowerCase().includes(search.toLowerCase()) ||
            t.symbol.toLowerCase().includes(search.toLowerCase()) ||
            t.address.toLowerCase().includes(search.toLowerCase())
        );

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Select a token</h2>
                    <button className="close-button" onClick={onClose}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>

                <div className="modal-body">
                    <div className="search-container">
                        <input
                            type="text"
                            className="search-input"
                            placeholder="Search name or paste address"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            autoFocus
                        />
                    </div>

                    <div className="token-list">
                        {/* Mostrar token personalizado si se busca una dirección */}
                        {isAddress && (
                            <div className="import-section">
                                {tokenLoading ? (
                                    <span>Fetching token data...</span>
                                ) : customToken && !tokenError ? (
                                    <>
                                        <div className="token-info">
                                            <div className="token-icon">{customToken.symbol?.[0] || '?'}</div>
                                            <div className="token-details">
                                                <span className="token-name">{customToken.name || 'Unknown'}</span>
                                                <span className="token-symbol">{customToken.symbol || 'Unknown'}</span>
                                            </div>
                                        </div>
                                        <button
                                            className="import-button"
                                            onClick={() => onSelect({
                                                address: search,
                                                symbol: customToken.symbol || '',
                                                name: customToken.name || '',
                                                decimals: customToken.decimals,
                                                chainId: chainId
                                            })}
                                        >
                                            Import
                                        </button>
                                    </>
                                ) : tokenError ? (
                                    <span style={{ color: '#ef4444' }}>Token not found or wrong network</span>
                                ) : null}
                            </div>
                        )}

                        {/* Loading inicial */}
                        {isLoading && (
                            <div className="loading-container">Loading tokens...</div>
                        )}

                        {/* Mostrar error */}
                        {error && (
                            <div className="loading-container" style={{ color: '#ef4444' }}>
                                {error}
                            </div>
                        )}

                        {/* Mostrar tokens */}
                        {!isLoading && !error && filteredTokens.map((token, i) => (
                            <div key={`${token.address}-${i}`} className="token-item" onClick={() => onSelect(token)}>
                                <div className="token-info">
                                    <div className="token-icon">
                                        {token.logoURI ? (
                                            <img
                                                src={token.logoURI}
                                                alt={token.symbol}
                                                width="36"
                                                height="36"
                                                onError={(e) => {
                                                    e.currentTarget.style.display = 'none';
                                                    e.currentTarget.parentElement!.textContent = token.symbol[0];
                                                }}
                                            />
                                        ) : (
                                            token.symbol[0]
                                        )}
                                    </div>
                                    <div className="token-details">
                                        <span className="token-name">{token.name}</span>
                                        <span className="token-symbol">{token.symbol}</span>
                                    </div>
                                </div>
                                {token.price && token.price > 0 && (
                                    <div style={{ textAlign: 'right', fontSize: '14px' }}>
                                        <div style={{ fontWeight: '500' }}>${token.price.toFixed(token.price >= 1 ? 2 : 6)}</div>
                                        {token.priceChange24h !== undefined && token.priceChange24h !== 0 && (
                                            <div style={{
                                                fontSize: '11px',
                                                color: token.priceChange24h >= 0 ? '#22c55e' : '#ef4444',
                                                marginTop: '2px'
                                            }}>
                                                {token.priceChange24h >= 0 ? '+' : ''}{token.priceChange24h.toFixed(2)}%
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Loading more indicator */}
                        {isLoadingMore && !search && (
                            <div style={{
                                textAlign: 'center',
                                padding: '8px',
                                fontSize: '12px',
                                color: '#6b7280',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px',
                            }}>
                                <span style={{
                                    width: '12px', height: '12px',
                                    border: '2px solid #6b7280',
                                    borderTopColor: 'transparent',
                                    borderRadius: '50%',
                                    display: 'inline-block',
                                    animation: 'spin 0.8s linear infinite',
                                }} />
                                Loading more... ({totalLoaded})
                            </div>
                        )}

                        {/* Sin resultados */}
                        {!isLoading && !error && filteredTokens.length === 0 && !isAddress && (
                            <div className="loading-container">No tokens found</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TokenModal;