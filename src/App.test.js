import { render, screen } from "@testing-library/react";
import App from "./App";

jest.mock("axios", () => ({
  post: jest.fn(),
}));

test("renders the Cloud Code Editor sign-in screen", async () => {
  render(<App />);

  expect(await screen.findByRole("heading", { name: /cloud code editor/i })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /continue with google/i })).toBeInTheDocument();
});
