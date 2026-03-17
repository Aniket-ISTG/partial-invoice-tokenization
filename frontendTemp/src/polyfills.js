import { Buffer } from "buffer";
import process from "process";

// 🔥 inject globally BEFORE anything loads
globalThis.Buffer = Buffer;
globalThis.process = process;