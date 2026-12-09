/** @type {import("jest").Config} */
module.exports = {
  testEnvironment: "node",

  testMatch: ["<rootDir>/src/tests/**/*.test.js"],

  transform: {},

  clearMocks: true,
  restoreMocks: true,

  collectCoverageFrom: [
    "src/**/*.js",
    "!src/server.js",
    "!src/tests/**",
    "!src/config/env.js",
  ],

  coverageDirectory: "coverage",

  coverageReporters: ["text", "lcov", "html"],

  verbose: true,
};
