#!/usr/bin/env node

const { spawn } = require("child_process");
const WebSocket = require("ws");

// Startup command supplied by the Pelican egg
const startupCmd = process.argv.slice(2).join(" ");

if (!startupCmd.trim()) {
    console.error("Error: Please specify a startup command.");
    process.exit(1);
}

const seenPercentage = {};

function filter(data) {
    const str = data.toString();

    if (str.startsWith("Loading Prefab Bundle ")) {
        const percentage = str.substring(
            "Loading Prefab Bundle ".length
        );

        if (seenPercentage[percentage]) return;

        seenPercentage[percentage] = true;
    }

    process.stdout.write(str);
}

console.log("Starting Rust...");

// Launch Rust through Bash to retain the egg's
// shell-compatible startup syntax and environment.
const gameProcess = spawn(
    "/bin/bash",
    ["-lc", `exec ${startupCmd}`],
    {
        cwd: "/home/container",
        stdio: ["pipe", "pipe", "pipe"]
    }
);

let exited = false;
let stopping = false;
let waiting = true;

let ws = null;
let retryTimer = null;

// Forward Rust output to the Pelican console
gameProcess.stdout.on("data", filter);
gameProcess.stderr.on("data", filter);

// Handle startup errors
gameProcess.on("error", (err) => {
    console.error("Failed to start Rust:", err);
    process.exitCode = 1;
});

// Handle Rust process exit
gameProcess.on("close", (code, signal) => {
    exited = true;

    console.log(
        `Rust process exited. Code: ${code}, Signal: ${signal}`
    );

    if (retryTimer) clearTimeout(retryTimer);
    if (ws) ws.close();

    process.stdin.pause();

    if (code !== 0 && code !== null) {
        process.exitCode = code;
    }
});

// Graceful shutdown
function stopServer(signal = "SIGTERM") {
    if (stopping || exited) return;

    stopping = true;

    console.log("Stopping Rust server...");

    if (retryTimer) clearTimeout(retryTimer);
    if (ws) ws.close();

    gameProcess.kill(signal);

    // Force termination if Rust does not stop gracefully.
    const forceTimer = setTimeout(() => {
        if (!exited) {
            console.log(
                "Rust did not stop in time. Sending SIGKILL."
            );

            gameProcess.kill("SIGKILL");
        }
    }, 15000);

    forceTimer.unref();
}

process.on("SIGTERM", () => stopServer("SIGTERM"));
process.on("SIGINT", () => stopServer("SIGINT"));

// Create WebRCON packets
function createPacket(command) {
    return JSON.stringify({
        Identifier: -1,
        Message: command,
        Name: "WebRcon"
    });
}

// Handle console input before RCON connects
function initialListener(data) {
    const command = data.toString().trim();

    if (command === "quit") {
        stopServer();
    } else {
        console.log(
            `Unable to run "${command}" because RCON is not connected yet.`
        );
    }
}

process.stdin.resume();
process.stdin.setEncoding("utf8");
process.stdin.on("data", initialListener);

// RCON connection polling
function poll() {
    if (exited || stopping) return;

    const serverHostname = process.env.RCON_IP || "localhost";
    const serverPort = process.env.RCON_PORT;
    const serverPassword = process.env.RCON_PASS;

    if (!serverPort || !serverPassword) {
        console.error("RCON configuration is missing.");
        schedulePoll();
        return;
    }

    console.log("Waiting for RCON to come up...");

    ws = new WebSocket(
        `ws://${serverHostname}:${serverPort}/${serverPassword}`
    );

    // RCON connection established
    ws.on("open", () => {
        if (exited || stopping) {
            ws.close();
            return;
        }

        console.log(
            'Connected to RCON. Generating the map now. Please wait until the server status switches to "Running".'
        );

        waiting = false;

        ws.send(createPacket("status"));

        process.stdin.removeListener("data", initialListener);
        gameProcess.stdout.removeListener("data", filter);
        gameProcess.stderr.removeListener("data", filter);

        process.stdin.on("data", (data) => {
            if (ws && ws.readyState === WebSocket.OPEN) {
                ws.send(createPacket(data.toString().trim()));
            }
        });
    });

    // Handle incoming RCON messages
    ws.on("message", (data) => {
        try {
            const json = JSON.parse(data.toString());

            if (json.Message) {
                console.log(json.Message);
            }
        } catch (err) {
            console.error("RCON message parsing error:", err);
        }
    });

    // Handle connection errors
    ws.on("error", () => {
        if (waiting) schedulePoll();
    });

    // Handle disconnection
    ws.on("close", () => {
        if (!exited && !stopping && waiting) {
            schedulePoll();
        }
    });
}

// Schedule the next RCON connection attempt
function schedulePoll() {
    if (exited || stopping || retryTimer) return;

    retryTimer = setTimeout(() => {
        retryTimer = null;
        poll();
    }, 5000);
}

// Start RCON polling
poll();
