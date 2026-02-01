// Hooks
export { useAuth } from "./contexts/AuthContext";
export { useEmployeeSession } from "./contexts/EmployeeSessionContext";
export { useTheme } from "./contexts/ThemeContext";
export { useBarcodeLookup } from "./useBarcodeLookup";
export { useBusinessFeatures } from "./useBusinessFeatures";
export { useBusinessNavigation } from "./useBusinessNavigation";
export { useCategories } from "./useCategories";
export { useEmployeeProducts } from "./useEmployeeProducts";
export { useEmployeeSales } from "./useEmployeeSales";
export { useEmployeesStats } from "./useEmployeesStats";
export { useExpirationAlerts } from "./useExpirationAlerts";
export { useFeatureAccess } from "./useFeatureAccess";
export { useFrais } from "./useFrais";
export { useNotifications } from "./useNotifications";
export { useOnlineStatus } from "./useOnlineStatus";
export { useOpenFoodFacts } from "./useOpenFoodFacts";
export { useOrganization } from "./useOrganization";
export { useProduits } from "./useProduits";
export { usePushNotifications } from "./usePushNotifications";
export { useSaleNotifications } from "./useSaleNotifications";
export { useStock } from "./useStock";
export { useStockAlerts } from "./useStockAlerts";
export { useSubscription } from "./useSubscription";
export { useSuperAdmin } from "./useSuperAdmin";
export { useSyncStatus } from "./useSyncStatus";
export { useVentes } from "./useVentes";
export { useToast } from "./use-toast";
export { useIsMobile } from "./use-mobile";

// New consolidated hooks (use these instead of useProduits, useVentes, useFrais)
export { useProducts, useSales, useExpenses, useOrganizationData } from "./useOrganizationData";

// Generic CRUD base hook (for custom data entities)
export { useCrudQuery, useCrudMutation } from "./useCrudBase";

// New feature hooks
export { useGlobalSearch } from "./useGlobalSearch";
export { useRealtimeNotifications } from "./useRealtimeNotifications";
export { usePerformanceMetrics, useLazyLoadImages, dnsPrefetch, preloadResource } from "./usePerformance";
