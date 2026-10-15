import { captureFeatureError, addAppBreadcrumb } from "@/shared/telemetry/sentry";
import { useAuth } from "@clerk/clerk-expo";
import { useEffect, useState } from "react";
import Purchases, {
  CustomerInfo,
  LOG_LEVEL,
  PurchasesPackage,
} from "react-native-purchases";

import { isWeb } from "@/shared/utils/platform";

// Replace with your RevenueCat public SDK keys
const API_KEYS = {
  apple: process.env.EXPO_PUBLIC_REVENUECAT_APPLE_KEY || "appl_YOUR_APPLE_API_KEY",
  google: process.env.EXPO_PUBLIC_REVENUECAT_GOOGLE_KEY || "",
};

export function useRevenueCat() {
  const { userId } = useAuth();
  const [isPro, setIsPro] = useState(false);
  const [packages, setPackages] = useState<PurchasesPackage[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (isWeb) {
      setIsReady(true);
      return;
    }

    const init = async () => {
      try {
        Purchases.setLogLevel(LOG_LEVEL.ERROR);
        Purchases.setLogHandler(() => {});

        const key = API_KEYS.google?.trim();

        // Skip configure if no key is set or if it's a dummy key to prevent crashes
        const isDummyKey = !key || key.includes("goog_KJiQaos") || key === "xxx";

        if (!isDummyKey) {
          Purchases.configure({
            apiKey: key,
            appUserID: userId || undefined,
          });

          // Fetch offerings (Monthly/Yearly)
          try {
            const offerings = await Purchases.getOfferings();
            if (
              offerings.current !== null &&
              offerings.current.availablePackages.length !== 0
            ) {
              setPackages(offerings.current.availablePackages);
            }
          } catch {
            console.warn("RevenueCat: No offerings configured yet in the dashboard. Skipping offerings fetch.");
          }
        } else {
          console.warn("RevenueCat: Dummy API key detected. Skipping init to prevent errors.");
        }

        // Fetch customer info
        if (!isDummyKey) {
          try {
            const customerInfo = await Purchases.getCustomerInfo();
            checkProStatus(customerInfo);
          } catch {
            console.warn("RevenueCat: Could not fetch customer info.");
          }
        }

        setIsReady(true);
      } catch (e) {
        console.error("RevenueCat Init Error:", e);
      }
    };

    init();
  }, [userId]);

  // Listen for purchase updates
  useEffect(() => {
    if (isWeb) return;

    const customerInfoUpdated = async (purchaserInfo: CustomerInfo) => {
      checkProStatus(purchaserInfo);
    };

    Purchases.addCustomerInfoUpdateListener(customerInfoUpdated);

    return () => {
      Purchases.removeCustomerInfoUpdateListener(customerInfoUpdated);
    };
  }, []);

  const checkProStatus = (customerInfo: CustomerInfo) => {
    // "pro" is the default entitlement ID in RevenueCat. Change if needed.
    if (typeof customerInfo.entitlements.active.pro !== "undefined") {
      setIsPro(true);
    } else {
      setIsPro(false);
    }
  };

  const purchasePackage = async (pack: PurchasesPackage) => {
    addAppBreadcrumb('subscription', 'Started purchase checkout', { plan: pack.identifier });
    try {
      const { customerInfo } = await Purchases.purchasePackage(pack);
      checkProStatus(customerInfo);
      return true;
    } catch (e: any) {
      if (!e.userCancelled) {
        captureFeatureError(e, 'subscription', 'purchase', 'network_error', { plan: pack.identifier });
        console.error("Purchase error:", e);
      }
      return false;
    }
  };

  const restorePurchases = async () => {
    addAppBreadcrumb('subscription', 'Started purchase restore');
    try {
      const customerInfo = await Purchases.restorePurchases();
      checkProStatus(customerInfo);
      return true;
    } catch (e: any) {
      captureFeatureError(e, 'subscription', 'restore', 'network_error');
      console.error("Restore error:", e);
      return false;
    }
  };

  return { isPro, packages, purchasePackage, restorePurchases, isReady };
}
