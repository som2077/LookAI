import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { act, create } from "react-test-renderer";
import {
  AddOptionsBottomSheet,
  PROFILE_ADD_OPTIONS,
} from "../AddOptionsBottomSheet";

const TEST_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 44, left: 0, right: 0, bottom: 34 },
};

describe("AddOptionsBottomSheet", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders nothing inside SafeAreaProvider when closed", () => {
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <SafeAreaProvider initialMetrics={TEST_METRICS}>
          <AddOptionsBottomSheet
            visible={false}
            onClose={jest.fn()}
            onSelectRoute={jest.fn()}
          />
        </SafeAreaProvider>,
      );
    });
    const json = tree!.toJSON() as any;
    expect(json.children).toBeNull();
  });

  it("renders Instagram-style Create header, New pill, swipe handlers, and routes", () => {
    const onClose = jest.fn();
    const onSelectRoute = jest.fn();

    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <SafeAreaProvider initialMetrics={TEST_METRICS}>
          <AddOptionsBottomSheet
            visible
            onClose={onClose}
            onSelectRoute={onSelectRoute}
          />
        </SafeAreaProvider>,
      );
    });

    const serialized = JSON.stringify(tree!.toJSON());
    expect(serialized).toContain("Create");
    expect(serialized).toContain("New");

    for (const option of PROFILE_ADD_OPTIONS) {
      expect(serialized).toContain(option.title);
    }

    const handleZone = tree!.root.findByProps({
      accessibilityLabel: "Drag down to close",
    });
    expect(handleZone.props.onStartShouldSetResponder()).toBe(true);
    expect(
      handleZone.props.onStartShouldSetResponderCapture({
        nativeEvent: { touches: [] },
        touchHistory: {
          numberActiveTouches: 1,
          indexOfSingleActiveTouch: 0,
          touchBank: [
            {
              touchActive: true,
              currentPageX: 180,
              currentPageY: 420,
              startPageX: 180,
              startPageY: 420,
              previousPageX: 180,
              previousPageY: 420,
              currentTimeStamp: 10,
              startTimeStamp: 10,
              previousTimeStamp: 10,
            },
          ],
        },
      }),
    ).toBe(true);
    expect(typeof handleZone.props.onResponderMove).toBe("function");
    expect(typeof handleZone.props.onResponderRelease).toBe("function");

    const modalSheet = tree!.root.findByProps({ accessibilityViewIsModal: true });
    expect(typeof modalSheet.props.onResponderMove).toBe("function");
    expect(typeof modalSheet.props.onResponderRelease).toBe("function");

    const addClothesBtn = tree!.root.findByProps({
      accessibilityLabel: "Add Clothes",
    });

    act(() => {
      addClothesBtn.props.onPress();
      jest.runAllTimers();
    });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSelectRoute).toHaveBeenCalledWith("/(root)/add-clothes");
  });
});
