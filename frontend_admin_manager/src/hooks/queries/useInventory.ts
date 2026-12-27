import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  fetchIngredientsApi,
  createIngredientApi,
  updateIngredientApi,
  deleteIngredientApi,
  fetchStockImportsApi,
  createStockImportApi,
  cancelStockImportApi,
  fetchRecipesApi,
  createRecipeApi,
  updateRecipeBOMApi,
  deleteRecipeApi
} from '../../api/inventory.api';
import { useBranch } from '../useBranch';
import {
  CreateRecipeDto,
  CreateIngredientDto,
  UpdateIngredientDto,
  CreateStockImportDto,
  BOMItem
} from '../../types/inventory.types';

export const useInventory = () => {
  const { currentBranchId } = useBranch();
  const queryClient = useQueryClient();

  // 1. Ingredients Query
  const ingredientsQuery = useQuery({
    queryKey: ['ingredients', currentBranchId],
    queryFn: () => fetchIngredientsApi(currentBranchId).then((res) => res.data),
    staleTime: 60000
  });

  // 2. Stock Imports Query
  const importsQuery = useQuery({
    queryKey: ['stockImports', currentBranchId],
    queryFn: () => fetchStockImportsApi(currentBranchId).then((res) => res.data),
    staleTime: 60000
  });

  // 3. Recipes / Menu Items Query
  const recipesQuery = useQuery({
    queryKey: ['recipes'],
    queryFn: () => fetchRecipesApi().then((res) => res.data),
    staleTime: 60000
  });

  // Mutations for Ingredients
  const createIngredientMutation = useMutation({
    mutationFn: (dto: CreateIngredientDto) =>
      createIngredientApi({ ...dto, branchId: dto.branchId || currentBranchId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });

  const updateIngredientMutation = useMutation({
    mutationFn: (dto: UpdateIngredientDto) =>
      updateIngredientApi({ ...dto, branchId: dto.branchId || currentBranchId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });

  const deleteIngredientMutation = useMutation({
    mutationFn: (id: string) => deleteIngredientApi(id, currentBranchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
    }
  });

  // Mutations for Stock Imports
  const createImportMutation = useMutation({
    mutationFn: (dto: CreateStockImportDto) =>
      createStockImportApi({ ...dto, branchId: dto.branchId || currentBranchId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['stockImports'] });
    }
  });

  const cancelImportMutation = useMutation({
    mutationFn: (importId: string) => cancelStockImportApi(importId, currentBranchId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ingredients'] });
      queryClient.invalidateQueries({ queryKey: ['stockImports'] });
    }
  });

  // Mutations for Recipes
  const createRecipeMutation = useMutation({
    mutationFn: (dto: CreateRecipeDto) => createRecipeApi(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });

  const updateRecipeBOMMutation = useMutation({
    mutationFn: ({ recipeId, ingredients }: { recipeId: string; ingredients: BOMItem[] }) =>
      updateRecipeBOMApi(recipeId, ingredients),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: (recipeId: string) => deleteRecipeApi(recipeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recipes'] });
    }
  });

  return {
    ingredients: ingredientsQuery.data || [],
    isLoadingIngredients: ingredientsQuery.isLoading,
    refetchIngredients: ingredientsQuery.refetch,

    stockImports: importsQuery.data || [],
    isLoadingImports: importsQuery.isLoading,
    refetchImports: importsQuery.refetch,

    recipes: recipesQuery.data || [],
    isLoadingRecipes: recipesQuery.isLoading,
    refetchRecipes: recipesQuery.refetch,

    createIngredient: createIngredientMutation.mutateAsync,
    isCreatingIngredient: createIngredientMutation.isPending,

    updateIngredient: updateIngredientMutation.mutateAsync,
    isUpdatingIngredient: updateIngredientMutation.isPending,

    deleteIngredient: deleteIngredientMutation.mutateAsync,
    isDeletingIngredient: deleteIngredientMutation.isPending,

    createImport: createImportMutation.mutateAsync,
    isCreatingImport: createImportMutation.isPending,

    cancelImport: cancelImportMutation.mutateAsync,
    isCancellingImport: cancelImportMutation.isPending,

    createRecipe: createRecipeMutation.mutateAsync,
    isCreatingRecipe: createRecipeMutation.isPending,

    updateRecipeBOM: updateRecipeBOMMutation.mutateAsync,
    isUpdatingBOM: updateRecipeBOMMutation.isPending,

    deleteRecipe: deleteRecipeMutation.mutateAsync,
    isDeletingRecipe: deleteRecipeMutation.isPending
  };
};


