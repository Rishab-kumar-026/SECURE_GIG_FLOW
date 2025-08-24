import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { useWallet } from './useWallet';
import { EscrowStatus } from '@/types/escrow';
import { toast } from 'sonner';

// Contract ABIs
const DAO_TOKEN_ABI = [
  "function balanceOf(address account) external view returns (uint256)",
  "function totalSupply() external view returns (uint256)",
  "function transfer(address to, uint256 amount) external returns (bool)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)"
];

const ESCROW_DAO_ABI = [
  "function vote(uint256 escrowId, bool supportFreelancer) external",
  "function finalizeVote(uint256 escrowId) external",
  "function getVote(uint256 escrowId) external view returns (uint256 startTime, uint256 endTime, uint256 votesForFreelancer, uint256 votesForClient, uint256 totalVotes, bool finalized, address winner)",
  "function hasVoted(uint256 escrowId, address voter) external view returns (bool)",
  "function isVotingActive(uint256 escrowId) external view returns (bool)",
  "function canVote(address voter) external view returns (bool)",
  "function getVotingPower(address voter) external view returns (uint256)",
  "function getRequiredQuorum() external view returns (uint256)",
  "function getActiveVotesCount() external view returns (uint256)"
];

interface VoteData {
  startTime: number;
  endTime: number;
  votesForFreelancer: string;
  votesForClient: string;
  totalVotes: string;
  finalized: boolean;
  winner: string;
}

