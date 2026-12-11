// Set the environment inside Node so npm start works in PowerShell, cmd and POSIX shells.
process.env.NODE_ENV = "production";
await import("../server.ts");
