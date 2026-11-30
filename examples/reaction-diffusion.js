/*
 * Chalkboard v3.2.0 Fourier - Reaction-Diffusion Example
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

// Initialize the JavaScript Canvas API
const ctx = document.getElementById("canvas").getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Initialize Chalkboard
const cb = Chalkboard;

// The Gray-Scott model of two chemicals u and v that react and diffuse across the canvas:
// u_t = D_u∇²u - uv² + F(1 - u) and v_t = D_v∇²v + uv² - (F + k)v
// with F = 0.018 and k = 0.051, blobs of v keep growing, splitting, and dying out without ever settling down (spatiotemporal chaos)
const pde = cb.diff.GrayScott(0.018, 0.051, 2e-5, 1e-5, 2);

// Cover the canvas with a periodic grid of about 15000 nodes, 0.01 apart
const cell = Math.ceil(Math.sqrt((canvas.width * canvas.height) / 15000));
const nx = Math.floor(canvas.width / cell), ny = Math.floor(canvas.height / cell);
const grid = { x: [0, nx * 0.01], y: [0, ny * 0.01], nx, ny };

// The state is the flattened array that Chalkboard.diff.solve uses: all of u, then all of v, with x varying fastest
let state = [];
for (let i = 0; i < nx * ny; i++) state.push(1);
for (let i = 0; i < nx * ny; i++) state.push(0);
let sol = null;
let t = 0;

// Add v (and remove some u) in a small disc around the grid node (i, j)
const seed = (i, j) => {
    for (let dj = -3; dj <= 3; dj++) {
        for (let di = -3; di <= 3; di++) {
            if (di * di + dj * dj > 9) continue;
            const p = (((i + di) % nx) + nx) % nx, q = (((j + dj) % ny) + ny) % ny;
            state[q * nx + p] = 0.5;
            state[nx * ny + q * nx + p] = 0.25;
        }
    }
};
for (let n = 0; n < 8; n++) seed(Math.floor(Math.random() * nx), Math.floor(Math.random() * ny));

// Click and drag to add v wherever the mouse goes
let drawing = false;
const paint = (event) => { if (drawing) seed(Math.floor(event.clientX / cell), ny - 1 - Math.floor(event.clientY / cell)); };
canvas.addEventListener("mousedown", (event) => { drawing = true; paint(event); });
canvas.addEventListener("mousemove", paint);
window.addEventListener("mouseup", () => (drawing = false));

// Paint the background once, for the thin strip that the grid may leave uncovered
ctx.fillStyle = "black";
ctx.fillRect(0, 0, canvas.width, canvas.height);

const main = () => {
    // Solve eight more time steps with Euler's method, continuing from the current state
    sol = cb.diff.solve(pde, { t0: t, t1: t + 8, steps: 8, method: "euler", frames: 2, y0: state, grid, boundary: "periodic" });
    t = sol.t[sol.t.length - 1];
    state = sol.y[sol.y.length - 1];

    // Reseed if v has died out everywhere
    let total = 0;
    for (let i = nx * ny; i < state.length; i++) total += state[i];
    if (total < 1) for (let n = 0; n < 8; n++) seed(Math.floor(Math.random() * nx), Math.floor(Math.random() * ny));

    // Draw v as a heat map with the "magma" color map
    cb.plot.pde(sol, { x: cell / 2, y: ny * cell - cell / 2, size: (100 * 0.01) / cell, component: 1, colormap: "magma", colorrange: [0, 0.4] });

    window.requestAnimationFrame(main);
};
main();
