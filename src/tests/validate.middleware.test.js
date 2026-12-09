import { describe, expect, test } from "@jest/globals";
import validate from "../middlewares/validate.middleware.js";

describe("Validation Middleware Configuration", () => {
  test("should reject unsupported validation sources", () => {
    const schema = {};

    expect(() => validate(schema, "headers")).toThrow(
      "Unsupported validation source: headers",
    );
  });
});
