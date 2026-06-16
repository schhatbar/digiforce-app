import React from "react";
import { render, screen } from "@testing-library/react-native";
import { StatusChip } from "../ui/StatusChip";

describe("StatusChip", () => {
  it("renders stage label", () => {
    render(<StatusChip stage="New" />);
    expect(screen.getByText("New")).toBeTruthy();
  });

  it("renders Screening stage", () => {
    render(<StatusChip stage="Screening" />);
    expect(screen.getByText("Screening")).toBeTruthy();
  });
});
