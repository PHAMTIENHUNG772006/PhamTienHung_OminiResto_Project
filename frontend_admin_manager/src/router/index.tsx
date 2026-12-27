import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from '../components/layout/MainLayout';
import { RequireRole } from '../components/guards/RequireRole';
import { RequireAuth } from '../components/guards/RequireAuth';
import { useAuth } from '../hooks/useAuth';
import { BACKOFFICE_ROLES, getDefaultRouteForRole } from '../utils/roleHelpers';

// Back-Office Feature imports
import { LoginPage } from '../features/auth/LoginPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { BranchListPage } from '../features/branches/BranchListPage';
import { UserManagementPage } from '../features/users/UserManagementPage';
import { IngredientListPage } from '../features/inventory/IngredientListPage';
import { StockImportPage } from '../features/inventory/StockImportPage';
import { RecipeEditorPage } from '../features/inventory/RecipeEditorPage';
import { DailyAllocationPage } from '../features/inventory/DailyAllocationPage';
import { ShiftSchedulePage } from '../features/hrm/ShiftSchedulePage';
import { AttendancePage } from '../features/hrm/AttendancePage';
import { FinancialReportPage } from '../features/reports/FinancialReportPage';
import { MenuEngineeringPage } from '../features/reports/MenuEngineeringPage';

const RoleHomeRedirect: React.FC = () => {
  const { user } = useAuth();
  return <Navigate to={getDefaultRouteForRole(user?.role)} replace />;
};

const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Login Route */}
        <Route path="/login" element={<LoginPage />} />

        {/* Authenticated Back-Office Layout (ADMIN & MANAGER only) */}
        <Route
          path="/"
          element={
            <RequireAuth>
              <RequireRole allowedRoles={[...BACKOFFICE_ROLES]}>
                <MainLayout />
              </RequireRole>
            </RequireAuth>
          }
        >
          <Route index element={<RoleHomeRedirect />} />

          {/* Admin Module */}
          <Route
            path="dashboard"
            element={
              <RequireRole allowedRoles={['admin']}>
                <DashboardPage />
              </RequireRole>
            }
          />
          <Route
            path="branches"
            element={
              <RequireRole allowedRoles={['admin']}>
                <BranchListPage />
              </RequireRole>
            }
          />
          <Route
            path="users"
            element={
              <RequireRole allowedRoles={['admin']}>
                <UserManagementPage />
              </RequireRole>
            }
          />
          <Route
            path="reports/financial"
            element={
              <RequireRole allowedRoles={['admin']}>
                <FinancialReportPage />
              </RequireRole>
            }
          />
          <Route
            path="reports/menu-engineering"
            element={
              <RequireRole allowedRoles={['admin']}>
                <MenuEngineeringPage />
              </RequireRole>
            }
          />

          {/* Manager & Branch Operations Module */}
          <Route
            path="inventory/ingredients"
            element={
              <RequireRole allowedRoles={['admin', 'manager']}>
                <IngredientListPage />
              </RequireRole>
            }
          />
          <Route
            path="inventory/imports"
            element={
              <RequireRole allowedRoles={['admin', 'manager']}>
                <StockImportPage />
              </RequireRole>
            }
          />
          <Route
            path="inventory/recipes"
            element={
              <RequireRole allowedRoles={['admin', 'manager']}>
                <RecipeEditorPage />
              </RequireRole>
            }
          />
          <Route
            path="inventory/allocations"
            element={
              <RequireRole allowedRoles={['admin', 'manager']}>
                <DailyAllocationPage />
              </RequireRole>
            }
          />
          <Route
            path="hrm/schedule"
            element={
              <RequireRole allowedRoles={['admin', 'manager']}>
                <ShiftSchedulePage />
              </RequireRole>
            }
          />
          <Route
            path="hrm/attendance"
            element={
              <RequireRole allowedRoles={['admin', 'manager']}>
                <AttendancePage />
              </RequireRole>
            }
          />
        </Route>

        {/* Catch-all Redirect */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;
