import React from "react";
import { act, create } from "react-test-renderer";
import {
  FANNED_STACK_CARDS,
  HeroCardCollage,
  generateSquirclePath,
} from "../HeroCardCollage";

describe("HeroCardCollage", () => {
  it("generates an exact n=4 continuous squircle SVG path", () => {
    const path = generateSquirclePath(100, 0, 4, 8);
    expect(path.startsWith("M100.00,50.00 ")).toBe(true);
    expect(path.endsWith(" Z")).toBe(true);
    // At 45 deg, superellipse |x|^4 + |y|^4 = 50^4 gives 50 + 50 * 2^(-1/4) ≈ 92.04
    expect(path).toContain("L92.04,92.04");
  });
  it("defines 5 square fanned card poses with 0, ±12, and ±19 degree angles", () => {
    expect(FANNED_STACK_CARDS).toHaveLength(5);
    expect(FANNED_STACK_CARDS.map((card) => card.rotate)).toEqual([
      -19,
      -12,
      0,
      12,
      19,
    ]);

    const center = FANNED_STACK_CARDS.find((card) => card.isCenter);
    expect(center).toBeDefined();
    expect(center!.y).toBeLessThan(0);
    expect(center!.zIndex).toBeGreaterThan(
      Math.max(
        ...FANNED_STACK_CARDS.filter((c) => !c.isCenter).map((c) => c.zIndex),
      ),
    );
  });

  it("renders all 5 draggable fanned cards with top-of-stack zIndex and tap support", () => {
    const onEditProfile = jest.fn();
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <HeroCardCollage
          displayInitial="L"
          showcaseImages={[
            "https://example.com/1.jpg",
            "https://example.com/2.jpg",
          ]}
          onEditProfile={onEditProfile}
        />,
      );
    });

    const json = tree!.toJSON() as any;
    expect(json).toBeTruthy();

    const centerCard = tree!.root.findByProps({
      accessibilityLabel: "Edit profile photo",
    });
    expect(centerCard).toBeTruthy();
    expect(typeof centerCard.props.onResponderGrant).toBe("function");
    expect(typeof centerCard.props.onResponderMove).toBe("function");
    expect(typeof centerCard.props.onResponderRelease).toBe("function");

    const outerLeftCard = tree!.root.findByProps({
      accessibilityLabel: "Showcase card 1",
    });
    expect(outerLeftCard).toBeTruthy();

    // Pointer hover lifts outer card to top of stack (zIndex: 50)
    act(() => {
      outerLeftCard.props.onPointerEnter?.();
    });
    const liftedStyle = Array.isArray(outerLeftCard.props.style)
      ? Object.assign({}, ...outerLeftCard.props.style.filter(Boolean))
      : outerLeftCard.props.style;
    expect(liftedStyle.zIndex).toBe(50);

    // Quick tap on center card triggers onEditProfile
    const touchHistory = {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      touchBank: [
        {
          touchActive: true,
          currentPageX: 100,
          currentPageY: 100,
          startPageX: 100,
          startPageY: 100,
          previousPageX: 100,
          previousPageY: 100,
          currentTimeStamp: 10,
          startTimeStamp: 10,
          previousTimeStamp: 10,
        },
      ],
    };

    act(() => {
      centerCard.props.onResponderGrant?.({ nativeEvent: {}, touchHistory });
      centerCard.props.onResponderRelease?.({
        nativeEvent: {},
        touchHistory: {
          ...touchHistory,
          numberActiveTouches: 0,
        },
      });
    });

    expect(onEditProfile).toHaveBeenCalledTimes(1);
  });
});
