import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchDailyAllocationsApi,
  createDailyAllocationApi,
  recordDailyConsumptionApi,
  reconcileDailyAllocationsApi,
  fetchCentralKitchenBatchesApi,
  dispatchCentralKitchenSupplyApi,
  fetchStockTransactionsApi
} from '../../api/inventory.api';
import {
  CreateDailyAllocationBatchDto,
  ReconcileDailyBatchDto,
  DispatchCentralKitchenDto
} from '../../types/inventory.types';

export const useDailyAllocations = (branchId: string, date: string) => {
  const queryClient = useQueryClient();

  // 1. Fetch Daily Allocations
  const allocationsQuery = useQuery({
    queryKey: ['dailyAllocations', branchId, date],
    queryFn: () => fetchDailyAllocationsApi(branchId, date).then((res) => res.data),
    staleTime: 30000
  });

  // 2. Fetch Central Kitchen Available Batches
  const centralKitchenQuery = useQuery({
    queryKey: ['centralKitchenBatches'],
    queryFn: () => fetchCentralKitchenBatchesApi().then((res) => res.data),
    staleTime: 60000
  });

  // 3. Fetch Stock Transactions
  const transactionsQuery = useQuery({
    queryKey: ['stockTransactions', branchId],
    queryFn: () => fetchStockTransactionsApi(branchId).then((res) => res.data),
    staleTime: 30000
  });

  // Mutations
  const createAllocationMutation = useMutation({
    mutationFn: (dto: CreateDailyAllocationBatchDto) => createDailyAllocationApi(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyAllocations', branchId, date] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['stockTransactions'] });
    }
  });

  const reconcileMutation = useMutation({
    mutationFn: (dto: ReconcileDailyBatchDto) => reconcileDailyAllocationsApi(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyAllocations', branchId, date] });
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['stockTransactions'] });
    }
  });

  const receiveCentralKitchenMutation = useMutation({
    mutationFn: (dto: DispatchCentralKitchenDto) => dispatchCentralKitchenSupplyApi(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyAllocations', branchId, date] });
      queryClient.invalidateQueries({ queryKey: ['centralKitchenBatches'] });
      queryClient.invalidateQueries({ queryKey: ['stockTransactions'] });
    }
  });

  const recordConsumptionMutation = useMutation({
    mutationFn: ({
      branchId,
      date,
      ingredientId,
      quantity
    }: {
      branchId: string;
      date: string;
      ingredientId: string;
      quantity: number;
    }) => recordDailyConsumptionApi(branchId, date, ingredientId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dailyAllocations', branchId, date] });
    }
  });

  return {
    allocations: allocationsQuery.data || [],
    isLoadingAllocations: allocationsQuery.isLoading,
    refetchAllocations: allocationsQuery.refetch,

    centralBatches: centralKitchenQuery.data || [],
    isLoadingCentralBatches: centralKitchenQuery.isLoading,
    refetchCentralBatches: centralKitchenQuery.refetch,

    transactions: transactionsQuery.data || [],
    isLoadingTransactions: transactionsQuery.isLoading,
    refetchTransactions: transactionsQuery.refetch,

    createDailyAllocation: createAllocationMutation.mutateAsync,
    isCreatingAllocation: createAllocationMutation.isPending,

    reconcileDailyAllocations: reconcileMutation.mutateAsync,
    isReconciling: reconcileMutation.isPending,

    receiveCentralKitchen: receiveCentralKitchenMutation.mutateAsync,
    isReceivingCentral: receiveCentralKitchenMutation.isPending,

    recordConsumption: recordConsumptionMutation.mutateAsync,
    isRecordingConsumption: recordConsumptionMutation.isPending
  };
};
