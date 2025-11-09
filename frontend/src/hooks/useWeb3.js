import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';

/**
 * Custom hook for Web3 and MetaMask integration
 * Handles wallet connection, account management, and network switching
 */
const useWeb3 = () => {
  const [account, setAccount] = useState(null);
  const [balance, setBalance] = useState('0');
  const [isConnected, setIsConnected] = useState(false);
  const [chainId, setChainId] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Check if MetaMask is installed
   */
  const isMetaMaskInstalled = () => {
    return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
  };

  /**
   * Get account balance
   */
  const getBalance = useCallback(async (address, ethersProvider) => {
    try {
      const bal = await ethersProvider.getBalance(address);
      return ethers.formatEther(bal);
    } catch (err) {
      console.error('Error getting balance:', err);
      return '0';
    }
  }, []);

  /**
   * Connect to MetaMask wallet
   */
  const connectWallet = useCallback(async () => {
    if (!isMetaMaskInstalled()) {
      setError('MetaMask is not installed. Please install MetaMask to use this application.');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      // Request account access
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      // Create provider and signer
      const ethersProvider = new ethers.BrowserProvider(window.ethereum);
      const ethersSigner = await ethersProvider.getSigner();

      // Get network info
      const network = await ethersProvider.getNetwork();
      const currentChainId = network.chainId;

      // Get balance
      const accountBalance = await getBalance(accounts[0], ethersProvider);

      // Update state
      setAccount(accounts[0]);
      setBalance(accountBalance);
      setChainId(Number(currentChainId));
      setProvider(ethersProvider);
      setSigner(ethersSigner);
      setIsConnected(true);

      // Store in localStorage
      localStorage.setItem('isWalletConnected', 'true');
      localStorage.setItem('walletAddress', accounts[0]);

      setLoading(false);
      return true;
    } catch (err) {
      console.error('Error connecting wallet:', err);
      setError(err.message || 'Failed to connect wallet');
      setLoading(false);
      return false;
    }
  }, [getBalance]);

  /**
   * Disconnect wallet
   */
  const disconnectWallet = useCallback(() => {
    setAccount(null);
    setBalance('0');
    setIsConnected(false);
    setChainId(null);
    setProvider(null);
    setSigner(null);
    localStorage.removeItem('isWalletConnected');
    localStorage.removeItem('walletAddress');
  }, []);

  /**
   * Switch to a specific network
   */
  const switchNetwork = useCallback(async (targetChainId) => {
    if (!isMetaMaskInstalled()) {
      setError('MetaMask is not installed');
      return false;
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${targetChainId.toString(16)}` }]
      });
      return true;
    } catch (err) {
      // This error code indicates that the chain has not been added to MetaMask
      if (err.code === 4902) {
        setError('Network not found in MetaMask. Please add it manually.');
      } else {
        setError(err.message);
      }
      return false;
    }
  }, []);

  /**
   * Sign a message
   */
  const signMessage = useCallback(async (message) => {
    if (!signer) {
      throw new Error('No signer available. Please connect wallet first.');
    }

    try {
      const signature = await signer.signMessage(message);
      return signature;
    } catch (err) {
      console.error('Error signing message:', err);
      throw err;
    }
  }, [signer]);

  /**
   * Handle account changes
   */
  useEffect(() => {
    if (!isMetaMaskInstalled()) return;

    const handleAccountsChanged = async (accounts) => {
      if (accounts.length === 0) {
        // User disconnected wallet
        disconnectWallet();
      } else if (accounts[0] !== account) {
        // Account changed
        setAccount(accounts[0]);
        const ethersProvider = new ethers.BrowserProvider(window.ethereum);
        const accountBalance = await getBalance(accounts[0], ethersProvider);
        setBalance(accountBalance);
        localStorage.setItem('walletAddress', accounts[0]);
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);

    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
    };
  }, [account, disconnectWallet, getBalance]);

  /**
   * Handle network changes
   */
  useEffect(() => {
    if (!isMetaMaskInstalled()) return;

    const handleChainChanged = (newChainId) => {
      // Convert hex to decimal
      const chainIdDecimal = parseInt(newChainId, 16);
      setChainId(chainIdDecimal);
      // Reload page on network change (recommended by MetaMask)
      window.location.reload();
    };

    window.ethereum.on('chainChanged', handleChainChanged);

    return () => {
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, []);

  /**
   * Auto-connect if previously connected
   */
  useEffect(() => {
    const wasConnected = localStorage.getItem('isWalletConnected');
    if (wasConnected === 'true') {
      connectWallet();
    }
  }, [connectWallet]);

  /**
   * Refresh balance periodically
   */
  useEffect(() => {
    if (!isConnected || !account || !provider) return;

    const refreshBalance = async () => {
      const newBalance = await getBalance(account, provider);
      setBalance(newBalance);
    };

    // Refresh balance every 30 seconds
    const interval = setInterval(refreshBalance, 30000);

    return () => clearInterval(interval);
  }, [isConnected, account, provider, getBalance]);

  return {
    account,
    balance,
    isConnected,
    chainId,
    provider,
    signer,
    loading,
    error,
    isMetaMaskInstalled: isMetaMaskInstalled(),
    connectWallet,
    disconnectWallet,
    switchNetwork,
    signMessage
  };
};

export default useWeb3;
