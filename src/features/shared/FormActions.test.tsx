import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FormActions from "./FormActions";

describe("FormActions", () => {
  it("shows only the 등록 submit button when creating", () => {
    render(
      <FormActions
        editing={false}
        pending={false}
        deleteLabel="훈련 삭제"
        onDelete={() => {}}
        deleting={false}
      />,
    );
    const submit = screen.getByRole("button", { name: "등록" });
    expect(submit).toHaveAttribute("type", "submit");
    expect(screen.queryByRole("button", { name: "훈련 삭제" })).toBeNull();
  });

  it("shows 저장 + the delete button when editing, and calls onDelete", async () => {
    const onDelete = vi.fn();
    render(
      <FormActions
        editing
        pending={false}
        deleteLabel="훈련 삭제"
        onDelete={onDelete}
        deleting={false}
      />,
    );
    expect(screen.getByRole("button", { name: "저장" })).toBeInTheDocument();
    const del = screen.getByRole("button", { name: "훈련 삭제" });
    expect(del).toHaveAttribute("type", "button");
    await userEvent.click(del);
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("disables the delete button while deleting", () => {
    render(
      <FormActions
        editing
        pending={false}
        deleteLabel="측정 기록 삭제"
        onDelete={() => {}}
        deleting
      />,
    );
    expect(screen.getByRole("button", { name: "측정 기록 삭제" })).toBeDisabled();
  });
});
