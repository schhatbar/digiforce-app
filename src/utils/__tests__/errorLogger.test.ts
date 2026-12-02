jest.mock("expo-file-system", () => ({
  File: class File {},
  Paths: { document: {} }
}));

import { redactSecrets } from "../errorLogger";

describe("redactSecrets", () => {
  it("strips bearer tokens and password fields", () => {
    const raw =
      'GET /auth Bearer abc.def.ghi {"password":"secret","token":"xyz"} token=abc123';
    const cleaned = redactSecrets(raw);
    expect(cleaned).not.toContain("abc.def.ghi");
    expect(cleaned).not.toContain("secret");
    expect(cleaned).not.toContain("xyz");
    expect(cleaned).not.toContain("abc123");
    expect(cleaned).toContain("[redacted]");
  });
});
