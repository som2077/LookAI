import { useScanHistoryStore } from "@/features/scanning/model/scan-history-store";
import { useCallback, useState } from "react";
import { identifyThriftItem } from "../api/identify-thrift";
import { useShoppingStore } from "../model/shopping-store";
import type { IdentificationResult } from "../model/thrift-schema";

type IdentificationState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "success"; result: IdentificationResult }
  | { status: "error"; error: string };

export function useThriftIdentification() {
  const [state, setState] = useState<IdentificationState>({ status: "idle" });
  const setLastThriftCapture = useShoppingStore((s) => s.setLastThriftCapture);
  const addScan = useScanHistoryStore((s) => s.addScan);

  const identify = useCallback(
    async (imageUri: string): Promise<IdentificationResult | null> => {
      setState({ status: "loading" });

      try {
        const response = await identifyThriftItem(imageUri);
        const result: IdentificationResult = {
          ...response,
          imageUri,
          timestamp: Date.now(),
        };

        setLastThriftCapture(result);
        addScan({
          type: "thrift",
          thumbnail: imageUri,
          date: new Date().toISOString().split("T")[0],
          result: result as unknown as Record<string, unknown>,
          isFavorite: false,
        });

        setState({ status: "success", result });
        return result;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to identify clothing";
        setState({ status: "error", error: message });
        return null;
      }
    },
    [addScan, setLastThriftCapture],
  );

  const reset = useCallback(() => {
    setState({ status: "idle" });
  }, []);

  return {
    state,
    identify,
    reset,
    isLoading: state.status === "loading",
    result: state.status === "success" ? state.result : null,
    error: state.status === "error" ? state.error : null,
  };
}
