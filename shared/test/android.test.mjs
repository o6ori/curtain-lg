// The Fire TV app's own tests of the shared files, run on what LG gets. Built by: gradle jsTestTestDevelopmentExecutableCompileSync
import { describe, it } from "node:test";
globalThis.describe = describe;
globalThis.it = it;
globalThis.xdescribe = describe.skip;
globalThis.xit = it.skip;
await import("../dist/android-tests.mjs");
