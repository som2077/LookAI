import React from "react";
import { Image, Text } from "react-native";
import { act, create } from "react-test-renderer";
import { HeroCardCollage, generateSquirclePath } from "../HeroCardCollage";

describe("HeroCardCollage", () => {
  it("generates an exact n=4 continuous squircle SVG path", () => {
    const path = generateSquirclePath(100, 0, 4, 8);
    expect(path.startsWith("M100.00,50.00 ")).toBe(true);
    expect(path.endsWith(" Z")).toBe(true);
    // At 45 deg, superellipse |x|^4 + |y|^4 = 50^4 gives 50 + 50 * 2^(-1/4) ≈ 92.04
    expect(path).toContain("L92.04,92.04");
  });

  it("renders only the single profile photo card with tap support", () => {
    const onEditProfile = jest.fn();
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <HeroCardCollage
          displayAvatar="https://example.com/gmail-avatar.jpg"
          displayInitial="L"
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

    const showcaseCards = tree!.root.findAll(
      (node) =>
        typeof node.props?.accessibilityLabel === "string" &&
        node.props.accessibilityLabel.startsWith("Showcase card"),
    );
    expect(showcaseCards).toHaveLength(0);

    const images = tree!.root.findAllByType(Image);
    expect(images).toHaveLength(1);
    expect(images[0].props.source).toEqual({
      uri: "https://example.com/gmail-avatar.jpg",
    });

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

  it("renders initial fallback when no avatar is provided", () => {
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(
        <HeroCardCollage displayInitial="G" onEditProfile={jest.fn()} />,
      );
    });

    const initial = tree!.root.findByType(Text);
    expect(initial.props.children).toBe("G");
    expect(tree!.root.findAllByType(Image)).toHaveLength(0);
  });
});