export const useDAO = () => {
  const { address, isConnected, isLoading: walletLoading, error: walletError } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [votingPower, setVotingPower] = useState('0');
  const [canVoteStatus, setCanVoteStatus] = useState(false);
  const [activeVotesCount, setActiveVotesCount] = useState(0);
  const [requiredQuorum, setRequiredQuorum] = useState('0');

  // Use single contract addresses since all contracts are in one file
  const DAO_ADDRESS = import.meta.env.VITE_ESCROW_DAO_ADDRESS || '';
  const TOKEN_ADDRESS = import.meta.env.VITE_DAO_TOKEN_ADDRESS || '';

  // Initialize contracts
  const [daoContract, setDaoContract] = useState<ethers.Contract | null>(null);
  const [tokenContract, setTokenContract] = useState<ethers.Contract | null>(null);

  useEffect(() => {
    if (DAO_ADDRESS && TOKEN_ADDRESS && window.ethereum && isConnected) {
      const provider = new ethers.BrowserProvider(window.ethereum);
      provider.getSigner().then(signer => {
        const dao = new ethers.Contract(DAO_ADDRESS, ESCROW_DAO_ABI, signer);
        const token = new ethers.Contract(TOKEN_ADDRESS, DAO_TOKEN_ABI, signer);
        setDaoContract(dao);
        setTokenContract(token);
      }).catch(console.error);
    }
  }, [DAO_ADDRESS, TOKEN_ADDRESS, isConnected]);

  // Parse vote data from contract response
  const parseVoteData = (rawData: any): VoteData => {
    return {
      startTime: Number(rawData.startTime),
      endTime: Number(rawData.endTime),
      votesForFreelancer: ethers.formatEther(rawData.votesForFreelancer),
      votesForClient: ethers.formatEther(rawData.votesForClient),
      totalVotes: ethers.formatEther(rawData.totalVotes),
      finalized: rawData.finalized,
      winner: rawData.winner,
    };
  };

  // Open vote for dispute
  const openVote = useCallback(async (escrowId: number): Promise<boolean> => {
    if (!daoContract || !isConnected) {
      toast.error('Wallet not connected');
      return false;
    }

    try {
      setIsLoading(true);
      const signer = (daoContract as ethers.Contract).signer;
      const tx = await daoContract.vote(escrowId, true, { gasLimit: 200000 });
      toast.loading('Opening vote...', { id: 'open-vote' });
      await tx.wait();
      toast.success('Vote opened successfully!', { id: 'open-vote' });
      await fetchDAOStats(); // Refresh data
      return true;
    } catch (error: any) {
      console.error('Open vote error:', error);
      toast.error(error.reason || 'Failed to open vote', { id: 'open-vote' });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [daoContract, isConnected]);

  // Cast vote
  const castVote = useCallback(async (escrowId: number, supportFreelancer: boolean): Promise<boolean> => {
    if (!daoContract || !isConnected) {
      toast.error('Wallet not connected');
      return false;
    }

    try {
      setIsLoading(true);
      const signer = (daoContract as ethers.Contract).signer;
      const tx = await daoContract.vote(escrowId, supportFreelancer, { gasLimit: 250000 });
      toast.loading(`Voting for ${supportFreelancer ? 'freelancer' : 'client'}...`, { id: 'cast-vote' });
      await tx.wait();
      toast.success('Vote cast successfully!', { id: 'cast-vote' });
      return true;
    } catch (error: any) {
      console.error('Cast vote error:', error);
      toast.error(error.reason || 'Failed to cast vote', { id: 'cast-vote' });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [daoContract, isConnected]);

  // Finalize vote
  const finalizeVote = useCallback(async (escrowId: number): Promise<boolean> => {
    if (!daoContract || !isConnected) {
      toast.error('Wallet not connected');
      return false;
    }

    try {
      setIsLoading(true);
      const signer = (daoContract as ethers.Contract).signer;
      const tx = await daoContract.finalizeVote(escrowId, { gasLimit: 300000 });
      toast.loading('Finalizing vote...', { id: 'finalize-vote' });
      await tx.wait();
      toast.success('Vote finalized successfully!', { id: 'finalize-vote' });
      await fetchDAOStats(); // Refresh data
      return true;
    } catch (error: any) {
      console.error('Finalize vote error:', error);
      toast.error(error.reason || 'Failed to finalize vote', { id: 'finalize-vote' });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [daoContract, isConnected]);

  // Get vote data
  const getVote = useCallback(async (escrowId: number): Promise<VoteData | null> => {
    if (!daoContract) return null;

    try {
      const rawData = await daoContract.getVote(escrowId);
      return parseVoteData(rawData);
    } catch (error) {
      console.error('Get vote error:', error);
      return null;
    }
  }, [daoContract]);

  // Check if user has voted
  const hasUserVoted = useCallback(async (escrowId: number): Promise<boolean> => {
    if (!daoContract || !address) return false;

    try {
      return await daoContract.hasVoted(escrowId, address);
    } catch (error) {
      console.error('Has voted error:', error);
      return false;
    }
  }, [daoContract, address]);

  // Get user's vote choice
  const getUserVoteChoice = useCallback(async (escrowId: number): Promise<boolean | null> => {
    if (!daoContract || !address) return null;

    try {
      const hasVoted = await daoContract.hasVoted(escrowId, address);
      if (!hasVoted) return null;
      // Note: This function is not available in the provided ABI
      // return await daoContract.getVoterChoice(escrowId, address);
      return null;
    } catch (error) {
      console.error('Get vote choice error:', error);
      return null;
    }
  }, [daoContract, address]);

  // Check if voting is active
  const isVotingActive = useCallback(async (escrowId: number): Promise<boolean> => {
    if (!daoContract) return false;

    try {
      return await daoContract.isVotingActive(escrowId);
    } catch (error) {
      console.error('Is voting active error:', error);
      return false;
    }
  }, [daoContract]);

  // Check if dispute exists
  const disputeExists = useCallback(async (escrowId: number): Promise<boolean> => {
    if (!daoContract) return false;

    try {
      // Note: This function is not available in the provided ABI
      // return await daoContract.disputeExists(escrowId);
      return false;
    } catch (error) {
      console.error('Dispute exists error:', error);
      return false;
    }
  }, [daoContract]);

  // Fetch token information
  const fetchTokenInfo = useCallback(async () => {
    if (!tokenContract || !address) return;

    try {
      const balance = await tokenContract.balanceOf(address);
      setTokenBalance(ethers.formatEther(balance));
    } catch (error) {
      console.error('Fetch token info error:', error);
    }
  }, [tokenContract, address]);

  // Fetch DAO stats
  const fetchDAOStats = useCallback(async () => {
    if (!daoContract || !address) return;

    try {
      const [canVote, votingPower, activeVotes, quorum] = await Promise.all([
        daoContract.canVote(address),
        daoContract.getVotingPower(address),
        daoContract.getActiveVotesCount(),
        daoContract.getRequiredQuorum()
      ]);

      setCanVoteStatus(canVote);
      setVotingPower(ethers.formatEther(votingPower));
      setActiveVotesCount(Number(activeVotes));
      setRequiredQuorum(ethers.formatEther(quorum));
    } catch (error) {
      console.error('Fetch DAO stats error:', error);
    }
  }, [daoContract, address]);

  // Auto-fetch data when contracts are ready
  useEffect(() => {
    if (tokenContract && daoContract && address) {
      fetchTokenInfo();
      fetchDAOStats();
    }
  }, [tokenContract, daoContract, address, fetchTokenInfo, fetchDAOStats]);

  // Setup event listeners
  useEffect(() => {
    if (!daoContract || !address) return;

    const handleVoteCast = (escrowId: number, voter: string, supportFreelancer: boolean) => {
      if (voter === address) {
        toast.success(`Your vote for ${supportFreelancer ? 'freelancer' : 'client'} was recorded`);
      }
      fetchDAOStats();
    };

    daoContract.on('VoteCast', handleVoteCast);

    return () => {
      daoContract.off('VoteCast', handleVoteCast);
    };
  }, [daoContract, address, fetchDAOStats]);

  // Helper functions
  const getVoteProgress = useCallback((voteData: VoteData): number => {
    const total = parseFloat(voteData.totalVotes);
    const quorum = parseFloat(requiredQuorum);
    return quorum > 0 ? Math.min((total / quorum) * 100, 100) : 0;
  }, [requiredQuorum]);

  const getTimeRemaining = useCallback((endTime: number): string => {
    const now = Math.floor(Date.now() / 1000);
    const remaining = endTime - now;
    
    if (remaining <= 0) return 'Ended';
    
    const days = Math.floor(remaining / 86400);
    const hours = Math.floor((remaining % 86400) / 3600);
    const minutes = Math.floor((remaining % 3600) / 60);
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }, []);

  const getWinningChoice = useCallback((voteData: VoteData): 'freelancer' | 'client' | 'tie' => {
    const freelancerVotes = parseFloat(voteData.votesForFreelancer);
    const clientVotes = parseFloat(voteData.votesForClient);
    
    if (freelancerVotes > clientVotes) return 'freelancer';
    if (clientVotes > freelancerVotes) return 'client';
    return 'tie';
  }, []);

  return {
    // State
    daoContract,
    tokenContract,
    isLoading,
    tokenBalance,
    votingPower,
    canVoteStatus,
    activeVotesCount,
    requiredQuorum,
    isConnected,

    // Actions
    openVote,
    castVote,
    finalizeVote,
    getVote,
    hasUserVoted,
    getUserVoteChoice,
    isVotingActive,
    disputeExists,
    fetchTokenInfo,
    fetchDAOStats,

    // Helpers
    getVoteProgress,
    getTimeRemaining,
    getWinningChoice,

    // Constants
    VOTING_PERIOD: 3 * 24 * 60 * 60, // 3 days in seconds
    MIN_TOKEN_BALANCE: ethers.parseEther('100'),
  };
};
