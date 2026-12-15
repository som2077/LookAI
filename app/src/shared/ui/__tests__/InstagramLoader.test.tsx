import React from "react";
import { act, create } from "react-test-renderer";
import { InstagramLoader } from "../InstagramLoader";

describe("InstagramLoader", () => {
  it("renders circular track and sweeping arc in SVG", () => {
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(<InstagramLoader />);
    });

    const json = tree!.toJSON() as any;
    expect(json).toBeTruthy();
    const serialized = JSON.stringify(json);
    const circleMatches = serialized.match(/RNSVGCircle/g) ?? [];
    expect(circleMatches).toHaveLength(2);
  });

  it("renders contained variant with custom size and color", () => {
    let tree: ReturnType<typeof create>;
    act(() => {
      tree = create(<InstagramLoader size={40} color="#FFFFFF" contained />);
    });

    const json = tree!.toJSON() as any;
    const flatStyle = Array.isArray(json.props.style)
      ? Object.assign({}, ...json.props.style.filter(Boolean))
      : json.props.style;
    expect(flatStyle.width).toBe(Math.round(40 * 1.5));
    expect(flatStyle.height).toBe(Math.round(40 * 1.5));
  });
});
