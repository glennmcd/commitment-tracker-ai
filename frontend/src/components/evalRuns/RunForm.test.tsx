import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RunForm } from "./RunForm";

function optionsOf(name: string) {
  const select = screen.getByRole("combobox", { name });
  return within(select)
    .getAllByRole("option")
    .map((option) => option.textContent);
}

describe("RunForm", () => {
  it("offers each set and configuration, with offline checked by default", () => {
    render(<RunForm sets={["dev", "test"]} configurations={["haiku", "opus"]} onSubmit={vi.fn()} />);

    expect(optionsOf("Set")).toEqual(["dev", "test"]);
    expect(optionsOf("Configuration")).toEqual(["haiku", "opus"]);
    expect(screen.getByRole("checkbox", { name: /offline/i })).toBeChecked();
  });

  it("submits the chosen set, configuration and offline flag", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RunForm sets={["test", "dev"]} configurations={["haiku", "opus"]} onSubmit={onSubmit} />);

    await user.selectOptions(screen.getByRole("combobox", { name: "Set" }), "dev");
    await user.selectOptions(screen.getByRole("combobox", { name: "Configuration" }), "opus");
    await user.click(screen.getByRole("button", { name: "Start run" }));

    expect(onSubmit).toHaveBeenCalledWith({ set: "dev", configuration: "opus", offline: true });
  });

  it("asks for confirmation before a live run", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RunForm sets={["dev", "test"]} configurations={["haiku"]} onSubmit={onSubmit} />);

    await user.click(screen.getByRole("checkbox", { name: /offline/i }));
    const start = screen.getByRole("button", { name: "Start run" });
    expect(screen.getByText(/calls the model and costs money/i)).toBeInTheDocument();
    expect(start).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: /I understand/i }));
    await user.click(start);
    expect(onSubmit).toHaveBeenCalledWith({ set: "dev", configuration: "haiku", offline: false });
  });

  it("disables Start run while disabled, so a run can't start twice", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<RunForm sets={["test"]} configurations={["haiku"]} disabled onSubmit={onSubmit} />);

    const start = screen.getByRole("button", { name: "Start run" });
    expect(start).toBeDisabled();
    await user.click(start);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
