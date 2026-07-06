'use client';

import '@rainbow-me/rainbowkit/styles.css';
import {
    darkTheme,
    lightTheme,
    getDefaultConfig,
    RainbowKitProvider,
} from '@rainbow-me/rainbowkit';
import { WagmiProvider, http } from 'wagmi';
import {
    mainnet,
    polygon,
    optimism,
    arbitrum,
    base,
} from 'wagmi/chains';
import {
    QueryClientProvider,
    QueryClient,
} from "@tanstack/react-query";
import {
    metaMaskWallet,
    rainbowWallet,
    trustWallet,
    walletConnectWallet,
} from '@rainbow-me/rainbowkit/wallets';

const config = getDefaultConfig({
    appName: 'Velocity',
    projectId: '9717563f78f06231ed53a574c6b25a2b', // ⚠️ Obtén uno en https://cloud.walletconnect.com
    chains: [mainnet, polygon, optimism, arbitrum, base],
    ssr: true,
    transports: {
        [mainnet.id]: http('https://cloudflare-eth.com'),
    },
    wallets: [
        {
            groupName: 'Recommended',
            wallets: [
                trustWallet,
                walletConnectWallet,
                metaMaskWallet,
                rainbowWallet,
            ],
        },
    ],

});

const queryClient = new QueryClient();

export function Web3Provider({ children }: { children: React.ReactNode }) {
    return (
        <WagmiProvider config={config}>
            <QueryClientProvider client={queryClient}>
                <RainbowKitProvider
                    theme={lightTheme({
                        accentColor: '#115dff',
                        accentColorForeground: 'white',
                        borderRadius: 'medium',
                    })}
                >
                    {children}
                </RainbowKitProvider>
            </QueryClientProvider>
        </WagmiProvider>
    );
}