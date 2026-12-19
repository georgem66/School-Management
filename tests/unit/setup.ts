import os from "node:os";
import path from "node:path";

// Every unit test run gets its own throwaway Demo Mode store so tests never
// touch `.data/demo-store.json` or each other.
process.env.DEMO_DATA_FILE = path.join(os.tmpdir(), `edumanage-unit-${process.pid}.json`);
process.env.DEMO_SESSION_SECRET = "unit-test-session-secret";
