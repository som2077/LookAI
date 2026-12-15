import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { act, create } from "react-test-renderer";
import { CameraPermissionGate } from "../CameraPermissionGate";

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

describe("CameraPermissionGate", () => {
  it("renders frosted blur glass permission prompt and triggers Grant / Cancel handlers", () => {
    const onGrant = jest.fn();
    const onCancel = jest.fn();

    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <SafeAreaProvider initialMetrics={TEST_METRICS}>
          <CameraPermissionGate onGrant={onGrant} onCancel={onCancel} />
        </SafeAreaProvider>,
      );
    });

    const serialized = JSON.stringify(tree!.toJSON());
    expect(serialized).toContain("Camera access needed");
    expect(serialized).toContain("Grant permission");
    expect(serialized).toContain("Cancel");

    const grantBtn = tree!.root.findByProps({
      accessibilityLabel: "Grant permission",
    });
    const cancelBtn = tree!.root.findByProps({
      accessibilityLabel: "Cancel",
    });

    act(() => {
      grantBtn.props.onPress();
      cancelBtn.props.onPress();
    });

    expect(onGrant).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
