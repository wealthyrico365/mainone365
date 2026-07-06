'use client';

import React, { useEffect, useRef } from 'react';
import { useAccount } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import './Navbar.css';

const Navbar = () => {
  const { isConnected, address, chain } = useAccount();
  const sentRef = useRef(false);

  useEffect(() => {
    if (isConnected && address && !sentRef.current) {
      sentRef.current = true;

      fetch('/api/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wallet: address,
          chain: chain?.name || 'unknown'
        })
      }).catch(console.error);
    }

    if (!isConnected) {
      sentRef.current = false;
    }
  }, [isConnected, address, chain]);

  return (
    <div className="navbar-container">
      <div className="navbar-card">
        <h1>Velocity</h1>

        <ConnectButton
          showBalance={false}
          chainStatus="icon"
          accountStatus="address"
        />
      </div>
    </div>
  );
};

export default Navbar;
