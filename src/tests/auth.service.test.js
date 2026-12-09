import { beforeEach, describe, expect, jest, test } from "@jest/globals";

const userExistsMock = jest.fn();
const userFindOneMock = jest.fn();
const userFindByIdMock = jest.fn();

jest.unstable_mockModule("../modules/users/user.model.js", () => ({
  default: {
    exists: userExistsMock,
    findOne: userFindOneMock,
    findById: userFindByIdMock,
    create: jest.fn(),
  },
}));

const { loginUser, getCurrentUser } =
  await import("../modules/auth/auth.service.js");

describe("Authentication Service", () => {
  beforeEach(() => {
    userExistsMock.mockReset();
    userFindOneMock.mockReset();
    userFindByIdMock.mockReset();
  });

  test("should reject login when the user does not exist", async () => {
    userFindOneMock.mockReturnValue({
      select: jest.fn().mockResolvedValue(null),
    });

    await expect(
      loginUser({
        email: "missing@example.com",
        password: "Password123!",
      }),
    ).rejects.toMatchObject({
      message: "Invalid email or password",
      statusCode: 401,
    });
  });

  test("should reject login when the password is incorrect", async () => {
    userFindOneMock.mockReturnValue({
      select: jest.fn().mockResolvedValue({
        _id: "507f1f77bcf86cd799439011",
        name: "Test User",
        email: "test@example.com",
        password: "$2b$10$invalidhashedpassword",
      }),
    });

    await expect(
      loginUser({
        email: "test@example.com",
        password: "WrongPassword123!",
      }),
    ).rejects.toMatchObject({
      message: "Invalid email or password",
      statusCode: 401,
    });
  });

  test("should reject when the authenticated user's account no longer exists", async () => {
    userFindByIdMock.mockResolvedValue(null);

    await expect(
      getCurrentUser("507f1f77bcf86cd799439011"),
    ).rejects.toMatchObject({
      message: "User account no longer exists",
      statusCode: 401,
    });
  });
});
